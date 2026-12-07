import os, sqlite3, secrets, hashlib, hmac, json, time, uuid
from contextlib import contextmanager
from flask import Flask, request, abort, redirect, render_template, make_response, g, url_for
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
import pymupdf

def create_app(config=None):
    app=Flask(__name__)
    app.config.update(DB=os.environ.get('DATABASE','vault.db'), AUDIT_KEY=os.environ.get('AUDIT_KEY'), SECURE_COOKIE=True, MAX_CONTENT_LENGTH=12*1024*1024)
    if config: app.config.update(config)
    if not app.config['AUDIT_KEY']: raise RuntimeError('Set AUDIT_KEY to a persistent random secret')
    ph=PasswordHasher()
    @contextmanager
    def db():
        c=sqlite3.connect(app.config['DB'], timeout=20); c.row_factory=sqlite3.Row
        c.execute('PRAGMA foreign_keys=ON')
        try:
            c.execute('BEGIN IMMEDIATE'); yield c; c.commit()
        except BaseException: c.rollback(); raise
        finally: c.close()
    with db() as c:
        c.executescript('''CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id INTEGER REFERENCES users(id),csrf TEXT NOT NULL,expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS documents(id TEXT PRIMARY KEY,owner INTEGER NOT NULL REFERENCES users(id),name TEXT NOT NULL,content BLOB NOT NULL,deleted INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS shares(doc TEXT REFERENCES documents(id),recipient INTEGER REFERENCES users(id),permission TEXT CHECK(permission IN ('view','download')),PRIMARY KEY(doc,recipient));
CREATE TABLE IF NOT EXISTS audit(seq INTEGER PRIMARY KEY,actor INTEGER NOT NULL,action TEXT NOT NULL,doc TEXT,target INTEGER,detail TEXT,stamp TEXT NOT NULL,previous TEXT NOT NULL,digest TEXT NOT NULL);
CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit BEGIN SELECT RAISE(ABORT,'immutable audit'); END;
CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit BEGIN SELECT RAISE(ABORT,'immutable audit'); END;''')
    def digest(values): return hmac.new(app.config['AUDIT_KEY'].encode(),json.dumps(values,separators=(',',':')).encode(),hashlib.sha256).hexdigest()
    def event(c,actor,action,doc=None,target=None,detail=None):
        last=c.execute('SELECT seq,digest FROM audit ORDER BY seq DESC LIMIT 1').fetchone()
        vals=[last['seq']+1 if last else 1,actor,action,doc,target,detail,str(time.time_ns()),last['digest'] if last else 'GENESIS']
        c.execute('INSERT INTO audit VALUES(?,?,?,?,?,?,?,?,?)',(*vals,digest(vals)))
    def token_hash(t): return hashlib.sha256(t.encode()).hexdigest()
    @app.before_request
    def auth():
        g.user=None; g.csrf=None
        t=request.cookies.get('vault_session','')
        with db() as c:
            s=c.execute('SELECT s.*,u.email FROM sessions s JOIN users u ON u.id=s.user_id WHERE token=? AND expires>?',(token_hash(t),int(time.time()))).fetchone()
        if s: g.user=s['user_id']; g.csrf=s['csrf']; g.email=s['email']
        if request.method=='POST':
            expected=g.csrf or request.cookies.get('vault_csrf','')
            if not expected or not hmac.compare_digest(expected,request.form.get('csrf','')): abort(403)
            if request.headers.get('Sec-Fetch-Site')=='cross-site': abort(403)
    @app.after_request
    def headers(r):
        r.headers.update({'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'"}); return r
    def require():
        if g.user is None: abort(401)
    def document(c,id,mode):
        require(); d=c.execute('SELECT * FROM documents WHERE id=? AND deleted=0',(id,)).fetchone()
        if not d: abort(404)
        if d['owner']==g.user: return d
        if mode=='owner': abort(404)
        s=c.execute('SELECT permission FROM shares WHERE doc=? AND recipient=?',(id,g.user)).fetchone()
        if not s or (mode=='download' and s['permission']!='download'): abort(404)
        return d
    @app.route('/login',methods=['GET','POST'])
    @app.route('/signup',methods=['GET','POST'])
    def login():
        signup=request.path=='/signup'
        if request.method=='GET':
            csrf=secrets.token_urlsafe(32); r=make_response(render_template('login.html',csrf=csrf,signup=signup)); r.set_cookie('vault_csrf',csrf,secure=app.config['SECURE_COOKIE'],httponly=True,samesite='Strict'); return r
        email=request.form.get('email','').strip().lower(); password=request.form.get('password','')
        if not email or len(email)>254 or not 12<=len(password)<=256: abort(400)
        with db() as c:
            if signup:
                try: c.execute('INSERT INTO users(email,password) VALUES(?,?)',(email,ph.hash(password)))
                except sqlite3.IntegrityError: abort(409)
            u=c.execute('SELECT * FROM users WHERE email=?',(email,)).fetchone()
            try: valid=u and ph.verify(u['password'],password)
            except VerificationError: valid=False
            if not valid: abort(401)
            t=secrets.token_urlsafe(32); c.execute('DELETE FROM sessions WHERE token=?',(token_hash(request.cookies.get('vault_session','')),)); c.execute('INSERT INTO sessions VALUES(?,?,?,?)',(token_hash(t),u['id'],secrets.token_urlsafe(32),int(time.time())+28800)); event(c,u['id'],'login')
        r=redirect('/'); r.set_cookie('vault_session',t,secure=app.config['SECURE_COOKIE'],httponly=True,samesite='Strict',max_age=28800); return r
    @app.post('/logout')
    def logout():
        require()
        with db() as c: c.execute('DELETE FROM sessions WHERE token=?',(token_hash(request.cookies.get('vault_session','')),))
        r=redirect('/login'); r.delete_cookie('vault_session'); return r
    @app.get('/')
    def home():
        if not g.user: return redirect('/login')
        with db() as c:
            owned=c.execute('SELECT id,name FROM documents WHERE owner=? AND deleted=0',(g.user,)).fetchall(); shared=c.execute('SELECT d.id,d.name,s.permission FROM documents d JOIN shares s ON d.id=s.doc WHERE s.recipient=? AND d.deleted=0',(g.user,)).fetchall()
        return render_template('home.html',owned=owned,shared=shared)
    @app.post('/upload')
    def upload():
        require(); f=request.files.get('file')
        if not f: abort(400)
        data=f.read(); name=f.filename or 'document.pdf'
        try:
            with pymupdf.open(stream=data,filetype='pdf') as p:
                if not p.is_pdf or p.needs_pass or not 1<=len(p)<=100: abort(400)
        except (RuntimeError,ValueError): abort(400)
        id=str(uuid.uuid4())
        with db() as c: c.execute('INSERT INTO documents(id,owner,name,content) VALUES(?,?,?,?)',(id,g.user,name[:200],data)); event(c,g.user,'upload',id)
        return redirect('/')
    @app.get('/manage/<id>')
    def manage(id):
        with db() as c:
            d=document(c,id,'owner'); shares=c.execute('SELECT u.email,s.permission FROM shares s JOIN users u ON u.id=s.recipient WHERE doc=?',(id,)).fetchall(); audit=c.execute('SELECT a.*,u.email FROM audit a JOIN users u ON u.id=a.actor WHERE doc=? ORDER BY seq DESC',(id,)).fetchall()
        return render_template('manage.html',d=d,shares=shares,audit=audit)
    @app.post('/share/<id>')
    @app.post('/revoke/<id>')
    def sharing(id):
        revoke=request.path.startswith('/revoke/'); perm=request.form.get('permission')
        with db() as c:
            document(c,id,'owner'); u=c.execute('SELECT id FROM users WHERE email=?',(request.form.get('email','').strip().lower(),)).fetchone()
            if not u or u['id']==g.user: abort(400)
            if revoke:
                if not c.execute('DELETE FROM shares WHERE doc=? AND recipient=?',(id,u['id'])).rowcount: abort(404)
            else:
                if perm not in ('view','download'): abort(400)
                c.execute('INSERT INTO shares VALUES(?,?,?) ON CONFLICT(doc,recipient) DO UPDATE SET permission=excluded.permission',(id,u['id'],perm))
            event(c,g.user,'revoke' if revoke else 'share',id,u['id'],None if revoke else perm)
        return redirect('/manage/'+id)
    @app.post('/delete/<id>')
    def delete(id):
        with db() as c:
            document(c,id,'owner'); c.execute("UPDATE documents SET deleted=1,content=X'' WHERE id=?",(id,)); c.execute('DELETE FROM shares WHERE doc=?',(id,)); event(c,g.user,'delete',id)
        return redirect('/')
    @app.get('/view/<id>')
    def view(id):
        with db() as c:
            d=document(c,id,'view')
            with pymupdf.open(stream=d['content'],filetype='pdf') as p: count=len(p)
        return render_template('view.html',d=d,count=count)
    @app.get('/preview/<id>/<int:page>')
    def preview(id,page):
        with db() as c:
            d=document(c,id,'view')
            with pymupdf.open(stream=d['content'],filetype='pdf') as p:
                if page>=len(p): abort(404)
                pg=p[page]; scale=min(1.5,1600/max(pg.rect.width,pg.rect.height)); data=pg.get_pixmap(matrix=pymupdf.Matrix(scale,scale)).tobytes('png')
            event(c,g.user,'view',id,detail=f'page {page+1}')
        return app.response_class(data,mimetype='image/png')
    @app.get('/download/<id>')
    def download(id):
        with db() as c: d=document(c,id,'download'); data=d['content']; event(c,g.user,'download',id)
        r=app.response_class(data,mimetype='application/pdf'); r.headers['Content-Disposition']='attachment; filename="document.pdf"'; return r
    @app.cli.command('verify-audit')
    def verify():
        previous='GENESIS'; seq=1
        with db() as c:
            for row in c.execute('SELECT * FROM audit ORDER BY seq'):
                vals=list(row)[:-1]
                if vals[0]!=seq or vals[-1]!=previous or not hmac.compare_digest(digest(vals),row['digest']): raise RuntimeError('Audit integrity failure')
                previous=row['digest']; seq+=1
        print(f'Verified {seq-1} events; head={previous}')
    return app

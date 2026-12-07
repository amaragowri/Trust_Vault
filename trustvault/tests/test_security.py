import io,re,sqlite3
import pytest,pymupdf
from app import create_app

def test_gates(tmp_path):
    path=str(tmp_path/'test.db'); app=create_app({'DB':path,'AUDIT_KEY':'test-only','SECURE_COOKIE':False,'TESTING':True})
    def csrf(client,url='/'):
        return re.search(rb'name="csrf" value="([^"]+)"',client.get(url).data)[1].decode()
    def account(email):
        c=app.test_client(); assert c.post('/signup',data={'csrf':csrf(c,'/signup'),'email':email,'password':'test-password-123'}).status_code==302; return c
    a=account('a@example.com'); b=account('b@example.com'); outsider=account('c@example.com'); ac=csrf(a); bc=csrf(b)
    with pymupdf.open() as pdf:
        pdf.new_page(); data=pdf.tobytes()
    assert a.post('/upload',data={'csrf':ac,'file':(io.BytesIO(data),'test.pdf')}).status_code==302
    with sqlite3.connect(path) as c: id=c.execute('SELECT id FROM documents').fetchone()[0]
    paths=[f'/view/{id}',f'/preview/{id}/0',f'/download/{id}',f'/manage/{id}']
    for p in paths: assert b.get(p).status_code==404
    for action in ['share','revoke','delete']: assert b.post(f'/{action}/{id}',data={'csrf':bc,'email':'c@example.com','permission':'download'}).status_code==404
    assert a.post(f'/share/{id}',data={'csrf':ac,'email':'b@example.com','permission':'view'}).status_code==302
    assert b.get(paths[0]).status_code==200; assert b.get(paths[1]).mimetype=='image/png'; assert b.get(paths[2]).status_code==404
    assert a.post(f'/share/{id}',data={'csrf':ac,'email':'b@example.com','permission':'download'}).status_code==302
    assert b.get(paths[2]).data==data
    assert a.post(f'/revoke/{id}',data={'csrf':ac,'email':'b@example.com'}).status_code==302
    for p in paths: assert b.get(p).status_code==404; assert outsider.get(p).status_code==404
    with sqlite3.connect(path) as c:
        assert [r[0] for r in c.execute('SELECT action FROM audit ORDER BY seq')]==['login','login','login','upload','share','view','share','download','revoke']
        with pytest.raises(sqlite3.DatabaseError): c.execute('DELETE FROM audit')
        with pytest.raises(sqlite3.DatabaseError): c.execute("UPDATE audit SET action='fake'")
    assert app.test_cli_runner().invoke(args=['verify-audit']).exit_code==0

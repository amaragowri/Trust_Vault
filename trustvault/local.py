from app import create_app
if __name__=='__main__':
    create_app({'SECURE_COOKIE':False}).run(host='127.0.0.1',port=5000,debug=False)

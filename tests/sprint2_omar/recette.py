"""Local demo only. Creates and logically removes its own technical documents.
No reset, no changes to other documents. Python standard library only.
"""
import json
import subprocess
import time
import uuid
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError

BASE='http://127.0.0.1:3000/api'
AI='http://127.0.0.1:8000/api/v1'
FIXTURES=Path(__file__).resolve().parent/'fixtures'

def call(method,path,token=None,data=None,file=None,expected=(200,201),base=BASE):
    headers={}
    if token: headers['Authorization']='Bearer '+token
    body=None
    if file:
        field,name,content,mime=file
        boundary=uuid.uuid4().hex
        chunks=[]
        for k,v in (data or {}).items():
            chunks.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
        chunks.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{field}"; filename="{name}"\r\nContent-Type: {mime}\r\n\r\n'.encode()+content+b'\r\n')
        body=b''.join(chunks)+f'--{boundary}--\r\n'.encode()
        headers['Content-Type']='multipart/form-data; boundary='+boundary
    elif data is not None:
        headers['Content-Type']='application/json';body=json.dumps(data).encode()
    try:
        with urlopen(Request(base+path, data=body, headers=headers, method=method),timeout=60) as r:
            status=r.status;raw=r.read()
    except HTTPError as e:
        status=e.code;raw=e.read()
    if status not in expected:
        raise AssertionError(f'{method} {path}: HTTP {status}, expected {expected}: {raw[:600]!r}')
    return json.loads(raw) if raw else None

def login(email,password):
    return call('POST','/auth/login',data={'email':email,'password':password})['access_token']

def wait_job(id,token,expected='TERMINE'):
    until=time.monotonic()+240
    while time.monotonic()<until:
        d=call('GET',f'/documents/{id}',token)
        p=d['versions'][0]['traitements'][0]
        if p['statut'] in ('TERMINE','ECHEC'):
            assert p['statut']==expected, p
            return d,p
        time.sleep(2)
    raise TimeoutError(f'Indexation document {id}')

def sql(q):
    return subprocess.check_output(['docker','exec','-i','smartcampus-team-postgres','sh','-c',
        'psql -X -At -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'],input=q.encode()).decode().strip()

def count_chunks(doc_id,version=None):
    suffix=f' AND v.id={int(version)}' if version else ''
    return int(sql(f'SELECT count(*) FROM document_chunks c JOIN document_versions v ON v.id=c."documentVersionId" WHERE v."documentId"={int(doc_id)}{suffix};'))

def wait_deleted(id):
    until=time.monotonic()+90
    while time.monotonic()<until:
        status=sql(f'''SELECT t.statut FROM traitements_documents t JOIN document_versions v ON v.id=t."documentVersionId" WHERE v."documentId"={int(id)} AND t."typeOperation"='SUPPRESSION' ORDER BY t.id DESC LIMIT 1;''')
        if status=='ECHEC': raise AssertionError(f'Nettoyage échoué pour {id}')
        if status=='TERMINE' and count_chunks(id)==0:return
        time.sleep(2)
    raise TimeoutError(f'Nettoyage document {id}')

def search(query,id):
    data=call('POST','/search',data={'query':query,'top_k':50},base=AI)
    return [r for r in data['results'] if r['document_id']==id]

def run():
    iit=login('responsable.nau.iit@gmail.com','Demo@2026!');isa=login('responsable.nau.isa@gmail.com','Demo@2026!');candidate=login('test@gmail.com','test2026a')
    ids=[];tag='RECETTE_'+uuid.uuid4().hex[:12]
    text=f'# {tag}\n\nDocument technique fictif SmartCampus. Identifiant unique {tag}. Extraction, indexation et publication de test.\n'.encode()
    def create(name,data,mime):
        d=call('POST','/documents',iit,{'nom':tag+' '+name,'type':'TEST TECHNIQUE'},('file',name,data,mime));ids.append(d['id']);return d
    try:
        call('GET','/documents',expected=(401,));call('GET','/documents',candidate,expected=(403,))
        d=create('recette.md',text,'text/markdown');id=d['id'];school=call('GET','/auth/me',iit)['responsable']['etablissement']['id'];assert d['etablissementId']==school
        assert all(x['id']!=id for x in call('GET','/documents',isa))
        for method,path,data,file in [('GET',f'/documents/{id}',None,None),('GET',f'/documents/{id}/versions',None,None),('PATCH',f'/documents/{id}',{'nom':'interdit'},None),('PATCH',f'/documents/{id}',{'statutPublication':'PUBLIE'},None),('POST',f'/documents/{id}/versions',None,('file','interdit.md',text,'text/markdown')),('POST',f'/documents/{id}/retry',None,None),('DELETE',f'/documents/{id}',None,None)]:
            call(method,path,isa,data,file,expected=(403,404))
        print('OK : permissions interétablissements et rattachement automatique')
        d,p=wait_job(id,iit);assert count_chunks(id)>0;assert not search(tag,id)
        call('PATCH',f'/documents/{id}',iit,{'statutPublication':'PUBLIE'});assert search(tag,id)
        old=d['versions'][0]['id'];call('PATCH',f'/documents/{id}',iit,{'nom':tag+' modifié'});wait_job(id,iit);assert not search(tag,id)
        call('PATCH',f'/documents/{id}',iit,{'statutPublication':'PUBLIE'});assert search(tag,id)
        call('POST',f'/documents/{id}/versions',iit,file=('file','recette-v2.md',text+b'Nouvelle version valide.','text/markdown'))
        d,p=wait_job(id,iit);assert d['versions'][0]['version']==2;assert count_chunks(id,old)==0;assert not search(tag,id)
        call('PATCH',f'/documents/{id}',iit,{'statutPublication':'PUBLIE'});assert all(r['version_id']!=old for r in search(tag,id));assert search(tag,id)
        print('OK : ajout, indexation, publication, modification, version et exclusion du brouillon')
        failed=create('vide.md',b'   \n','text/markdown');fid=failed['id'];_,p=wait_job(fid,iit,'ECHEC');assert count_chunks(fid)==0
        call('POST',f'/documents/{fid}/retry',iit);_,p2=wait_job(fid,iit,'ECHEC');assert p2['id']!=p['id'];assert count_chunks(fid)==0
        call('POST',f'/documents/{fid}/versions',iit,file=('file','corrige.md',text,'text/markdown'));wait_job(fid,iit);assert count_chunks(fid)>0
        print('OK : traitement échoué, relance sans doublon et récupération avec fichier corrigé')
        for name,mime in [('recette_pdf_textuel.pdf','application/pdf'),('recette_docx.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document')]:
            doc=create(name,(FIXTURES/name).read_bytes(),mime);wait_job(doc['id'],iit);assert count_chunks(doc['id'])>0
        print('OK : PDF textuel et DOCX')
    finally:
        cleanup_errors=[]
        for id in ids:
            try:
                call('DELETE',f'/documents/{id}',iit);assert count_chunks(id)==0, 'Suppression vectorielle non atomique';wait_deleted(id);assert not search(tag,id);print(f'OK : retrait et nettoyage du document de test {id}')
            except Exception as e:
                cleanup_errors.append(id);print(f'ATTENTION : nettoyer uniquement le document de test {id} : {e}')
        if cleanup_errors: raise RuntimeError(f'Nettoyage à vérifier pour {cleanup_errors}')
    print('RECETTE OMAR : OK')

if __name__=='__main__':run()

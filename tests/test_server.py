import os,tempfile
os.environ['CINE_DATA']=tempfile.mkdtemp();os.environ['CINE_TOKEN']='test-token'
from fastapi.testclient import TestClient
from server import app,state,snapshot
import server
import pytest
@pytest.fixture(autouse=True)
def fake_media_probe(monkeypatch):
    monkeypatch.setattr(server,'duration',lambda path,kind: 240 if path.read_bytes()==b'test-media' else None)
c=TestClient(app); h={'x-admin-token':'test-token'}
def test_flow():
    assert c.get('/api/state').status_code==200
    assert c.post('/api/films',json={'title':'Curta'}).status_code==403
    f=c.post('/api/films',headers=h,json={'title':'Curta teste'}).json();fid=f['id']
    body={'film':fid,'position':10,'playing':True}
    assert c.post('/api/control',headers=h,json=body).status_code==400
    for kind in ['video','audio']: assert c.put(f'/api/films/{fid}/{kind}',headers=h,content=b'test-media').status_code==200
    assert c.post('/api/control',headers=h,json=body).status_code==200
    assert 12.9<snapshot(state['updated']+3)['position']<13.1
    assert c.get(f'/media/{fid}-audio.mp3').content==b'test-media'
    assert c.get(f'/media/{fid}-audio.mp3',headers={'Range':'bytes=0-3'}).status_code==206
    assert c.delete(f'/api/films/{fid}',headers=h).status_code==409
    assert c.post('/api/control',headers=h,json={'film':fid,'position':20,'playing':False}).status_code==200
    assert snapshot(state['updated']+5)['position']==20
    assert c.post('/api/control',headers=h,json={'film':None,'position':0,'playing':False}).status_code==200
    assert c.delete(f'/api/films/{fid}',headers=h).status_code==200
    assert c.get('/api/qr',params={'url':'http://localhost:8000/?mode=visitor'}).content.startswith(b'\x89PNG')

def test_presence_and_metrics():
    assert c.get('/api/metrics').status_code==403
    assert c.post('/api/presence',json={'id':'invalid'}).status_code==400
    for ident,drift in [('a'*32,.1),('b'*32,.7)]:
        assert c.post('/api/presence',json={'id':ident,'ready':True,'drift':drift}).status_code==200
    m=c.get('/api/metrics',headers=h).json()
    assert m=={'connected':2,'ready':2,'meanDrift':.4,'outOfSync':1}

def test_order_and_expiry():
    a=c.post('/api/films',headers=h,json={'title':'A'}).json()['id'];b=c.post('/api/films',headers=h,json={'title':'B'}).json()['id']
    assert c.patch(f'/api/films/{b}/order',headers=h,json={'direction':-1}).status_code==200
    assert [f['id'] for f in snapshot()['films']][-2:]==[b,a]
    for kind in ['video','audio']:c.put(f'/api/films/{a}/{kind}',headers=h,content=b'test-media')
    c.post('/api/control',headers=h,json={'film':a,'position':10,'playing':True})
    s=snapshot(state['updated']+10);assert s['playing'] is True and s['position']==20
    s=snapshot(state['updated']+16);assert s['playing'] is False and s['position']==25
    c.post('/api/control',headers=h,json={'film':None,'position':0,'playing':False})
    for f in [a,b]:c.delete(f'/api/films/{f}',headers=h)

def test_external_audio_only():
    f=c.post('/api/films',headers=h,json={'title':'Externo','mode':'external'}).json();fid=f['id']
    assert f['mode']=='external'
    assert c.put(f'/api/films/{fid}/audio',headers=h,content=b'test-media').status_code==200
    assert c.post('/api/control',headers=h,json={'film':fid,'position':12,'playing':True}).status_code==200
    assert 13.9<snapshot(state['updated']+2)['position']<14.1
    assert c.post('/api/control',headers=h,json={'film':fid,'position':14,'playing':False}).status_code==200
    assert snapshot(state['updated']+2)['position']==14
    c.post('/api/control',headers=h,json={'film':None,'position':0,'playing':False})
    assert c.delete(f'/api/films/{fid}',headers=h).status_code==200

def test_public_address(monkeypatch):
    monkeypatch.delenv('CINE_PUBLIC_URL',raising=False)
    a=c.get('/api/address').json()
    assert a['url']==a['localUrl'] and a['publicUrl'] is None
    monkeypatch.setenv('CINE_PUBLIC_URL','https://cine.example.org/')
    a=c.get('/api/address').json()
    assert a['url']==a['publicUrl']=='https://cine.example.org/ouvir'
    assert c.get('/api/qr',params={'url':a['url']}).status_code==200
    monkeypatch.setenv('CINE_PUBLIC_URL','http://cine.example.org')
    assert c.get('/api/address').status_code==200

@pytest.mark.parametrize('path,method', [('/api/control','POST'),('/api/films','POST'),('/api/presence','POST')])
def test_invalid_json(path,method):
    for content in (b'{',b'null',b'[]'):
        assert c.request(method,path,headers=h,content=content).status_code==400

def test_reject_invalid_media_and_keep_valid():
    f=c.post('/api/films',headers=h,json={'title':'Validacao','mode':'external'}).json(); fid=f['id']
    path=f'/api/films/{fid}/audio'
    assert c.put(path,headers=h,content=b'').status_code==400
    assert c.put(path,headers=h,content=b'corrupt').status_code==422
    assert c.put(path,headers=h,content=b'test-media').status_code==200
    assert c.put(path,headers=h,content=b'corrupt').status_code==422
    assert c.get(f'/media/{fid}-audio.mp3').content==b'test-media'
    c.delete(f'/api/films/{fid}',headers=h)

def test_end_of_audio():
    f=c.post('/api/films',headers=h,json={'title':'Fim','mode':'external'}).json(); fid=f['id']
    c.put(f'/api/films/{fid}/audio',headers=h,content=b'test-media')
    c.post('/api/control',headers=h,json={'film':fid,'position':239,'playing':True})
    s=snapshot(state['updated']+2)
    assert s['position']==240 and s['playing'] is False
    c.post('/api/control',headers=h,json={'film':None,'position':0,'playing':False})
    c.delete(f'/api/films/{fid}',headers=h)

def test_qr_invalid():
    assert c.get('/api/qr',params={'url':'https://'}).status_code==400
    assert c.get('/api/qr',params={'url':'https://a:b@example.org'}).status_code==400

def test_html_cache():
    assert c.get('/').headers['Cache-Control']=='no-store'
    listen=c.get('/ouvir',follow_redirects=False)
    assert listen.status_code==200
    assert listen.headers['Cache-Control']=='no-store'
    assert 'data-mode="visitor"' in listen.text

def test_title_null():
    assert c.post('/api/films',headers=h,json={'title':None}).status_code==400

def test_test_tone():
    import wave,io
    response=c.get('/test-tone.wav')
    assert response.status_code==200
    with wave.open(io.BytesIO(response.content),'rb') as w:
        assert w.getnchannels()==1 and w.getnframes()==32000

def test_session_end_flag():
    assert c.post('/api/control',headers=h,json={'film':None,'position':0,'playing':False,'ended':True}).json()['ended'] is True
    assert c.post('/api/control',headers=h,json={'film':None,'position':0,'playing':False}).json()['ended'] is False

def test_websocket_snapshot():
    with c.websocket_connect('/ws/state') as ws:
        data=ws.receive_json()
        assert 'films' in data and 'ended' in data and 'serverTime' in data

def test_pwa_assets():
    for path in ['/manifest.webmanifest','/sw.js','/icon.svg']:
        assert c.get(path).status_code==200
    assert c.get('/manifest.webmanifest').json()['name']=='Sonora AD'

def test_admin_access():
    assert 'Organizar mostra' not in c.get('/').text
    assert 'id="upload"' not in c.get('/').text
    assert 'id="upload"' not in c.get('/?mode=visitor').text
    assert c.get('/?mode=admin',follow_redirects=False).headers['location']=='/admin'
    assert 'id="adminLogin"' in c.get('/admin').text
    assert 'id="upload"' not in c.get('/admin').text
    assert c.post('/api/admin/login',json={'password':'wrong'}).status_code==403
    response=c.post('/api/admin/login',json={'password':'test-token'})
    assert response.status_code==200 and 'httponly' in response.headers['set-cookie'].lower()
    assert 'id="upload"' in c.get('/admin').text
    assert c.get('/api/metrics').status_code==200
    assert c.post('/api/control',json={'film':None,'position':0,'playing':False}).status_code==403
    assert c.post('/api/admin/logout',headers={'x-sonora-admin':'1'}).status_code==200
    assert c.get('/api/admin/session').status_code==403
    assert 'id="upload"' not in c.get('/admin').text

def test_admin_password_change(monkeypatch,tmp_path):
    monkeypatch.setattr(server,'PASSWORD_FILE',tmp_path/'password.json')
    server.admin_sessions.clear()
    server.login_attempts.clear()
    with TestClient(server.app) as client, TestClient(server.app) as other:
        headers={'x-sonora-admin':'1'}
        assert client.post('/api/admin/password',headers=headers,json={}).status_code==403
        assert client.post('/api/admin/login',json={'password':server.TOKEN}).status_code==200
        assert other.post('/api/admin/login',json={'password':server.TOKEN}).status_code==200
        payload={'current':server.TOKEN,'new':'test-only-password-321','confirmation':'test-only-password-321'}
        assert client.post('/api/admin/password',headers=headers,json={**payload,'current':'wrong'}).status_code==400
        assert client.post('/api/admin/password',headers=headers,json={**payload,'confirmation':'mismatch'}).status_code==400
        assert client.post('/api/admin/password',headers=headers,json=payload).status_code==200
        assert client.get('/api/admin/session').status_code==200
        assert other.get('/api/admin/session').status_code==403
        assert client.post('/api/admin/logout',headers=headers).status_code==200
        assert client.post('/api/admin/login',json={'password':server.TOKEN}).status_code==403
        assert client.post('/api/admin/login',json={'password':payload['new']}).status_code==200
        assert payload['new'] not in server.PASSWORD_FILE.read_text()
        assert other.get('/api/metrics',headers={'x-admin-token':server.TOKEN}).status_code==403
    server.admin_sessions.clear()
    server.login_attempts.clear()


def test_admin_has_no_synthetic_voice_controls():
    server.login_attempts.clear()
    with TestClient(app) as client:
        assert 'id="readPage"' not in client.get('/admin').text
        assert client.post('/api/admin/login',json={'password':server.TOKEN}).status_code==200
        page=client.get('/admin').text
        for control in ('readPage','readMetrics','speakControls','focusVoice','eventVoice','readerPanel'):
            assert f'id="{control}"' not in page
        assert 'id="testAudio"' in page and 'id="audioFile"' in page
        assert 'id="readPage"' in client.get('/?mode=visitor').text


def test_admin_recovery_revision(monkeypatch,tmp_path):
    monkeypatch.setattr(server,'PASSWORD_FILE',tmp_path/'password.json')
    monkeypatch.setattr(server,'RECOVERY_REVISION','test-first')
    server.store_password('temporary-test-password')
    assert server.verify_password('temporary-test-password')
    assert not server.verify_password(server.TOKEN)
    monkeypatch.setattr(server,'RECOVERY_REVISION','test-second')
    assert server.verify_password(server.TOKEN)
    assert not server.verify_password('temporary-test-password')


def test_public_address_fallback(monkeypatch):
    monkeypatch.setenv('CINE_PUBLIC_URL','invalid-address')
    monkeypatch.setenv('RENDER_EXTERNAL_URL','https://example.onrender.com')
    assert c.get('/api/address').json()['publicUrl']=='https://example.onrender.com/ouvir'
    monkeypatch.setenv('CINE_PUBLIC_URL','https://example.org/ouvir')
    assert c.get('/api/address').json()['publicUrl']=='https://example.org/ouvir'


def test_event_program_public_and_protected(monkeypatch,tmp_path):
    monkeypatch.setattr(server,'EVENT_PROGRAM_FILE',tmp_path/'event.json')
    payload={'title':'Mostra teste','text':'Abertura às 19h.\nExibição de curtas.'}
    assert c.put('/api/event-program',json=payload).status_code==403
    assert c.put('/api/event-program',headers=h,json=payload).status_code==200
    assert c.get('/api/state').json()['eventProgram']==payload
    assert c.put('/api/event-program',headers=h,json={'title':123}).status_code==400


def test_rename_film_preserves_media_and_order():
    f=c.post('/api/films',headers=h,json={'title':'Nome original','mode':'external'}).json()
    fid=f['id']; path=f'/api/films/{fid}/title'
    try:
        assert c.put(f'/api/films/{fid}/audio',headers=h,content=b'test-media').status_code==200
        before=snapshot()['films']
        original=next(x for x in before if x['id']==fid)
        assert c.patch(path,json={'title':'Novo'}).status_code==403
        for invalid in ('', '   ', None, 'a'*151):
            assert c.patch(path,headers=h,json={'title':invalid}).status_code==400
        response=c.patch(path,headers=h,json={'title':' Novo título '})
        assert response.status_code==200
        assert response.json()==dict(original,title='Novo título')
        after=snapshot()['films']
        assert [x['id'] for x in before]==[x['id'] for x in after]
        assert next(x for x in after if x['id']==fid)==dict(original,title='Novo título')
        assert c.get(original['audio']).content==b'test-media'
        assert c.patch('/api/films/0000000000000000/title',headers=h,json={'title':'X'}).status_code==404
    finally:
        c.delete(f'/api/films/{fid}',headers=h)


def test_film_introduction_edit():
    f=c.post('/api/films',headers=h,json={'title':'Introducao teste','mode':'external'}).json()
    fid=f['id']; path=f'/api/films/{fid}/introduction'
    try:
        assert c.put(f'/api/films/{fid}/audio',headers=h,content=b'test-media').status_code==200
        original=next(x for x in snapshot()['films'] if x['id']==fid)
        assert c.patch(path,json={'synopsis':'Teste'}).status_code==403
        for invalid in ({},{'synopsis':None},{'theme':'x'*301},{'credits':'x'}):
            assert c.patch(path,headers=h,json=invalid).status_code==400
        intro={'synopsis':'Sinopse teste','team':'Equipe teste','advisors':'Orientacao teste'}
        response=c.patch(path,headers=h,json=intro)
        assert response.status_code==200
        assert response.json()==dict(original,introduction=intro)
        assert c.patch(path,headers=h,json={'theme':'Tema'}).status_code==200
        actual=next(x for x in c.get('/api/state').json()['films'] if x['id']==fid)
        assert actual==dict(original,introduction=dict(intro,theme='Tema'))
        assert c.get(original['audio']).content==b'test-media'
    finally:
        c.delete(f'/api/films/{fid}',headers=h)


def test_operator_introduction_command():
    f=c.post('/api/films',headers=h,json={'title':'Apresentacao','mode':'external'}).json()
    fid=f['id']; path='/api/control/introduction'
    try:
        assert c.put(f'/api/films/{fid}/audio',headers=h,content=b'test-media').status_code==200
        assert c.post(path,json={'film':fid}).status_code==403
        assert c.post('/api/control',headers=h,json={'film':fid,'position':0,'playing':False}).status_code==200
        assert c.post(path,headers=h,json={'film':fid}).status_code==400
        assert c.patch(f'/api/films/{fid}/introduction',headers=h,json={'synopsis':'Sinopse'}).status_code==200
        first=c.post(path,headers=h,json={'film':fid}).json()['command']
        assert snapshot()['introductionCommand']==first
        assert snapshot()['playing'] is False
        second=c.post(path,headers=h,json={'film':fid}).json()['command']
        assert second['id']!=first['id']
        assert c.post('/api/control',headers=h,json={'film':fid,'position':0,'playing':True}).status_code==200
        assert snapshot()['introductionCommand'] is None
        assert c.post(path,headers=h,json={'film':fid}).status_code==409
    finally:
        c.post('/api/control',headers=h,json={'film':None,'position':0,'playing':False})
        c.delete(f'/api/films/{fid}',headers=h)


def test_select_film_presents_once_and_heartbeat_does_not_repeat():
    f=c.post('/api/films',headers=h,json={'title':'Selecao automatica','mode':'external'}).json()
    fid=f['id']
    try:
        assert c.put(f'/api/films/{fid}/audio',headers=h,content=b'test-media').status_code==200
        assert c.patch(f'/api/films/{fid}/introduction',headers=h,json={'synopsis':'Sinopse'}).status_code==200
        control={'film':fid,'position':0,'playing':False}
        selected=c.post('/api/control',headers=h,json=dict(control,presentIntroduction=True)).json()
        command=selected['introductionCommand']
        assert command['film']==fid and not selected['playing']
        assert c.post('/api/control',headers=h,json=control).json()['introductionCommand']==command
        repeated=c.post('/api/control',headers=h,json=dict(control,presentIntroduction=True)).json()
        assert repeated['introductionCommand']['id']!=command['id']
        assert c.post('/api/control',headers=h,json=dict(control,playing=True,presentIntroduction=True)).json()['introductionCommand'] is None
    finally:
        c.post('/api/control',headers=h,json={'film':None,'position':0,'playing':False})
        c.delete(f'/api/films/{fid}',headers=h)

def test_admin_download_media():
    fid=c.post('/api/films',headers=h,json={'title':'Curta para download','mode':'integrated'}).json()['id']
    try:
        for kind,ext in [('audio','mp3'),('video','mp4')]:
            path=f'/api/admin/films/{fid}/download/{kind}'
            assert c.get(path).status_code==403
            assert c.get(path,headers=h).status_code==404
            assert c.put(f'/api/films/{fid}/{kind}',headers=h,content=b'test-media').status_code==200
            response=c.get(path,headers=h)
            assert response.status_code==200
            assert response.content==b'test-media'
            assert 'attachment' in response.headers['content-disposition']
            assert ext in response.headers['content-disposition']
            assert 'no-store' in response.headers['cache-control']
            assert c.get(path).status_code==403
        assert c.get(f'/api/admin/films/{fid}/download/other',headers=h).status_code==404
    finally:
        c.delete(f'/api/films/{fid}',headers=h)


def test_contra_corrente_preserves_embedded_audio(monkeypatch,tmp_path):
    fid='a9b80468f825f937'
    original={'id':fid,'title':'Contra a corrente','mode':'external','audio':'/media/'+fid+'-audio.mp3'}
    monkeypatch.setattr(server,'films',[original])
    monkeypatch.setattr(server,'DATA',tmp_path)
    monkeypatch.setattr(server,'PERSISTENCE',None)
    monkeypatch.setattr(server,'auth',lambda req:None)
    monkeypatch.setattr(server,'has_aac_audio',lambda path:True)
    monkeypatch.setattr(server,'state',{'film':None})
    def unexpected(*args):
        pytest.fail('The original audio must not be stripped')
    monkeypatch.setattr(server,'prepare_individual_video',unexpected)
    response=c.put('/api/films/'+fid+'/video',content=b'test-media')
    assert response.status_code==200
    assert response.json()['videoSilent'] is False
    assert (tmp_path/(fid+'-video.mp4')).read_bytes()==b'test-media'
    monkeypatch.setattr(server,'has_aac_audio',lambda path:False)
    response=c.put('/api/films/'+fid+'/video',content=b'test-media')
    assert response.status_code==422
    assert (tmp_path/(fid+'-video.mp4')).read_bytes()==b'test-media'


def test_video_upload_one_gib_boundary_and_disk_guard(monkeypatch,tmp_path):
    from types import SimpleNamespace
    fid='1111111111111111'
    monkeypatch.setattr(server,'films',[{'id':fid,'title':'Limite','mode':'integrated'}])
    monkeypatch.setattr(server,'DATA',tmp_path)
    monkeypatch.setattr(server,'PERSISTENCE',None)
    monkeypatch.setattr(server,'auth',lambda req:None)
    monkeypatch.setattr(server,'state',{'film':None})
    assert server.MAX['video']==1024**3
    assert server.MAX['audio']==30*1024**2
    monkeypatch.setattr(server.shutil,'disk_usage',lambda path:SimpleNamespace(free=2*1024**3))
    path='/api/films/'+fid+'/video'
    # Exercise the declared-size boundary without allocating a GiB of test data.
    assert c.put(path,headers={'content-length':str(1024**3+1)},content=b'test-media').status_code==413
    assert c.put(path,headers={'content-length':str(1024**3)},content=b'test-media').status_code==200
    monkeypatch.setattr(server.shutil,'disk_usage',lambda path:SimpleNamespace(free=1))
    assert c.put(path,content=b'test-media').status_code==507
    assert (tmp_path/(fid+'-video.mp4')).read_bytes()==b'test-media'


def test_large_contra_corrente_conversion_keeps_audio(monkeypatch,tmp_path):
    from types import SimpleNamespace
    fid='a9b80468f825f937'
    original={'id':fid,'title':'Contra a corrente','mode':'external','audio':'/media/'+fid+'-audio.mp3'}
    monkeypatch.setattr(server,'films',[original])
    monkeypatch.setattr(server,'DATA',tmp_path)
    monkeypatch.setattr(server,'PERSISTENCE',None)
    monkeypatch.setattr(server,'auth',lambda req:None)
    monkeypatch.setattr(server,'state',{'film':None})
    monkeypatch.setattr(server.shutil,'disk_usage',lambda path:SimpleNamespace(free=2*1024**3))
    monkeypatch.setattr(server,'has_aac_audio',lambda path:True)
    calls=[]
    def convert(source,target,limit,preserve_audio=False):
        calls.append(preserve_audio)
        target.write_bytes(b'test-media')
    monkeypatch.setattr(server,'prepare_individual_video',convert)
    response=c.put('/api/films/'+fid+'/video',content=b'original incompatible video')
    assert response.status_code==200
    assert calls==[True]
    assert response.json()['videoSilent'] is False


def test_ready_silent_video_bypasses_busy_conversion_queue(monkeypatch,tmp_path):
    fid='528cf92352e2d0cc'
    monkeypatch.setattr(server,'films',[{'id':fid,'title':'MARIAS','mode':'external','audio':'/media/'+fid+'-audio.mp3'}])
    monkeypatch.setattr(server,'DATA',tmp_path)
    monkeypatch.setattr(server,'PERSISTENCE',None)
    monkeypatch.setattr(server,'auth',lambda req:None)
    monkeypatch.setattr(server,'state',{'film':None})
    monkeypatch.setattr(server,'VIDEO_UPLOAD_COMMITTED',{})
    monkeypatch.setattr(server,'ready_silent_video',lambda path:226.0)
    class BusyQueue:
        async def __aenter__(self):
            pytest.fail('A ready MP4 must never enter the conversion queue')
        async def __aexit__(self,*args):
            return False
    monkeypatch.setattr(server,'VIDEO_PROCESS_LOCK',BusyQueue())
    response=c.put('/api/films/'+fid+'/video',content=b'test-media')
    assert response.status_code==200
    assert response.json()['videoSilent'] is True
    assert response.json()['videoDuration']==226.0
    assert (tmp_path/(fid+'-video.mp4')).read_bytes()==b'test-media'
    assert fid in server.VIDEO_UPLOAD_COMMITTED


def test_ready_video_probe_rejects_audio_and_incompatible_formats(monkeypatch,tmp_path):
    import json
    info={'streams':[{'codec_type':'video','codec_name':'h264','pix_fmt':'yuv420p'}],
          'format':{'format_name':'mov,mp4,m4a,3gp,3g2,mj2','duration':'226','tags':{'major_brand':'isom'}}}
    monkeypatch.setattr(server.subprocess,'check_output',lambda *a,**kw:json.dumps(info).encode())
    assert server.ready_silent_video(tmp_path/'ready.mp4')==226
    info['streams'].append({'codec_type':'audio','codec_name':'aac'})
    assert server.ready_silent_video(tmp_path/'ready.mp4') is None
    info['streams'].pop()
    info['streams'][0]['codec_name']='hevc'
    assert server.ready_silent_video(tmp_path/'ready.mp4') is None
    info['streams'][0]['codec_name']='h264'
    info['format']['tags']['major_brand']='qt  '
    assert server.ready_silent_video(tmp_path/'ready.mp4') is None


def test_stale_upload_cannot_replace_newer_video(monkeypatch,tmp_path):
    fid='528cf92352e2d0cc'
    original={'id':fid,'title':'MARIAS','mode':'external','audio':'/media/'+fid+'-audio.mp3','video':'/media/'+fid+'-video.mp4'}
    monkeypatch.setattr(server,'films',[original])
    monkeypatch.setattr(server,'DATA',tmp_path)
    monkeypatch.setattr(server,'PERSISTENCE',None)
    monkeypatch.setattr(server,'auth',lambda req:None)
    monkeypatch.setattr(server,'state',{'film':None})
    monkeypatch.setattr(server,'VIDEO_UPLOAD_COMMITTED',{fid:10**30})
    monkeypatch.setattr(server,'ready_silent_video',lambda path:226.0)
    target=tmp_path/(fid+'-video.mp4')
    target.write_bytes(b'newer')
    response=c.put('/api/films/'+fid+'/video',content=b'test-media')
    assert response.status_code==409
    assert target.read_bytes()==b'newer'

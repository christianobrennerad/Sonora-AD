import hashlib
import json
from pathlib import Path
import pytest
from persistent_catalog import PersistentCatalog, PersistenceError

def test_versioned_audio_restore(tmp_path, monkeypatch):
    store=PersistentCatalog("https://example.supabase.co","test-key")
    objects={}
    def request(path, method="GET", data=None, mime="application/json", headers=None):
        key=path.replace("/object/authenticated/","/object/")
        if method=="POST": objects[key]=data; return b""
        return objects[key]
    monkeypatch.setattr(store,"request",request)
    original=tmp_path/"source.mp3"
    original.write_bytes(b"example audio")
    name=store.upload("0123456789abcdef-audio.mp3",original)
    assert hashlib.sha256(original.read_bytes()).hexdigest() in name
    target=tmp_path/"restored.mp3"
    store.restore(name,target)
    assert target.read_bytes()==original.read_bytes()
    original.write_bytes(b"new audio")
    other=store.upload("0123456789abcdef-audio.mp3",original)
    assert name!=other
    store.restore(name,target)
    assert target.read_bytes()==b"example audio"
    objects[store.media_path(name)]=b"corrupt"
    with pytest.raises(PersistenceError): store.restore(name,target)
    assert target.read_bytes()==b"example audio"

def test_catalog_roundtrip(monkeypatch):
    store=PersistentCatalog("https://example.supabase.co","test-key")
    rows=[]
    def request(path,method="GET",data=None,mime="application/json",headers=None):
        if method=="POST": rows[:]=[json.loads(data)]; return b""
        return json.dumps(rows).encode()
    monkeypatch.setattr(store,"request",request)
    assert store.read() is None
    store.write([{"id":"0123456789abcdef","title":"Mostra"}],{"title":"Evento","text":"Programação"})
    assert store.read()["event_program"]["text"]=="Programação"

def test_reject_unsafe_media_path():
    store=PersistentCatalog("https://example.supabase.co","test-key")
    with pytest.raises(PersistenceError): store.media_path("../secret")


def test_versioned_video_restore(tmp_path, monkeypatch):
    store=PersistentCatalog("https://example.supabase.co","test-key")
    saved={}
    def request(path, method="GET", data=None, mime="application/json", headers=None):
        name=path.rsplit("/",1)[-1]
        if method=="POST":
            assert mime=="video/mp4"
            saved[name]=data
            return b""
        return saved[name]
    monkeypatch.setattr(store,"request",request)
    original=tmp_path/"video.mp4"
    original.write_bytes(b"example video")
    name=store.upload("0123456789abcdef-video.mp4",original)
    assert name.endswith(".mp4")
    target=tmp_path/"restored.mp4"
    store.restore(name,target)
    assert target.read_bytes()==original.read_bytes()


def test_video_storage_fast_path_preserves_private_policy(monkeypatch):
    store=PersistentCatalog("https://example.supabase.co","test-key")
    mib=1024**2
    bucket={"public":False,"file_size_limit":30*mib,"allowed_mime_types":["video/mp4","audio/mpeg"]}
    writes=[]
    def request(path,method="GET",data=None,**kwargs):
        assert path=="/storage/v1/bucket/sonora-media"
        if method=="PUT":
            payload=json.loads(data)
            writes.append(payload)
            bucket.update(payload)
        return json.dumps(bucket).encode()
    monkeypatch.setattr(store,"request",request)
    assert store.video_limit(34*mib)==45*mib
    assert writes==[{"public":False,"file_size_limit":45*mib,"allowed_mime_types":["video/mp4","audio/mpeg"]}]
    assert store.video_limit(36*mib)==45*mib
    assert len(writes)==1
    assert store.media_limit("video.mp4")==45*mib
    assert store.media_limit("audio.mp3")==30*mib


def test_video_storage_limit_fallback(monkeypatch):
    store=PersistentCatalog("https://example.supabase.co","test-key")
    mib=1024**2
    calls=[]
    def request(path,method="GET",data=None,**kwargs):
        calls.append(method)
        if method=="PUT":
            raise PersistenceError("Global cap")
        return json.dumps({"public":False,"file_size_limit":30*mib,"allowed_mime_types":["video/mp4"]}).encode()
    monkeypatch.setattr(store,"request",request)
    assert store.video_limit(25*mib)==30*mib
    assert store.video_limit(60*mib)==30*mib
    assert not calls
    assert store.video_limit(34*mib)==30*mib
    assert calls==["GET","PUT"]


def test_video_storage_never_changes_public_or_custom_policy(monkeypatch):
    store=PersistentCatalog("https://example.supabase.co","test-key")
    mib=1024**2
    for policy in [
        {"public":True,"file_size_limit":30*mib,"allowed_mime_types":["video/mp4"]},
        {"public":False,"file_size_limit":20*mib,"allowed_mime_types":["video/mp4"]},
        {"public":False,"file_size_limit":30*mib,"allowed_mime_types":["audio/mpeg"]},
    ]:
        def request(path,method="GET",data=None,**kwargs):
            assert method=="GET"
            return json.dumps(policy).encode()
        monkeypatch.setattr(store,"request",request)
        assert store.video_limit(34*mib)==30*mib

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

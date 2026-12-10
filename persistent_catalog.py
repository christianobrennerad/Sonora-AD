"""Private Supabase persistence for the Sonora AD audio and accessible-video catalog.

The server is the only holder of the secret. No browser credentials.
"""
import json
import hashlib
import os
import re
import urllib.request
import urllib.error
from datetime import datetime, timezone

MEDIA_RE = re.compile(r"[a-f0-9]{16}-(?:audio(?:-[a-f0-9]{64})?\.mp3|video(?:-[a-f0-9]{64})?\.mp4)\Z")

class PersistenceError(RuntimeError):
    pass

class PersistentCatalog:
    def __init__(self, url, key, bucket="sonora-media"):
        self.url = url.rstrip("/")
        if not re.fullmatch(r"https://[a-z0-9]+\.supabase\.co", self.url):
            raise PersistenceError("Invalid Supabase project URL")
        if not key or not re.fullmatch(r"[a-zA-Z0-9_-]+", bucket):
            raise PersistenceError("Invalid persistence configuration")
        self.key, self.bucket = key, bucket

    @classmethod
    def from_env(cls):
        url = os.getenv("SUPABASE_URL")
        key = os.getenv("SUPABASE_SECRET_KEY") or os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        if not url and not key:
            return None
        return cls(url or "", key or "", os.getenv("SUPABASE_BUCKET", "sonora-media"))

    def request(self, path, method="GET", data=None, mime="application/json", headers=None):
        h = {"apikey": self.key, "Content-Type": mime}
        if not self.key.startswith("sb_secret_"):
            h["Authorization"] = "Bearer " + self.key
        h.update(headers or {})
        try:
            with urllib.request.urlopen(urllib.request.Request(self.url + path, data=data, headers=h, method=method), timeout=45) as response:
                return response.read()
        except (OSError, ValueError) as exc:
            raise PersistenceError("Persistent storage request failed") from exc

    def read(self):
        rows = json.loads(self.request("/rest/v1/sonora_catalog?id=eq.main&select=films,event_program"))
        return rows[0] if rows else None

    def write(self, films, program):
        data = json.dumps({"id":"main","films":films,"event_program":program,"updated_at":datetime.now(timezone.utc).isoformat()}, ensure_ascii=False).encode()
        self.request("/rest/v1/sonora_catalog?on_conflict=id", "POST", data, headers={"Prefer":"resolution=merge-duplicates,return=minimal"})

    def read_runtime(self, name):
        if name not in ("feedback", "admin_password"):
            raise PersistenceError("Invalid runtime record")
        rows = json.loads(self.request("/rest/v1/sonora_runtime?id=eq."+name+"&select=value"))
        return rows[0]["value"] if rows else None

    def write_runtime(self, name, value):
        if name not in ("feedback", "admin_password"):
            raise PersistenceError("Invalid runtime record")
        data=json.dumps({"id":name,"value":value},ensure_ascii=False).encode()
        self.request("/rest/v1/sonora_runtime?on_conflict=id","POST",data,headers={"Prefer":"resolution=merge-duplicates,return=minimal"})

    def media_path(self, name):
        if not MEDIA_RE.fullmatch(name):
            raise PersistenceError("Unsupported persistent media name")
        return "/storage/v1/object/" + self.bucket + "/" + name

    def video_limit(self, source_size):
        """Use the private bucket's larger fast path for medium-size videos.

        Only expand the original 30 MiB bucket policy, never its visibility
        or allowed content types. If Storage refuses, keep the old limit.
        """
        fallback = 30 * 1024**2
        maximum = 45 * 1024**2
        if source_size <= fallback or source_size > maximum:
            return fallback
        if self.bucket != "sonora-media":
            return fallback
        path = "/storage/v1/bucket/" + self.bucket
        try:
            bucket = json.loads(self.request(path))
            allowed = bucket.get("allowed_mime_types")
            if bucket.get("public") is not False or not isinstance(allowed, list) or "video/mp4" not in allowed:
                return fallback
            current = bucket.get("file_size_limit")
            if isinstance(current, int) and current >= maximum:
                return maximum
            if current != fallback:
                return fallback
            payload = json.dumps({"public": False, "allowed_mime_types": allowed, "file_size_limit": maximum}).encode()
            self.request(path, "PUT", payload)
            verified = json.loads(self.request(path))
            if verified.get("public") is False and verified.get("file_size_limit") == maximum and verified.get("allowed_mime_types") == allowed:
                return maximum
        except (PersistenceError, ValueError, TypeError, AttributeError):
            pass
        return fallback

    @staticmethod
    def media_limit(name):
        return (45 if name.endswith(".mp4") else 30) * 1024**2

    def upload(self, name, source):
        if source.stat().st_size > self.media_limit(name):
            raise PersistenceError("Media too large")
        if not MEDIA_RE.fullmatch(name):
            raise PersistenceError("Invalid media name")
        data = source.read_bytes()
        if not data:
            raise PersistenceError("Empty media")
        digest = hashlib.sha256(data).hexdigest()
        stem, ext = name.rsplit(".", 1)
        version = stem + "-" + digest + "." + ext
        self.request(self.media_path(version), "POST", data, "video/mp4" if ext == "mp4" else "audio/mpeg", {"x-upsert":"true"})
        return version

    def restore(self, name, target):
        path = self.media_path(name).replace("/object/", "/object/authenticated/", 1)
        data = self.request(path)
        if not data or len(data)>self.media_limit(name):
            raise PersistenceError("Invalid stored media")
        if len(name) > 40 and hashlib.sha256(data).hexdigest() != name.rsplit("-", 1)[1].rsplit(".", 1)[0]:
            raise PersistenceError("Stored media checksum mismatch")
        tmp = target.with_suffix(".restore.tmp")
        tmp.write_bytes(data)
        tmp.replace(target)

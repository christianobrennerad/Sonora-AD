import json, shutil, subprocess
import pytest
from server import strip_video_audio

@pytest.mark.skipif(not shutil.which('ffmpeg') or not shutil.which('ffprobe'),reason='FFmpeg required')
def test_strip_video_audio(tmp_path):
    source=tmp_path/'source.mp4'
    target=tmp_path/'silent.mp4'
    subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','color=c=black:s=160x120:r=10','-f','lavfi','-i','sine=frequency=440','-t','1','-c:v','libx264','-c:a','aac',str(source)],check=True)
    strip_video_audio(source,target)
    streams=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(target)]))['streams']
    assert [s['codec_type'] for s in streams]==['video']

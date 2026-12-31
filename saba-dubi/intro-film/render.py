import sys,base64,subprocess,os,time,threading,http.server,functools
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='/home/claude/film'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
mode,w=sys.argv[1],sys.argv[2]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(); pg.on('console',lambda m:print('C',m.text[:300]) if m.type=='error' else None); pg.on('pageerror',lambda e:print('E',e))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?w={w}'); pg.wait_for_function('window.READY',timeout=60000)
    if mode=='stills':
        print(pg.evaluate('[TOTAL,STARTS]')); os.makedirs('st',exist_ok=True)
        for t in map(float,sys.argv[3:]):
            s=time.time(); d=pg.evaluate('t=>shot(t)',t); open(f'st/{t:05.1f}.jpg','wb').write(base64.b64decode(d)); print(t,round(time.time()-s,2))
    else:
        a,z,o=int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]; tmp=o[:-4]+'.tmp.mp4'
        f=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-vf','scale=in_range=pc:out_range=tv,format=yuv420p','-c:v','libx264','-crf','18','-preset','veryfast','-g','60','-video_track_timescale','15360',tmp],stdin=subprocess.PIPE)
        for n in range(a,z): f.stdin.write(base64.b64decode(pg.evaluate('t=>shot(t)',n/30)))
        f.stdin.close(); assert f.wait()==0; os.rename(tmp,o); print('done',o)
    b.close()

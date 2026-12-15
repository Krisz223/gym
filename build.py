# Builds the iPhone home-screen app (index.html) from src/gym-log.html. Run after every page change.
import hashlib,os,re
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'src','gym-log.html'),encoding='utf8').read()
def rep(a,b):
    global src; assert src.count(a)==1,a[:60]; src=src.replace(a,b)
rep('useLocal("Csak ezen az eszközön mentődik");return','useLocal("Mentve a telefonodon, csak te látod");return')
head='''<!doctype html><html lang="hu"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Edzés">
<meta name="theme-color" content="#141312"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icons/apple-touch-icon.png"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}[hidden]{display:none!important}</style>
</head><body>
'''
tail='''<script>
// offline + keep data: home-screen apps aren't wiped like normal Safari site data, persist() asks for that too
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
</script>
</body></html>
'''
out=head+src+tail
open('index.html','w',encoding='utf8').write(out)
# bump the service-worker cache name so phones pick up the new version
ver=hashlib.sha1(out.encode()).hexdigest()[:10]
pics=sorted(os.path.relpath(os.path.join(r,f),'pics') for r,_,fs in os.walk('pics') for f in fs)  # includes pics/fx photos
sw=open('sw.template.js',encoding='utf8').read().replace('__VER__',ver).replace('__PICS__',',\n  '.join('"pics/%s"'%p for p in pics))
open('sw.js','w',encoding='utf8').write(sw)
print('built',ver,len(pics),'pics')

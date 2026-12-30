# Save as audio. Input: output of patch11.py
import sys,gzip,base64
s=open(sys.argv[1],encoding='utf8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(a[:60],s.count(a)); s=s.replace(a,b)
R=lambda f:open('/root/b/'+f,encoding='utf8').read()
k=s.index('<script type="text/plain" id="v-ph_')
s=s[:k]+'<script type="text/plain" id="x-mp3">'+base64.b64encode(gzip.compress(R('mp3w.min.js').encode(),9,mtime=0)).decode()+'</script>\n'+s[k:]
r('<option value="chapter">Stop at chapter end</option></select>','<option value="chapter">Stop at chapter end</option></select>\n    <button id="saveBtn">Save as audio</button>')
r('<footer id="player"','<div id="job" role="group" aria-label="Audio file" hidden><span id="jobName"></span><span id="jobLeft"></span><button id="jobStop">Cancel</button></div>\n<footer id="player"')
r('<input type="file" id="noteFile"','''<dialog id="save" aria-labelledby="saveHead"><form id="saveForm" novalidate><h2 id="saveHead">Save as audio</h2>
<div id="saveBy" class="seg" role="radiogroup" aria-label="What to save"><label><input type="radio" name="saveBy" value="chapter"><span>Chapter</span></label><label><input type="radio" name="saveBy" value="pages"><span>Pages</span></label></div>
<div id="savePart"><select id="saveChapter" aria-label="Chapter"></select></div>
<div id="savePages"><div><label for="saveFrom">From page</label><input id="saveFrom" inputmode="numeric" autocomplete="off"></div><div><label for="saveTo">To page</label><input id="saveTo" inputmode="numeric" autocomplete="off"></div></div>
<label for="saveVoice">Voice</label><select id="saveVoice"></select><p id="saveLoad" class="quiet" hidden></p>
<p id="saveLong" class="quiet"></p><p id="saveMsg" role="alert" hidden></p><div class="bar"><button type="button" id="saveCancel">Cancel</button><button id="saveGo" class="main">Save MP3</button></div></form></dialog>
<input type="file" id="noteFile"''')
r('Ct.rate=Ct.rate?Ct.rate*.8+i*.2:i}','Ct.rate=Ct.rate?Ct.rate*.8+i*.2:i,re.set("pace:"+engine(),Ct.rate)}')
r('</style>',R('save.css')+'</style>')
r('\nwindow.readerDebug=async()=>','\n'+R('save.js')+'\nwindow.readerDebug=async()=>')
open(sys.argv[2],'w',encoding='utf8').write(s)

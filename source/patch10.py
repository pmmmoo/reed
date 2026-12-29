# Texts of your own in the library. Input: output of patch9.py
import sys
s=open(sys.argv[1],encoding='utf8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r('a.type==="pdf"?await jr(t,ft):await Yn(t)','a.type==="pdf"?await jr(t,ft):a.type==="text"?await openText(t,a.title):await Yn(t)')
r('document.body.dataset.view="book",','document.body.dataset.view="book",document.body.dataset.kind=e.kind,')
r('of:ht.count,at:Date.now()})}','of:ht.count,len:a?.length,last:it.sent>=(a?.list.length??0)-1,at:Date.now()})}')
r('t.type.toUpperCase()','t.type==="text"?"Text":t.type.toUpperCase()')
r('`${Math.round(t.p.sec/t.p.of*100)}% read`','`${Math.round(t.type==="text"?t.p.last?100:t.p.pos/(t.p.len||1)*100:t.p.sec/t.p.of*100)}% read`')
r('ht.kind==="pdf"?"on this page":"in this chapter"','ht.kind==="pdf"?"on this page":ht.kind==="text"?"in this text":"in this chapter"')
r('wt("End of the book.")','wt(ht.kind==="text"?"End of the text.":"End of the book.")')
r('di=a=>qt(it.sec+a,0);','di=a=>ht?.kind==="text"&&a>0?null:qt(it.sec+a,0);')
r('re.del("pos:"+t.id),lr()):(i.dataset.sure=1,i.textContent="Click again to remove"','re.del("pos:"+t.id),t.type==="text"&&await ue("files","readwrite",o=>o.delete(noteKey(t.id))),lr()):(i.dataset.sure=1,i.textContent="Click again to remove"+(t.type==="text"&&nn[t.id]?" it with its notes":"")')
r('},4e3))},e.append(s,i),e}))}','},4e3))},e.append(s,...t.type==="text"?[editButton(t)]:[],i),e}))}')
r('async function sr(a,t){','async function sr(a,t){if(isTextFile(a,t))return takeTextFile(a);if(j("own").open)return ownSay("Only .txt files can be opened here.");')
r('"Choose an EPUB or PDF file."','"Choose an EPUB, PDF or .txt file."')
r('<p class="quiet">Drop an EPUB or PDF here. It stays on this computer.</p><button id="add" class="main">Choose a book</button>','<p class="quiet">Drop an EPUB, PDF or .txt file here. It stays on this computer.</p><button id="add" class="main">Choose a book</button> <button id="addText">Add text</button>')
r('<button id="notesBtn" class="inbook"','<button id="editText" class="inbook">Edit text</button>\n  <button id="notesBtn" class="inbook"')
r('accept=".epub,.pdf,application/epub+zip,application/pdf"','accept=".epub,.pdf,.txt,application/epub+zip,application/pdf,text/plain"')
r('<input type="file" id="noteFile"','''<dialog id="own" aria-labelledby="ownHead"><form id="ownForm"><h2 id="ownHead">Add text</h2>
<label for="ownTitle">Title (optional)</label><input id="ownTitle" maxlength="200" autocomplete="off" placeholder="The first words, if left empty">
<div class="bar"><label for="ownText">Text</label><button type="button" id="ownOpen" class="plain">Open a .txt file</button></div><textarea id="ownText" placeholder="Paste or type your text here"></textarea>
<p id="ownKeep" class="quiet">Highlights stay where their words are unchanged.</p>
<div id="ownVoiceRow"><label for="ownVoice">Voice</label><select id="ownVoice"></select><p id="ownLoad" class="quiet" hidden></p></div>
<p id="ownMsg" role="alert" hidden></p><div class="bar"><button type="button" id="ownCancel">Cancel</button><button id="ownGo" class="main">Save and listen</button></div></form></dialog>
<input type="file" id="ownFile" accept=".txt,text/plain" hidden>
<input type="file" id="noteFile"''')
r('</style>',open('/root/b/text.css',encoding='utf8').read()+'</style>') if s.count('</style>')==1 else sys.exit('style')
r('\nwindow.readerDebug=async()=>','\n'+open('/root/b/text.js',encoding='utf8').read()+'\nwindow.readerDebug=async()=>')
open(sys.argv[2],'w',encoding='utf8').write(s)

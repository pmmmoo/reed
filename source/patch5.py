# Full screen, notes, and Greek/German/French words. Input: output of patch4.py
import sys,re,base64,gzip
s=open(sys.argv[1],encoding='utf8').read(); B='/root/b/'
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
rd=lambda f:open(B+f,encoding='utf8').read()
pack=lambda b:base64.b64encode(gzip.compress(b,9,mtime=0)).decode()
def get(i): return gzip.decompress(base64.b64decode(re.search(r'id="%s">([^<]*)<'%i,s)[1])).decode()
def put(i,t):
    global s
    s=re.sub(r'(id="%s">)[^<]*'%i,lambda m:m[1]+pack(t.encode()),s,count=1)
# Kokoro worker: tagged words, and German and French in eSpeak
w=get('a-worker')
def rw(a,b):
    global w
    assert w.count(a)==1,(w.count(a),a); w=w.replace(a,b)
rw('Tc=["en"]','Tc=["en","de","fr"]')
rw('async function Zc(i,o){',r'''async function BRtag(i){let o=i.slice(1);if(i[0]==="i")return o;let u="";for(let C of o.split(/([;:,.!?…"“”()]+)/))u+=/\p{L}/u.test(C)?(/^\s/.test(C)?" ":"")+BR.tidy((await i6(C.trim(),i[0]==="d"?"de":"fr")).join(" ")):C;return u}async function Zc(i,o){let u="",C="";for(let p of i.split(/(\uE001[^\uE000]*\uE000)/)){if(!p)continue;if(p[0]==="\uE001"){let k;try{k=await BRtag(p.slice(1,-1))}catch(h){console.warn(h);k=await Zc0(p.slice(2,-1).replace(/[ˈˌː]/g,""),o)}u+=(/\s$/.test(C)?" ":"")+k}else{let k=await Zc0(p,o);u+=(u&&/^\s/.test(p)?" ":"")+k}C=p}return u.replace(/ +/g," ").trim()}async function Zc0(i,o){''')
rw('let k=null;if(!p)try{k=await navigator.gpu','if(BRd.de)for(let h of["de","fr"])await a6,F.writeFile("/usr/share/espeak-ng-data/"+h+"_dict",new Uint8Array(BRd[h]));let k=null;if(!p)try{k=await navigator.gpu')
rw('if(i.type==="start")postMessage','if(i.type==="start"&&(BRd=i),i.type==="start")postMessage')
put('a-worker','var BRd={};'+rd('ipa.min.js')+w)
put('p-worker',rd('pw.min.js'))
D='/usr/local/lib/python3.13/site-packages/espeakng_loader/espeak-ng-data/'
k=s.index('<script type="text/plain" id="v-ph_')
s=s[:k]+''.join('<script type="text/plain" id="x-%s">%s</script>\n'%(l,pack(open(D+l+'_dict','rb').read())) for l in('de','fr'))+s[k:]
r('glue:"a-glue"}','glue:"a-glue",de:"x-de",fr:"x-fr"}'); r('config:"p-cfg"}','config:"p-cfg",de:"x-de",fr:"x-fr"}')
r('async function ds(a){let t=j(a),','var dsKept={},ds=a=>a[0]==="x"?dsKept[a]??=ds0(a):ds0(a);async function ds0(a){let t=j(a),')
# text: keep language and italics from the book, tag foreign words
r('O&&(Z.dataset.id=O);','O&&(Z.dataset.id=O);let lg=z.getAttribute("xml:lang")||z.getAttribute("lang");lg&&(Z.lang=lg);/ital/i.test(z.getAttribute("class")||"")&&(Z.dataset.i="1");')
r('l.text=ea(l.text,ft);','l.text=ea(l.text,ft);let marks=[],seen;for(let u of d){let p=u.node.parentElement.closest("i,em,cite,[lang],[data-i]");if(p&&p!==seen){seen=p;let g=p.lang||p.closest("[lang]")?.lang||"";marks.push([p.textContent.replace(/\\s+/g," ").trim(),p.lang||/^(de|fr)/i.test(g)?g.toLowerCase():""])}}')
r('r.push({text:b,from:A','r.push({text:b,say:BRlex.foreign(b,marks),from:A')
r('type:"speak",text:t.s.text','type:"speak",text:t.s.say')
# hooks
r('ht=e,ps=a;let s=re.get("pos:"','ht=e,ps=a,noteBox.list=[],loadNotes();let s=re.get("pos:"')
r('j("view").scrollTop=0,ca();','j("view").scrollTop=0,ca(),drawNotes();')
r('async function lr(){ne(),fa(),','async function lr(){full(!1),showNotes(!1),noteBox.list=[],ne(),fa(),j("marks").replaceChildren(),')
r('p:re.get("pos:"+t.id,null)}))','p:re.get("pos:"+t.id,null)}))')
r('let a=(await ue("books","readonly",t=>t.getAll())||[]).map(','let nn={},all=await ue("books","readonly",t=>t.getAll())||[];for(let t of all)nn[t.id]=(await readNotes(t.id)).length;let a=all.map(')
r('% read`:"not started"]','% read`:"not started",nn[t.id]?`${nn[t.id]} ${nn[t.id]===1?"note":"notes"}`:""]')
r('window.readerDebug=async()=>',rd('ui.js').replace('\\','\\')+'\nwindow.readerDebug=async()=>')
i=s.rindex('<script>(()=>{'); s=s[:i]+'<script>'+rd('lex.min.js')+'</script>\n'+s[i:]
# markup
r('</style>\n</head>',rd('ui.css')+'</style>\n</head>')
r('<button id="setBtn" class="inbook"','<button id="notesBtn" class="inbook" aria-expanded="false">Notes</button>\n  <button id="fullBtn" class="inbook" title="Show only the text (F)">Full screen</button>\n  <button id="setBtn" class="inbook"')
r('<article id="text"></article></div>','<article id="text"></article><div id="marks"></div></div>\n  <aside id="notes" aria-label="Notes" hidden>\n    <div class="bar"><h2>Notes</h2><div><button id="noteIn" class="plain">Import</button><button id="noteOut" class="plain">Export</button></div></div>\n    <p id="noteNone" class="quiet">Select a passage in the text, then choose Add note. Or press N to add a note to the sentence being read.</p>\n    <div id="noteList"></div>\n  </aside>')
r('<ul id="shelf"></ul>','<ul id="shelf"></ul>\n  <div id="backup"><p>Notes are stored in this browser. Clearing Chrome’s browsing data deletes them, so export a copy now and then.</p><button id="allOut">Export all notes</button><button id="allIn">Import notes</button></div>')
r('<select id="speed" aria-label="Speed">','<button id="fullOut">Exit full screen</button>\n    <select id="speed" aria-label="Speed">')
r('<audio id="audio"></audio>','<button id="addNote" class="main" hidden>Add note</button>\n<dialog id="noteEdit" aria-labelledby="noteHead"><form id="noteForm"><h2 id="noteHead">Note</h2><blockquote id="noteQuote"></blockquote><textarea id="noteText" aria-label="Your note" placeholder="Write your note, or leave this empty to only mark the passage"></textarea><div class="bar"><button type="button" id="noteCancel">Cancel</button><button class="main">Save</button></div></form></dialog>\n<input type="file" id="noteFile" accept=".json,application/json" hidden>\n<audio id="audio"></audio>')
r('Click any sentence to start there.</p>','Click any sentence to start there. F turns full screen on and off, and N adds a note.</p>')
open(sys.argv[2],'w',encoding='utf8').write(s)

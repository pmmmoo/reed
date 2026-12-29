# reed: folder on the Mac, home screen in groups, icon bar, page number, marker styles, Settings. Input: output of patch10.py
import sys,re,urllib.parse
s=open(sys.argv[1],encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
def cut(a,b,c):
    global s
    assert s.count(a)==1,(s.count(a),a); i=s.index(a); k=s.index(b,i); s=s[:i]+c+s[k:]
R=lambda f:open('/root/b/'+f,encoding='utf8').read()
ICON='<g fill="none" stroke="#fff" stroke-linecap="round"><path stroke-width="1.8" d="M31.5 51C31.5 37 29 24 24 9M34 51C34 41 36 32 41 21"/><path stroke-width="6.5" d="M28.8 30C28.2 26 27.3 22 26 17.5"/><path stroke-width="5" d="M36.2 35.5C36.9 32.5 37.8 30 38.9 27"/><path stroke-width="2.2" d="M17 54.5H47"/></g><path fill="#fff" d="M29 52C28 40 21 31 10 27C19 33 23.5 42 24 52ZM36 52C37 43 43 36 54 33C45 38 41 45 41 52Z"/>'
svg=lambda d:f'<svg viewBox="0 0 24 24" aria-hidden="true">{d}</svg>'
i=s.index('<link rel="icon"'); k=s.index('>',s.index('</svg>',i) if '</svg>' in s[i:i+900] else s.index('%3C/svg%3E',i))
s=s[:i]+'<link rel="icon" href="data:image/svg+xml,'+urllib.parse.quote('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14"/>'+ICON+'</svg>',safe="/:=' ")+'">'+s[k+1:]
r('<title>Book reader</title>','<title>reed</title>')
cut('<header>','</header>','<header>\n <div class="icons">'
 '<button id="home" class="inbook" aria-label="Library">'+svg('<path d="M4 4h4v16H4zM8 4h4v16H8zM13.5 5l3.8-1 4 15.2-3.8 1z"/>')+'</button>'
 '<button id="tocBtn" class="inbook" aria-label="Contents" aria-expanded="false">'+svg('<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>')+'</button>'
 '<span id="brand"><svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14"/>'+ICON+'</svg>reed</span><span class="gap"></span>'
 '<button id="editText" class="inbook" aria-label="Edit text">'+svg('<path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19zM14 6.500l3.500 3.500"/>'.replace('.500','.5'))+'</button>'
 '<button id="notesBtn" class="inbook" aria-label="Notes" aria-expanded="false">'+svg('<path d="M5 3h14v12l-6 6H5zM13 21v-6h6M8.5 8h7M8.5 12h4"/>')+'</button>'
 '<button id="fullBtn" class="inbook" aria-label="Full screen">'+svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>')+'</button>'
 '<button id="setBtn" aria-label="Settings" aria-expanded="false">'+svg('<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="7"/><path d="M12 5V2M12 22v-3M5 12H2M22 12h-3M7 7 4.9 4.9M19.1 19.1 17 17M17 7l2.1-2.1M4.9 19.1 7 17"/>')+'</button></div>\n <h1 id="title" class="inbook"></h1>\n')
cut('<main id="library">','</main>','''<main id="library">
  <div id="adds"><button id="add" class="lead">Add book</button><button id="addText">Add text</button></div>
  <div id="boxRow" hidden><span id="boxSay"></span><button id="boxGo"></button></div>
  <div id="shelf"></div>
''')
cut('    <form id="goto">','</form>',''); r('</form>\n    <div id="toc">','    <div id="toc">')
r('<button id="noteOut" class="plain">Export</button>','<button id="noteOut" class="plain">Export</button><button id="noteText2" class="plain">Save as text</button>')
cut('  <div id="settings" hidden>','</main>','')
sw=lambda t,i:f'<label class="line"><span>{t}</span><input type="checkbox" role="switch" id="{i}"></label>'
seg=lambda t,n,o:f'<div class="line" role="radiogroup" aria-label="{t}"><span>{t}</span><span class="seg">'+''.join(f'<label><input type="radio" name="{n}" value="{v}"><span>{l}</span></label>' for v,l in o)+'</span></div>'
r('<div id="turn" role="status"','<section id="settings" aria-label="Settings" hidden>\n<h2>Look</h2><label class="line"><span>Text size</span><input id="size" type="range" min="15" max="30"></label>'
 +seg('Colours','theme',[('auto','Mac'),('light','Light'),('dark','Dark')])+seg('Marker','marker',[('orange','Orange'),('inverted','Inverted'),('faded','Faded')])+'<label class="line"><span>Fade</span><input id="fade" type="range" min="0" max="100"></label>'
 +'\n<h2>Read aloud</h2>'+sw('Tables and code','extras')+'<div class="line" role="group" aria-label="In brackets"><span>In brackets</span><span class="seg">'
 +''.join(f'<label><input type="checkbox" id="{i}"><span>{l}</span></label>' for i,l in [('citation','Citations'),('date','Dates'),('number','Numbers')])+'</span></div>'+sw('PDF footnotes','footnotes')
 +'\n<h2>PDF</h2>'+sw('Show original page','pageView')+'\n<h2>Notes folder</h2><div class="line"><span id="boxName" class="quiet"></span><button id="boxBtn">Choose</button></div>'
 +'\n<h2>Voice</h2>'+sw('Safe mode, if the voice crackles','cpu')+'\n</section>\n<div id="menu" popover role="menu"></div>\n<div id="turn" role="status"')
# program
r('j("pageRow").hidden=j("noteRow").hidden=e.kind!=="pdf",j("goto").hidden=e.kind!=="pdf",j("page").max=e.count,j("page").value=it.sec+1,','')
r('innerWidth<1100||!e.toc.length&&e.kind!=="pdf"','innerWidth<1100||!e.toc.length')
cut('j("goto").onsubmit=','j("text").onclick=','')
r('j("add").onclick=j("add2").onclick=','j("add").onclick=')
r('j("where").textContent=n,','showWhere(n),')
cut('let e=Ct.rate;j("stats").textContent=','}async function da(','')
r('let t=await ue("files","readonly",n=>n.get("book:"+a.id));if(!t)throw new Error("The saved copy of this book is gone. Add it again.")','let t=await bookFile(a);if(!t)throw new Error("The saved copy of this book is gone. Add it again.")')
r('document.title="Book reader",j("title").textContent="Book reader",','document.title="reed",j("title").textContent="",closeSettings(),flush(),')
cut('let nn={},all=await ue("books"','}async function sr(','await fillShelf()')
r('let i=await Yn(a);s.title=i.title||s.title,s.author=i.author,i.close()}','let i=await Yn(a);s.title=i.title||s.title,s.author=i.author,i.close()}let was=await ue("books","readonly",i=>i.get(s.id));was&&(s={...was,...s});')
r('await ue("books","readwrite",i=>i.put(s)),navigator','await ue("books","readwrite",i=>i.put(s)),toFolder("index"),navigator')
r('Te=()=>re.set("settings",ft)','Te=()=>{re.set("settings",ft),stampSettings()}')
r('number:!0,...re.get("settings",{})','number:!0,marker:"orange",fade:{orange:0,inverted:0,faded:60},cpu:re.get("cpu",!1),...re.get("settings",{})')
r('async function Oe(a,t=re.get("cpu",!1))','async function Oe(a,t=ft.cpu)')
r('re.set("cpu",a.target.checked),wt("Reload the page to apply this.")','ft.cpu=a.target.checked,Te(),engine()==="kokoro"&&useEngine()')
r('j("theme").onchange=a=>{ft.theme=a.target.value,cr(),Te()};','')
r('document.documentElement.style.setProperty("--size",ft.size+"px"),','document.documentElement.style.setProperty("--size",ft.size+"px"),document.documentElement.dataset.marker=ft.marker,')
r('j("theme").value=ft.theme;j("extras").checked=ft.extras;j("footnotes").checked=ft.footnotes;j("pageView").checked=ft.page;j("cpu").checked=re.get("cpu",!1);cr();','showSettings();')
r('new Highlight(tr(s.all))','nowMark(tr(s.all))')
r('last:it.sent>=(a?.list.length??0)-1,at:Date.now()})}','last:it.sent>=(a?.list.length??0)-1,at:Date.now()}),toFolder("index",15e3)}')
r('async function ui(){','async function ui(){begin();')
r('{ne(),wt(ht.kind==="text"?"End of the text."','{ne(),finish(),wt(ht.kind==="text"?"End of the text."')
r('try{await lr()}','try{await oldBooks(),ht||await lr(),startFolder()}')
r('</style>',R('reed.css')+'</style>')
r('\nwindow.readerDebug=async()=>','\n'+R('folder.js')+R('home.js')+'\nwindow.readerDebug=async()=>')
open(sys.argv[2],'w',encoding='utf8').write(s)

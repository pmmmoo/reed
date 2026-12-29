# Stop at each chapter or page end, with a button to go on. Input: output of patch5.py
import sys
s=open(sys.argv[1],encoding='utf8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r('if(gs.mode==="chapter"&&e.list.length&&(ne(),or(0),wt("Stopped at the end of the chapter.")),it.sec+1>=ht.count)','let to=await nextStop(it.sec,it.sent);if(a!==ie)return;if(to)return stopHere(to);if(it.sec+1>=ht.count)')
r('async function ui(){let a=++ie,t=ht;kt=!0,Gt();','async function ui(){let a=++ie,t=ht;kt=!0,showTurn(null),Gt();')
r('function la(){it.sent++,ui()}','async function la(){let a=ie,to=await nextStop(it.sec,it.sent+1);if(a!==ie)return;if(to)return stopHere(to);it.sent++,ui()}')
r('if(gs.until&&Date.now()>gs.until){it.sent++,ne(),or(0),ge(),fi(),wt("Sleep timer finished. Your place is saved.");return}','if(gs.until&&Date.now()>gs.until){let a=ie;nextStop(it.sec,it.sent+1).then(async to=>{if(a!==ie)return;to?await stopHere(to):(it.sent++,ne(),ge(),fi()),or(0),wt("Sleep timer finished. Your place is saved.")});return}')
r('ht&&(wt(""),ie++,','ht&&(wt(""),showTurn(null),ie++,')
r('function fa(){ie++,','function fa(){showTurn(null),ie++,')
r('<option value="chapter">Stop at chapter end</option>','')
r('</main>\n<footer id="player" hidden>','</main>\n<div id="turn" role="status" hidden><button id="turnGo" class="main">Next chapter</button><span id="turnName"></span></div>\n<footer id="player" hidden>')
r('</style>\n</head>','#turn{display:flex;align-items:center;justify-content:center;gap:14px;padding:12px 24px;border-top:1px solid var(--line);background:var(--bg)}#turn[hidden]{display:none}#turnGo{flex:none}#turnName{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}[data-full] #turn{margin-bottom:var(--strip,74px)}\n</style>\n</head>')
r('window.readerDebug=async()=>',open('/root/b/turn.js',encoding='utf8').read()+'\nwindow.readerDebug=async()=>')
open(sys.argv[2],'w',encoding='utf8').write(s)

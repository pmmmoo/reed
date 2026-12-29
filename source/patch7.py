# Continuous reading switch. Input: output of patch6.py
import sys
s=open(sys.argv[1],encoding='utf8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("  if (book !== ht || !page) return null;\n","  if (book !== ht || !page) return null;\n  // reading on by itself, unless the sleep timer is set to stop at the chapter end\n  if (flowOn() && (gs.mode !== 'chapter' || !page.list.length)) return null;\n")
r("  ne(); showTurn(to); await ge(); fi();\n","  ne(); showTurn(to); await ge(); fi();\n  if (gs.mode === 'chapter') or(0), wt(`Stopped at the end of the ${ht.kind === 'pdf' ? 'page' : 'chapter'}.`);\n")
r('if(j("player").hidden=!a,!a)return;','if(j("player").hidden=!a,!a)return;j("flow").checked=flowOn();')
r('<option value="60">Stop in 1 hour</option></select>','<option value="60">Stop in 1 hour</option><option value="chapter">Stop at chapter end</option></select>')
r('<select id="voice" aria-label="Voice"></select>','<label id="flowRow" title="On: goes on to the next chapter or page by itself. Off: stops and waits for you. Remembered separately for PDFs and EPUBs."><input id="flow" type="checkbox" role="switch">Continuous reading</label>\n    <select id="voice" aria-label="Voice"></select>')
r('</style>\n</head>','''#flowRow{display:flex;align-items:center;gap:8px;min-height:40px;cursor:pointer;white-space:nowrap}
#flow{appearance:none;flex:none;box-sizing:border-box;width:38px;height:22px;margin:0;border:2px solid currentColor;border-radius:11px;cursor:pointer;position:relative}#flow::before{content:"";position:absolute;top:3px;left:3px;width:12px;height:12px;border-radius:50%;background:currentColor;transition:left .15s}#flow:checked{background:var(--key);border-color:var(--key)}#flow:checked::before{left:19px;background:var(--keyink)}
</style>
</head>''')
r('window.readerDebug=async()=>',open('/root/b/flow.js',encoding='utf8').read()+'\nwindow.readerDebug=async()=>')
open(sys.argv[2],'w',encoding='utf8').write(s)

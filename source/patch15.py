# Persian books. Input: output of patch14.py
import sys
s=open(sys.argv[1],encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:60],s.count(a)); s=s.replace(a,b)
R=lambda f:open('/root/b/'+f,encoding='utf8').read()
r('</style>',R('persian.css')+'</style>')
r('v=[],w=null;for(let x of(await g.getTextContent()).items){','v=[],w=null,its=(await g.getTextContent()).items;if(isRtl(its.map(x=>x.str||"").join("")))return rtlLines(g,rl,e);for(let x of its){')
r('hs=/[.!?…:;]["\'”’)\\]]*$/','hs=/[.!?…:;؟؛]["\'”’»)\\]]*$/')
r('(page\\s*)?(\\d{1,4}|','(page\\s*)?([\\d۰-۹٠-٩]{1,4}|')
r('.match(/^[\\s\\S]*?[.!?…]["\'”’)\\]]*(?=\\s+["\'“‘(]?[A-Z0-9]|$)/)','.match(/^[\\s\\S]*?[.!?…؟]["\'”’»)\\]]*(?=\\s+["\'“‘(«]?[A-Z0-9\\u0620-\\u06ff]|$)/)')
r('t.section(a).then(e=>Object.assign(','t.section(a).then(e=>(setDir(e.root),Object.assign(')
r('Bo(e.root,t.kind==="pdf")),e=>','Bo(e.root,t.kind==="pdf"))),e=>')
r('function ar(){if(!ht)return;','function ar(){if(!ht||noVoice())return;')
r('async function pe(){','async function pe(){if(noVoice("quiet")&&!kt)return;')
r("j('saveBtn').onclick = openSave;","j('saveBtn').onclick = a => noVoice() || openSave(a);")
r('if(!t.footnotes){let A','if(!t.footnotes&&!b[0]?.rtl){let A')
r('!P||R!==P.big||','!P||A.own||N.own||R!==P.big||')
r('\nwindow.readerDebug=async()=>','\n'+R('persian.js')+'\nwindow.readerDebug=async()=>')
open(sys.argv[2],'w',encoding='utf8').write(s)

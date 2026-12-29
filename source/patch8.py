# The page follows the voice again once the sentence is back in view. Input: output of patch7.py
import sys
s=open(sys.argv[1],encoding='utf8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r('for(let a of["wheel","touchmove"])j("view").addEventListener(a,()=>{ae&&kt&&(ae=!1,Gt())},{passive:!0});','')
r('s&&CSS.highlights.set("now",new Highlight(tr(s.all)))),s&&ae){','s&&CSS.highlights.set("now",new Highlight(tr(s.all)))),s&&!ae&&kt&&inView(s)&&(ae=!0),s&&ae&&Date.now()-byHand>800){')
r('j("back2").onclick=()=>{ae=!0,ge()}','j("back2").onclick=()=>{ae=!0,byHand=0,ge()}')
r('window.readerDebug=async()=>',open('/root/b/follow.js',encoding='utf8').read()+'\nwindow.readerDebug=async()=>')
open(sys.argv[2],'w',encoding='utf8').write(s)

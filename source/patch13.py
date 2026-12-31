# Text alignment. Input: output of patch12.py
import sys
s=open(sys.argv[1],encoding='utf8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(a[:60],s.count(a)); s=s.replace(a,b)
R=lambda f:open('/root/b/'+f,encoding='utf8').read()
def icon(k):
    d=''
    for i,y in enumerate((3,6.3,9.7,13)):
        w=12 if i%2==0 or k=='justify' else 7
        x={'left':2,'justify':2,'center':8-w/2,'right':14-w}[k]
        d+=f'M{x:g} {y:g}h{w}'
    return f'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="{d}"/></svg>'
opts=''.join(f'<label><input type="radio" name="align" value="{k}" aria-label="{n}"><span>{icon(k)}</span></label>' for k,n in (('left','Left'),('center','Centre'),('right','Right'),('justify','Justified')))
r('<input id="size" type="range" min="15" max="30"></label>','<input id="size" type="range" min="15" max="30"></label><div class="line" role="radiogroup" aria-label="Alignment"><span>Alignment</span><span class="seg pics">'+opts+'</span></div>')
r('</style>',R('align.css')+'</style>')
# the book's own alignment, kept while its text is rebuilt
r('let A=xe("div"),R=[],y=(D,Y)=>{','let al=await alignOf(N,async D=>{let Y=hi(C,Me(D.split("#")[0]));return sheetsKept.has(Y)||sheetsKept.set(Y,alignRules(await i(Y).catch(()=>"")||"")),sheetsKept.get(Y)}),A=xe("div"),R=[],y=(D,Y)=>{')
r('async function w(T){let C=d[T],','let sheetsKept=new Map;async function w(T){let C=d[T],')
r('O&&(Z.dataset.id=O);','O&&(Z.dataset.id=O);if(Z.localName!=="span"&&al(z)!==al(z.parentNode)||U==="center"||al(z)!=="n"&&/^(?:H[1-6]|PRE|TABLE|UL|OL|DL|ADDRESS|T[DH])$/.test(Z.nodeName))Z.dataset.al=al(z);')
r('marker:"orange",fade:','marker:"orange",align:"left",fade:')
r('document.documentElement.dataset.marker=ft.marker,','document.documentElement.dataset.marker=ft.marker,document.documentElement.dataset.align=["center","right","justify"].includes(ft.align)?ft.align:"left",')
r("['marker', ft.marker]]","['marker', ft.marker], ['align', document.documentElement.dataset.align]]")
r('\nwindow.readerDebug=async()=>','\n'+R('align.js')+'\nwindow.readerDebug=async()=>')
open(sys.argv[2],'w',encoding='utf8').write(s)

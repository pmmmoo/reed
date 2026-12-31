# Warm theme, fonts, stronger letters on light pages. Input: output of patch13.py
import sys
s=open(sys.argv[1],encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:60],s.count(a)); s=s.replace(a,b)
r('Charter,"Iowan Old Style",Georgia,serif','var(--font)',3)
r('</style>',open('/root/b/look.css',encoding='utf8').read()+'</style>')
r('<label><input type="radio" name="theme" value="dark">','<label><input type="radio" name="theme" value="warm"><span>Warm</span></label><label><input type="radio" name="theme" value="dark">')
r('<div class="line" role="radiogroup" aria-label="Alignment">','<label class="line"><span>Font</span><select id="font">'+''.join(f'<option value="{k}">{n}</option>' for k,n in (('charter','Charter'),('georgia','Georgia'),('palatino','Palatino'),('times','Times New Roman'),('helvetica','Helvetica')))+'</select></label><div class="line" role="radiogroup" aria-label="Alignment">')
r('align:"left",fade:','align:"left",font:"charter",fade:')
r('document.documentElement.dataset.marker=ft.marker,','document.documentElement.dataset.marker=ft.marker,document.documentElement.dataset.font=ft.font,')
r("  cr(); showFade(); j('voice').value","  cr(); showFade(); j('font').value = ft.font; j('voice').value")
r('\nwindow.readerDebug=async()=>',"\nj('font').onchange = a => { ft.font = a.target.value; cr(); Te(); ht && (drawNotes(), ge()); };\nwindow.readerDebug=async()=>")
open(sys.argv[2],'w',encoding='utf8').write(s)

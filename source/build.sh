set -e; cd ~/b; E="npx --yes esbuild@0.25.0 --bundle --minify --charset=utf8 --log-level=error --loader:.txt=text"
$E ipa.js --format=iife --global-name=BR --outfile=ipa.min.js; $E lex.js --format=iife --global-name=BRlex --outfile=lex.min.js; $E pw.js --format=iife --outfile=pw.min.js; $E mp3w.js --format=iife --outfile=mp3w.min.js
python3 patch5.py ~/b/base.html ~/b/app5.html; python3 patch6.py ~/b/app5.html ~/b/app6.html; python3 patch7.py ~/b/app6.html ~/b/app7.html; python3 patch8.py ~/b/app7.html ~/b/app8.html; python3 patch9.py ~/b/app8.html ~/b/app9.html; python3 patch10.py ~/b/app9.html ~/b/app10.html; python3 patch11.py ~/b/app10.html ~/b/app11.html; python3 patch12.py ~/b/app11.html ~/b/app12.html; python3 patch13.py ~/b/app12.html ~/b/app13.html; python3 patch14.py ~/b/app13.html ~/b/app14.html; python3 patch15.py ~/b/app14.html ~/b/app.html
python3 - <<'P'
s=open('/root/b/app.html',encoding='utf8').read();i=s.rindex('<script>');open('/root/b/app.js','w').write(s[i+8:s.rindex('</script>')])
P
node --check app.js; ls -l app.html

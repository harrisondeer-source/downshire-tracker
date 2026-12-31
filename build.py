"""Joins src/ into one page. Run: python3 build.py"""
from pathlib import Path
r=Path(__file__).resolve().parent;s=lambda f:(r/'src'/f).read_text()
js=s('course.js')+'const REST='+s('rest.json')+';\n'+''.join(s(f) for f in('heights.js','model.js','gps.js','app.js','config.js','live.js','clubs.js','bag.js','story.js','holemap.js','report.js','share.js','engine.js'))
(r/'index.html').write_text(s('head.html')+'</main><script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script><script>\n'+js+'\n</script></body></html>\n')
(r/'.check.js').write_text(js)

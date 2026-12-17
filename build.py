from pathlib import Path
import base64,json
root=Path(__file__).resolve().parent
src=root/'src'
data=(src/'movies.json').read_text()
images=[]
for movie in json.loads(data):
    image=(src/'covers'/(movie[0]+'.webp')).read_bytes()
    typ='jpeg' if image.startswith(b'\xff\xd8') else 'webp'
    images.append('data:image/'+typ+';base64,'+base64.b64encode(image).decode())
html=(src/'shell.html').read_text()
for key,name in [('FONTS','fonts.css'),('SOUND','audio.js'),('WORLD','world.js'),('INPUT','input.js')]:
    html=html.replace('__'+key+'__',(src/name).read_text())
(root/'app').mkdir(exist_ok=True)
(root/'app'/'index.html').write_text(html.replace('__MOVIES__',data).replace('__COVERS__',json.dumps(images)))

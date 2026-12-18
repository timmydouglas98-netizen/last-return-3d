"""Pack named low-poly OBJ parts into indexed millimetre coordinates for WebGL 1."""
from pathlib import Path
import json

def pack():
    data = {}
    for file in sorted((Path(__file__).parent/'scenes/models').glob('*.obj')):
        vertices = []
        part = None
        for raw in file.read_text().splitlines():
            line = raw.split('#')[0].split()
            if not line:
                continue
            key, *args = line
            if key == 'v':
                v = [round(float(n)*1000) for n in args[:3]]
                if len(v)!=3 or max(map(abs,v))>32767:
                    raise ValueError(raw)
                vertices.append(v)
            elif key == 'o':
                if args[0] in data:
                    raise ValueError(raw)
                part = data[args[0]] = [[],[]]
                indices = {}
            elif key == 'f':
                face = []
                for a in args:
                    idx = int(a.split('/')[0])-1
                    if not 0 <= idx < len(vertices):
                        raise ValueError(raw)
                    if idx not in indices:
                        indices[idx] = len(indices)
                        part[0].extend(vertices[idx])
                    face.append(indices[idx])
                for j in range(1,len(face)-1):
                    part[1].extend([face[0],face[j],face[j+1]])
    required = set('parka hood head toque scarf sleeve cuff mitt denim shin boot coach glass canopy bumper'.split())
    if required - data.keys():
        raise ValueError('Missing parts: ' + str(required - data.keys()))
    for name,(points,indices) in data.items():
        if not points or len(points)>300 or not 3<=len(indices)<=900:
            raise ValueError(name)
    return json.dumps(data,separators=(',',':'))

if __name__=='__main__':
    print(pack())

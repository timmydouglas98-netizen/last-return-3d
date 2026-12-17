#!/usr/bin/env python3
"""Builds src/shared/fonts/lr-dot.woff2: DotGothic16 (SIL OFL 1.1) cut down to Latin plus the symbols the app uses
(arrows, music notes, boxes), with filled left and right triangles (U+25B6, U+25C0) drawn from its up triangle, because
DotGothic16 has no filled ◀ ▶ and the remote hints need them.

  mkdir fontdl && cd fontdl && npm pack @fontsource/dotgothic16 && mkdir fontsource-dotgothic16-5.3.2 &&
  tar xzf fontsource-dotgothic16-*.tgz -C fontsource-dotgothic16-5.3.2 && pip install fonttools brotli &&
  python3 ../src/tools/make-dot-font.py && cp lr-dot.woff2 ../src/shared/fonts/
"""
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.merge import Merger
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
import glob, math, os, tempfile
files=glob.glob('fontsource-dotgothic16-5.3.2/package/files/dotgothic16-*-400-normal.woff2')
want=set(range(0x20,0x7f))|set(range(0xa0,0x100))|{0x2013,0x2014,0x2018,0x2019,0x201c,0x201d,0x2022,0x2026,0x2122,0x20ac,0x2190,0x2191,0x2192,0x2193,0x25b2,0x25bc,0x25b7,0x25c1,0x25a0,0x25a1,0x25cf,0x25cb,0x2605,0x2606,0x266a,0x266b,0x2665,0x2588,0x00d7,0x275a,0x2713,0x2717,0x2212,0x232b,0x21e7,0x258c,0x21a9,0x2602,0x0394,0x2699}
need={}
for f in sorted(files):
    cm=TTFont(f).getBestCmap()
    for c in want:
        if c in cm and c not in need: need[c]=f
with tempfile.TemporaryDirectory() as tmpdir:
    ttfs=[]
    for i,f in enumerate(sorted(set(need.values()))):
        t=TTFont(f); t.flavor=None
        opts=subset.Options(); opts.notdef_outline=True; opts.name_IDs=['*']; opts.layout_features=['*']
        s=subset.Subsetter(opts); s.populate(unicodes=[c for c,ff in need.items() if ff==f]); s.subset(t)
        p=os.path.join(tmpdir,f'dg{i}.ttf'); t.save(p); ttfs.append(p)
    merged_path=os.path.join(tmpdir,'merged.ttf')
    m=Merger().merge(ttfs)
    m.save(merged_path); m=TTFont(merged_path)
    cm=m.getBestCmap(); up=cm[0x25b2]; gs=m.getGlyphSet(); glyf=m['glyf']; hmtx=m['hmtx']
    adv,lsb=hmtx[up]; g=glyf[up]; g.recalcBounds(glyf)
    cx=(g.xMin+g.xMax)/2; cy=(g.yMin+g.yMax)/2
    new={}
    for name,ang in (('triright',-90),('trileft',90)):
        pen=TTGlyphPen(gs); a=math.radians(ang); c,s_=math.cos(a),math.sin(a)
        gs[up].draw(TransformPen(pen,(c,s_,-s_,c,cx-c*cx+s_*cy,cy-s_*cx-c*cy))); new[name]=pen.glyph()
    order=m.getGlyphOrder()+list(new)
    m.setGlyphOrder(order)
    for n,gl in new.items():
        glyf.glyphs[n]=gl; gl.recalcBounds(glyf); hmtx[n]=(adv,gl.xMin)
        if 'vmtx' in m: m['vmtx'][n]=m['vmtx'][up]
    glyf.glyphOrder=order
    for t in m['cmap'].tables:
        if t.isUnicode():
            for code,n in ((0x25b6,'triright'),(0x25ba,'triright'),(0x25c0,'trileft'),(0x25c4,'trileft')): t.cmap[code]=n
    m.flavor='woff2'; m.save('lr-dot.woff2')
t=TTFont('lr-dot.woff2'); print(len(t.getBestCmap()), os.path.getsize('lr-dot.woff2'))

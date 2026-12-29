"""관절 그림(art-src/rig)이 아틀라스 조각의 어디에 얹히는지 배율과 위치를 찾아 art-src/rig/meta.json의 fit에 적는다.
아틀라스를 다시 뽑아 조각 크기가 바뀌면 돌린다: python3 tools/rigfit.py [--write] (numpy, pillow, opencv). 끝의 숫자는 어긋난 픽셀의 백분율"""
import base64, io, json, re, sys
import cv2, numpy as np
from PIL import Image
P = 'art-src/rig/'; s = open('src/art/atlas.ts').read()
rects = json.loads(re.search(r'= (\{.*?\});', s).group(1)); sheet = Image.open(io.BytesIO(base64.b64decode(re.search(r"base64,([^']+)", s).group(1)))).convert('RGBA')
book = json.load(open(P + 'meta.json')); M = book['meta']; old = book['fit']
def comp(k):
    m=M[k];at=Image.open(P+k+'.webp').convert('RGBA');sc=m['scale'];mg=40;c=Image.new('RGBA',(int(m['w']*sc+2*mg),int(m['h']*sc+2*mg)))
    for p in m['parts']:
        if p.get('hide') or p.get('group') and 'open' not in p['name'] and k not in('bear','weasel','sulky'):continue
        t=Image.new('RGBA',c.size);t.paste(at.crop((p['u'],p['v'],p['u']+p['w'],p['v']+p['h'])),(round(p['x']*sc)+mg,round(p['y']*sc)+mg));c.alpha_composite(t)
    return c,sc,mg
def flat(i):b=Image.new('RGBA',i.size,(150,190,150,255));b.alpha_composite(i);return np.asarray(b.convert('RGB'))
out={}
for n, (k, *was) in old.items():
    x,y,w,h=rects[n];pc=sheet.crop((x,y,x+w,y+h));c,sc,mg=comp(k)
    if n[0]=='c':
        a=pc.getchannel('A').point(lambda v:255*(v>60)).getbbox();b=c.getchannel('A').point(lambda v:255*(v>60)).getbbox();q=((a[2]-a[0])/(b[2]-b[0])+(a[3]-a[1])/(b[3]-b[1]))/2;r1=(a[2]-a[0])/(b[2]-b[0]);r2=(a[3]-a[1])/(b[3]-b[1]);tx=(a[0]+a[2])/2-q*(b[0]+b[2])/2;ty=(a[1]+a[3])/2-q*(b[1]+b[3])/2;info=(round(r1/r2,3),)
    else:
        S=cv2.SIFT_create(4000);A=flat(c);B=flat(pc);ka,da=S.detectAndCompute(A,None);kb,db=S.detectAndCompute(B,None);g=[a for a,b in cv2.BFMatcher().knnMatch(db,da,k=2) if a.distance<.75*b.distance]
        X,inl=cv2.estimateAffinePartial2D(np.float32([ka[m.trainIdx].pt for m in g]),np.float32([kb[m.queryIdx].pt for m in g]),ransacReprojThreshold=2);q=float(np.hypot(X[0,0],X[1,0]));tx,ty=map(float,X[:,2]);info=(int(inl.sum()),len(g),round(float(X[1,0]),4))
    # 조각px = q*(rig*sc+mg)+t
    s_=q*sc;ox=q*mg+tx;oy=q*mg+ty;out[n]=[k,round(s_,5),round(ox,2),round(oy,2)]
    W=cv2.warpAffine(flat(c),np.float32([[q,0,tx],[0,q,ty]]),(w,h),flags=cv2.INTER_AREA,borderValue=(150,190,150));d=cv2.absdiff(cv2.blur(W,(3,3)),cv2.blur(flat(pc),(3,3))).max(2);print(n,out[n],'전',was,info,round(float((d>70).mean()*100),2))
if '--write' in sys.argv: book['fit'] = out; json.dump(book, open(P + 'meta.json', 'w'), ensure_ascii=False, separators=(',', ':'))

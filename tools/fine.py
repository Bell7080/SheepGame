#!/usr/bin/env python3
"""시작 화면의 큰 원화(art-src/rig/<이름>@2.webp)를 만든다. 관절 그림을 다시 자르면 이것도 다시 돌린다.
   python3 tools/fine.py <모델 폴더> l_boy l_tiger
모델: github.com/xinntao/Real-ESRGAN 배포 파일 realesrgan-ncnn-vulkan의 realesrgan-x4plus-anime(.param, .bin).
pip install ncnn numpy scipy pillow. 원화 크기로 줄였다가 네 배로 선을 다시 세우고 두 배로 맞춘다. 배치는 그대로라 meta.json을 같이 쓴다."""
import os
import sys
import ncnn
import numpy as np
from PIL import Image
from scipy import ndimage as nd

RIG = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'art-src', 'rig')
MODEL = os.path.join(sys.argv[1], 'realesrgan-x4plus-anime')
net = ncnn.Net(); net.opt.use_vulkan_compute = False; net.load_param(MODEL + '.param'); net.load_model(MODEL + '.bin')


def tile(a):
    ex=net.create_extractor();q=np.ascontiguousarray(a.transpose(2,0,1),np.float32);m=ncnn.Mat(q).clone();ex.input('data',m);return np.array(ex.extract('output')[1]).transpose(1,2,0)


def up4(a,T=160,P=10):  # a: float32 HWC 0..1
    H,W,_=a.shape;b=np.pad(a,((P,P),(P,P),(0,0)),'edge');o=np.zeros((H*4,W*4,3),np.float32)
    for y in range(0,H,T):
        for x in range(0,W,T):
            h=min(T,H-y);w=min(T,W-x);t=b[y:y+h+2*P,x:x+w+2*P]
            if np.ptp(t)<1/255: o[y*4:(y+h)*4,x*4:(x+w)*4]=t[0,0];continue
            r=tile(t);o[y*4:(y+h)*4,x*4:(x+w)*4]=r[P*4:(P+h)*4,P*4:(P+w)*4]
    return np.clip(o,0,1)


def size(q, s):
    return np.stack([np.asarray(Image.fromarray(q[..., k]).resize(s, Image.LANCZOS)) for k in range(3)], -1).clip(0, 1)


for name in sys.argv[2:]:
    a = np.asarray(Image.open(f'{RIG}/{name}.webp').convert('RGBA'), np.float32) / 255; A = a[..., 3]
    small = (round(a.shape[1] / 1.5), round(a.shape[0] / 1.5)); big = (small[0] * 2, small[1] * 2)
    # 투명한 곳은 가까운 색으로 채워 테두리에 엉뚱한 색이 번지지 않게
    i = nd.distance_transform_edt(A < 0.9, return_distances=False, return_indices=True)
    c = size(up4(size(a[..., :3][i[0], i[1]], small)), big)
    m = size(up4(size(np.repeat(A[..., None], 3, 2), small)), big).mean(-1); m = ((m - 0.5) * 1.15 + 0.5).clip(0, 1)
    r = np.concatenate([c, m[..., None]], -1); r[m == 0] = 0
    Image.fromarray((r * 255 + 0.5).astype('uint8'), 'RGBA').save(f'{RIG}/{name}@2.webp', quality=92, method=6, alpha_quality=100)
    print(name, big)

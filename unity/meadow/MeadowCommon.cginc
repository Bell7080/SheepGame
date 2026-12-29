// 웹 시안 src/view/meadow.ts의 셰이더와 같은 계산. 좌표는 1280x720, y는 아래로 큰다.
#ifndef MEADOW_COMMON
#define MEADOW_COMMON
#include "UnityCG.cginc"

float _MeadowTime, _Gust, _CloudSpeed;   // MeadowBoard.cs가 전역으로 넣는다
float4 _CloudColor, _FoldColor;

struct appdata { float4 vertex : POSITION; float2 uv : TEXCOORD0; float4 color : COLOR; };
struct v2f { float4 pos : SV_POSITION; float2 uv : TEXCOORD0; float2 p : TEXCOORD1; float4 color : COLOR; };

float Hash(float2 v) { v = frac(v * float2(123.34, 456.21)); v += dot(v, v + 45.32); return frac(v.x * v.y); }
float Noise(float2 v)
{
    float2 i = floor(v), f = frac(v); f = f * f * (3 - 2 * f);
    return lerp(lerp(Hash(i), Hash(i + float2(1, 0)), f.x), lerp(Hash(i + float2(0, 1)), Hash(i + 1), f.x), f.y);
}
float Fbm(float2 v) { return Noise(v) * .6 + Noise(v * 2.1 + 7.3) * .28 + Noise(v * 4.3 + 3.1) * .12; }

// 왼쪽에서 오른쪽으로 지나가는 바람. 잔잔한 흔들림에 이따금 돌풍이 얹힌다
float Wind(float x, float phase)
{
    float t = _MeadowTime;
    return sin(t * 1.5 + x * .012 + phase) * .45 + sin(t * 2.9 + x * .031 + phase * 2) * .2
         + _Gust * pow(max(0, sin(t * .45 - x * .0035)), 4);
}
// 떠가는 구름 그림자. 0이면 볕, 1이면 그늘
float CloudShade(float2 p) { return smoothstep(.50, .62, Fbm((p + float2(-_MeadowTime * _CloudSpeed, _MeadowTime * _CloudSpeed * .35)) / 330)); }

// 이 그림이 판에서 차지하는 자리(왼쪽 위 x, y, 폭, 높이)
float4 _Box;
v2f vert(appdata v)
{
    v2f o; o.pos = UnityObjectToClipPos(v.vertex); o.uv = v.uv; o.color = v.color;
    o.p = _Box.xy + float2(v.uv.x, 1 - v.uv.y) * _Box.zw; return o;
}
#endif

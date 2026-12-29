// 모닥불 빛. 땅에 고인 빛(_Pool)과 불 둘레의 번짐(_Halo)을 아래 그림에 더한다. 웹 시안 src/view/campfire.ts와 같은 계산.
// 부드러운 빛에 네 겹의 옅은 단을 섞고 가장자리를 일렁이게 해서, 낙서 그림 위에서 매끈한 빛만 떠 보이지 않게 했다.
Shader "SheepGame/CampfireGlow"
{
    Properties
    {
        [PerRendererData] _MainTex ("Sprite", 2D) = "white" {}
        _Box ("Box", Vector) = (190, 110, 900, 610)
        _Pool ("Pool x y rx ry", Vector) = (640, 552, 380, 158)
        _Halo ("Halo x y r", Vector) = (640, 470, 250, 0)
        _PoolColor ("Pool Color", Vector) = (.34, .21, .09, 0)
        _HaloColor ("Halo Color", Vector) = (.26, .12, .05, 0)
        _Grain ("Grain", Float) = .012
        _T ("Time", Float) = 20
        _Flick ("Flicker", Float) = 1
    }
    SubShader
    {
        Tags { "Queue"="Transparent" "RenderType"="Transparent" "IgnoreProjector"="True" }
        Cull Off ZWrite Off ZTest [unity_GUIZTestMode] Blend One One
        Pass
        {
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"
            float4 _Box, _Pool, _Halo, _PoolColor, _HaloColor; float _Grain, _T, _Flick;
            struct appdata { float4 vertex : POSITION; float2 uv : TEXCOORD0; float4 color : COLOR; };
            struct v2f { float4 pos : SV_POSITION; float2 p : TEXCOORD0; float4 color : COLOR; };
            v2f vert(appdata v) { v2f o; o.pos = UnityObjectToClipPos(v.vertex); o.p = _Box.xy + float2(v.uv.x, 1 - v.uv.y) * _Box.zw; o.color = v.color; return o; }

            float Hash(float2 v) { v = frac(v * float2(123.34, 456.21)); v += dot(v, v + 45.32); return frac(v.x * v.y); }
            float Noise(float2 v)
            {
                float2 i = floor(v), f = frac(v); f = f * f * (3 - 2 * f);
                return lerp(lerp(Hash(i), Hash(i + float2(1, 0)), f.x), lerp(Hash(i + float2(0, 1)), Hash(i + 1), f.x), f.y);
            }
            fixed4 frag(v2f i) : SV_Target
            {
                float2 v = (i.p - _Pool.xy) / _Pool.zw; float d = length(v) / _Flick; float2 dir = v / max(length(v), .001);
                d += (Noise(dir * 2.2 + float2(0, _T * .35)) - .5) * .16 * smoothstep(.1, .8, d);
                float a = max(0, 1 - d), soft = a * a * (3 - 2 * a), k = soft * 4, band = (floor(k) + smoothstep(.35, .65, frac(k))) / 4;
                float h = max(0, 1 - length(i.p - _Halo.xy) / (_Halo.z * _Flick)); h = h * h * (3 - 2 * h);
                float3 c = (_PoolColor.rgb * lerp(soft, band, .45) + _HaloColor.rgb * h * h) * _Flick;
                c += (Hash(i.p + frac(_T)) - .5) * _Grain * min(1, (a + h) * 3);
                return fixed4(max(c, 0) * i.color.rgb * i.color.a, 0);
            }
            ENDCG
        }
    }
}

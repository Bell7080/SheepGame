// 화면 톤 한 장: 비네트, 크림색 하이라이트, 살짝 들린 보랏빛 그림자, 종이 결.
// 최종 색 = 1 - (1 - 화면 * 곱하기) * (1 - 더하기). 곱하기 한 장과 더하기(스크린) 한 장으로 그리고, ScreenTone.cs가 두 장을 만든다.
Shader "SheepGame/ScreenTone"
{
    Properties
    {
        [PerRendererData] _MainTex ("unused", 2D) = "white" {}
        _CenterColor ("Center", Vector) = (1, 1, 1, 1)
        _EdgeColor ("Edge", Vector) = (.63, .57, .74, 1)
        _Shape ("Center x, y, inner, outer", Vector) = (.5, .47, .30, .98)
        _Grain ("Paper grain", Float) = .035
        [Enum(UnityEngine.Rendering.BlendMode)] _Src ("Src", Float) = 2
        [Enum(UnityEngine.Rendering.BlendMode)] _Dst ("Dst", Float) = 0
    }
    SubShader
    {
        Tags { "Queue"="Transparent" "RenderType"="Transparent" "IgnoreProjector"="True" }
        Cull Off ZWrite Off ZTest [unity_GUIZTestMode] Blend [_Src] [_Dst]
        Pass
        {
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"
            float4 _CenterColor, _EdgeColor, _Shape; float _Grain;
            struct v2f { float4 pos : SV_POSITION; float2 uv : TEXCOORD0; };
            v2f vert(appdata_base v) { v2f o; o.pos = UnityObjectToClipPos(v.vertex); o.uv = v.texcoord.xy; return o; }
            fixed4 frag(v2f i) : SV_Target
            {
                float2 uv = float2(i.uv.x, 1 - i.uv.y);
                float t = saturate((length((uv - _Shape.xy) * float2(1.5, 1.25)) - _Shape.z) / (_Shape.w - _Shape.z)); t = t * t * (3 - 2 * t);
                float2 g = floor(uv * float2(1280, 720)); float n = frac(sin(dot(g, float2(12.9898, 78.233))) * 43758.5453) - .5;
                return fixed4(lerp(_CenterColor.rgb, _EdgeColor.rgb, t) * (1 + n * _Grain), 1);
            }
            ENDCG
        }
    }
}

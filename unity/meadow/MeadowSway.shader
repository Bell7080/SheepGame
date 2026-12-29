// 바람에 흔들리는 그림. _Kind 1 풀과 꽃(발은 붙고 끝이 휜다), 2 덤불 프레임(화면 가장자리는 붙고 안쪽이 일렁인다), 3 그대로, 4 보자기(가장자리와 매듭이 나부끼고 주름이 밀린다)
Shader "SheepGame/MeadowSway"
{
    Properties
    {
        [PerRendererData] _MainTex ("Sprite", 2D) = "white" {}
        _Kind ("Kind", Float) = 1
        _Amp ("Sway (px)", Float) = 8
        _Phase ("Phase", Float) = 0
        _Flip ("Flip X", Float) = 0
    }
    SubShader
    {
        Tags { "Queue"="Transparent" "RenderType"="Transparent" "IgnoreProjector"="True" }
        Cull Off ZWrite Off ZTest [unity_GUIZTestMode] Blend SrcAlpha OneMinusSrcAlpha
        Pass
        {
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "MeadowCommon.cginc"
            sampler2D _MainTex; float _Kind, _Amp, _Phase, _Flip;
            fixed4 frag(v2f i) : SV_Target
            {
                float2 p = i.p, d = 0;
                if (_Kind < 1.5) { float up = i.uv.y; d.x = _Amp * Wind(p.x, _Phase) * up * up * 1.6; }
                else if (_Kind < 2.5)
                {
                    float2 b = min(p, float2(1280, 720) - p); float w = smoothstep(0, 80, min(b.x, b.y));
                    d = _Amp * w * float2(Wind(p.x, p.y * .02) + .3 * sin(p.y * .11 + p.x * .06 + _MeadowTime * 2.3), .45 * sin(p.x * .07 + p.y * .03 + _MeadowTime * 1.8));
                }
                else if (_Kind > 3.5)
                {
                    float2 e = abs(i.uv - .5); float w = smoothstep(.34, .5, max(e.x, e.y));
                    d = _Amp * w * float2(Wind(p.x, p.y * .015), .6 * Wind(p.y, p.x * .012 + 1.7));
                }
                float2 uv = i.uv - float2(d.x, -d.y) / _Box.zw; if (_Flip > .5) uv.x = 1 - uv.x;
                fixed4 c = tex2D(_MainTex, uv);
                if (_Kind > 3.5)
                {
                    float2 f = float2(p.x + p.y * .55, (p.y - p.x * .35) * .42) / 190; f.x += .12 * sin(_MeadowTime * .35) - _MeadowTime * .012;
                    c.rgb *= lerp(float3(1, 1, 1), _FoldColor.rgb, smoothstep(.54, .585, Fbm(f + 4))); c.rgb *= 1 + .018 * sin(p.x * 2.1) * sin(p.y * 2.1);
                }
                c.rgb *= lerp(float3(1, 1, 1), _CloudColor.rgb, CloudShade(p) * .8);
                return c * i.color;
            }
            ENDCG
        }
    }
}

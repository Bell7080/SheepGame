// 잔디 바닥: 타일 + 단색 얼룩 + 구름 그림자
Shader "SheepGame/MeadowGround"
{
    Properties
    {
        [PerRendererData] _MainTex ("Ground tile", 2D) = "white" {}
        _Tile ("Tile size (1280x720 px)", Vector) = (400, 225, 0, 0)
        _Light ("Light patch", Vector) = (1.10, 1.09, .97, 1)
        _Dark ("Dark patch", Vector) = (.90, .95, .96, 1)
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
            sampler2D _MainTex; float4 _Tile, _Light, _Dark;
            fixed4 frag(v2f i) : SV_Target
            {
                float2 uv = i.p / _Tile.xy; uv.y = 1 - uv.y;
                float3 c = tex2D(_MainTex, uv).rgb; float n = Fbm(i.p / 210 + 11);
                c *= lerp(_Dark.rgb, float3(1, 1, 1), smoothstep(.36, .40, n)); c *= lerp(float3(1, 1, 1), _Light.rgb, smoothstep(.56, .60, n));
                c *= lerp(float3(1, 1, 1), _CloudColor.rgb, CloudShade(i.p));
                return fixed4(c, 1) * i.color;
            }
            ENDCG
        }
    }
}

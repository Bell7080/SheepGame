using UnityEngine;
using UnityEngine.UI;

/// <summary>
/// 불꽃 파츠 한 장. 뿌리에서 끝까지 관절 네 개를 이어 붙이고 그 각도대로 그림을 휜다.
/// 위 관절일수록 늦게, 크게 따라와서 채찍처럼 은은하게 흔들린다. 뿌리는 RectTransform의 자리에 붙어 있다.
/// </summary>
[RequireComponent(typeof(CanvasRenderer))]
public class JointedFlame : MaskableGraphic
{
    const int Joints = 4, Rows = 32, Cols = 4;
    [SerializeField] Texture2D art;
    [Tooltip("그림 폭(px)")] public float width = 100;
    [Tooltip("관절 하나가 꺾이는 최대 각도(라디안)")] public float bend = .2f;
    public float speed = 1, phase = 0;
    [Tooltip("위아래로 늘었다 줄었다 하는 비율")] public float stretch = .04f;
    public float time;

    public override Texture mainTexture => art ? art : s_WhiteTexture;
    public Texture2D Art { set { art = value; SetAllDirty(); } }

    /// <summary>시간을 옮기고 메시를 다시 만든다</summary>
    public void Pose(float t) { time = t; SetVerticesDirty(); }

    float Joint(int k)
    {
        float a = time * 2.1f * speed + phase - k * .75f;
        return bend * (k + 1) / Joints * (Mathf.Sin(a) * .65f + Mathf.Sin(a * 1.9f + 1.1f) * .35f);
    }

    protected override void OnPopulateMesh(VertexHelper vh)
    {
        vh.Clear(); if (!art) return;
        float s = 1 + stretch * Mathf.Sin(time * 3.1f * speed + phase * 2), w = width / Mathf.Sqrt(s), h = width * art.height / art.width * s;
        int rows = bend > 0 ? Rows : 1; var p = Vector2.zero; Color32 c = color;
        for (int i = 0; i <= rows; i++)
        {
            float q = (float)i / rows, a = 0;
            if (bend > 0) for (int k = 0; k < Joints; k++) { float z = Mathf.Clamp01(q * Joints - k); a += Joint(k) * z * z * (3 - 2 * z); }
            if (i > 0) p += new Vector2(Mathf.Sin(a), Mathf.Cos(a)) * h / rows;
            var side = new Vector2(Mathf.Cos(a), -Mathf.Sin(a)) * w;
            for (int n = 0; n <= Cols; n++)
            {
                float m = (float)n / Cols; vh.AddVert(p + side * (m - .5f), c, new Vector2(m, q)); if (i == 0 || n == 0) continue;
                int v = i * (Cols + 1) + n, d = v - Cols - 1; vh.AddTriangle(d - 1, v - 1, v); vh.AddTriangle(d - 1, v, d);
            }
        }
    }
}

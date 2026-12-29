using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.UI;

/// <summary>화면 전체 톤. 전투 UI를 다 그린 뒤 맨 위에 오는 Canvas(Sort Order를 높게)의 꽉 찬 RectTransform에 붙인다.</summary>
[RequireComponent(typeof(RectTransform))]
public class ScreenTone : MonoBehaviour
{
    [SerializeField] TextAsset layoutJson;
    [SerializeField] Shader toneShader;
    Material mul, add;

    void Awake()
    {
        var t = MeadowLayout.Read(layoutJson).tone;
        mul = Layer("Tone multiply", t, t.mulCenter, t.mulEdge, t.grain, BlendMode.DstColor, BlendMode.Zero);
        add = Layer("Tone screen", t, t.addCenter, t.addEdge, 0, BlendMode.OneMinusDstColor, BlendMode.One);
    }

    Material Layer(string name, MeadowLayout.Tone t, float[] center, float[] edge, float grain, BlendMode src, BlendMode dst)
    {
        var image = new GameObject(name, typeof(RectTransform)).AddComponent<RawImage>(); var r = image.rectTransform; r.SetParent(transform, false);
        r.anchorMin = Vector2.zero; r.anchorMax = Vector2.one; r.offsetMin = r.offsetMax = Vector2.zero;
        var m = new Material(toneShader); m.SetVector("_CenterColor", MeadowLayout.V(center)); m.SetVector("_EdgeColor", MeadowLayout.V(edge)); m.SetVector("_Shape", new Vector4(t.center[0], t.center[1], t.inner, t.outer));
        m.SetFloat("_Grain", grain); m.SetFloat("_Src", (float)src); m.SetFloat("_Dst", (float)dst); image.material = m; image.raycastTarget = false; return m;
    }

    void OnDestroy() { Destroy(mul); Destroy(add); }
}

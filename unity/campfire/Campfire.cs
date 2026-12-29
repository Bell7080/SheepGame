using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

/// <summary>
/// 휴식처 모닥불. Canvas 안의 빈 RectTransform에 붙이면 글로우, 장작, 불꽃, 불씨, 연기를 차례로 깐다.
/// 1280x720 기준으로 만들고 이 RectTransform을 꽉 채우도록 늘린다. 자리와 세기는 campfire.json에서 고친다.
/// </summary>
[RequireComponent(typeof(RectTransform))]
public class Campfire : MonoBehaviour
{
    [SerializeField] TextAsset layoutJson;
    [SerializeField] Shader glowShader;
    [Tooltip("Textures 폴더의 그림 전부")] [SerializeField] Texture2D[] textures;

    const float W = 1280, H = 720;
    readonly Dictionary<string, Texture2D> art = new();
    readonly List<(JointedFlame flame, CampfireLayout.Part data)> flames = new();
    readonly List<(RawImage image, CampfireLayout.Rise data)> rising = new();
    RectTransform root; CampfireLayout L; Material glow; float time = 20;

    void Awake()
    {
        L = CampfireLayout.Read(layoutJson); foreach (var t in textures) art[t.name] = t;
        root = new GameObject("Campfire", typeof(RectTransform)).GetComponent<RectTransform>(); root.SetParent(transform, false); root.sizeDelta = new Vector2(W, H);

        var light = Place(new GameObject("glow", typeof(RectTransform)).AddComponent<RawImage>(), L.box[0], L.box[1]); light.rectTransform.pivot = new Vector2(0, 1); light.rectTransform.sizeDelta = new Vector2(L.box[2], L.box[3]);
        var g = L.glow; glow = new Material(glowShader); light.material = glow; light.texture = Texture2D.whiteTexture;
        glow.SetVector("_Box", new Vector4(L.box[0], L.box[1], L.box[2], L.box[3])); glow.SetVector("_Pool", new Vector4(g.x, g.y, g.rx, g.ry)); glow.SetVector("_Halo", new Vector4(g.x, g.haloY, g.halo, 0));
        glow.SetVector("_PoolColor", V(g.pool) * g.poolPower); glow.SetVector("_HaloColor", V(g.haloColor) * g.haloPower); glow.SetFloat("_Grain", g.grain);

        foreach (var e in L.parts)
        {
            var f = Place(new GameObject(e.art, typeof(RectTransform)).AddComponent<JointedFlame>(), e.x, e.y);
            f.width = e.w; f.bend = e.bend * L.sway.bend; f.speed = e.speed; f.phase = e.phase; f.stretch = e.stretch; f.Art = art[e.art]; if (e.bend > 0) flames.Add((f, e));
        }
        foreach (var e in L.rise) { var i = Place(new GameObject(e.art, typeof(RectTransform)).AddComponent<RawImage>(), e.x, e.y); i.texture = art[e.art]; rising.Add((i, e)); }
    }

    static Vector4 V(float[] a) => new Vector4(a[0], a[1], a[2], 0);

    T Place<T>(T graphic, float x, float y) where T : MaskableGraphic
    {
        var r = graphic.rectTransform; r.SetParent(root, false); r.anchorMin = r.anchorMax = new Vector2(0, 1); r.anchoredPosition = new Vector2(x, -y); r.sizeDelta = Vector2.zero; graphic.raycastTarget = false; return graphic;
    }

    void Update()
    {
        time += Time.deltaTime * L.sway.speed; var size = ((RectTransform)transform).rect.size; root.localScale = Vector3.one * Mathf.Max(size.x / W, size.y / H);
        glow.SetFloat("_T", time); glow.SetFloat("_Flick", L.Flicker(time));
        foreach (var (f, _) in flames) f.Pose(time);
        foreach (var (i, e) in rising)
        {
            bool smoke = e.art == "smoke"; float q = Mathf.Repeat(time / e.life + e.phase, 1), w = e.w * (smoke ? .6f + q * .7f : 1 - q * .55f), turn = smoke ? q * .8f : Mathf.Sin(time * 2 + e.phase * 9) * .4f;
            var r = i.rectTransform; r.sizeDelta = new Vector2(w, w * i.texture.height / i.texture.width); r.localRotation = Quaternion.Euler(0, 0, -turn * Mathf.Rad2Deg);
            r.anchoredPosition = new Vector2(e.x + e.drift * q + Mathf.Sin(q * 9 + e.phase * 20) * 6, -(e.y - e.up * q));
            i.color = new Color(1, 1, 1, e.alpha * Mathf.Min(1, Mathf.Min(q * 6, (1 - q) * 3)));
        }
    }

    void OnDestroy() { if (glow) Destroy(glow); }
}

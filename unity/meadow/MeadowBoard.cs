using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

/// <summary>
/// 초원 전투판과 퀵 보따리상 바닥. Canvas 안의 빈 RectTransform에 붙이면 바닥, 점선, 풀, 꽃, 덤불 프레임을 RawImage로 깐다.
/// 판은 1280x720 기준으로 만들고 이 RectTransform을 꽉 채우도록 늘린다.
/// </summary>
[RequireComponent(typeof(RectTransform))]
public class MeadowBoard : MonoBehaviour
{
    [SerializeField] TextAsset layoutJson;
    [SerializeField] Shader groundShader, swayShader;
    [Tooltip("켜면 전투판 대신 퀵 보따리상 바닥: 같은 잔디 위에 보자기")] [SerializeField] bool shop;
    [Tooltip("Textures 폴더의 그림 전부")] [SerializeField] Texture2D[] textures;

    const float W = 1280, H = 720;
    readonly Dictionary<string, Texture2D> art = new();
    readonly List<Material> made = new();
    RectTransform root; MeadowLayout L; float time = 20;

    void Awake()
    {
        L = MeadowLayout.Read(layoutJson); foreach (var t in textures) art[t.name] = t;
        root = new GameObject("Meadow", typeof(RectTransform)).GetComponent<RectTransform>(); root.SetParent(transform, false); root.SetAsFirstSibling(); root.sizeDelta = new Vector2(W, H);

        Shader.SetGlobalFloat("_Gust", L.wind.gust); Shader.SetGlobalFloat("_CloudSpeed", L.ground.cloudSpeed); Shader.SetGlobalVector("_CloudColor", MeadowLayout.V(L.ground.cloud));

        var ground = Quad("ground", groundShader, 0, 0, W, H); art["ground"].wrapMode = TextureWrapMode.Repeat;
        ground.SetVector("_Tile", MeadowLayout.V(L.ground.tile)); ground.SetVector("_Light", MeadowLayout.V(L.ground.light)); ground.SetVector("_Dark", MeadowLayout.V(L.ground.dark));

        Shader.SetGlobalVector("_FoldColor", MeadowLayout.V(L.shop.fold)); var c = L.shop.cloth;
        if (shop) { Sway("cloth-shadow", 4, c.x, c.y, c.w, c.h, L.shop.flutter); Sway("cloth", 4, c.x, c.y, c.w, c.h, L.shop.flutter); }
        else { var s = art["stitch"]; Sway("stitch", 3, L.stitch.x - s.width / 3f, L.stitch.y - s.height / 3f, s.width / 1.5f, s.height / 1.5f); }
        foreach (var e in shop ? L.shop.sprites : L.sprites)
        {
            bool tuft = e.art.StartsWith("tuft"); var t = art[e.art];
            float w = t.width / 4.5f * e.scale, h = t.height / 4.5f * e.scale, x = e.x - w / 2, y = e.y - h * (tuft ? .84f : .80f);
            Sway(e.art + "-shadow", 3, x, y, w, h, 0, 0, e.flip);
            Sway(e.art, 1, x, y, w, h, tuft ? L.wind.tuft : L.wind.flower, e.phase, e.flip);
        }
        foreach (var side in new[] { "left", "right" })
        {
            float w = art["frame-" + side].width / 1.5f, x = side == "left" ? 0 : W - w;
            float amp = shop ? L.shop.frame : L.wind.frame; Sway($"frame-{side}-shadow", 2, x, 0, w, H, amp); Sway("frame-" + side, 2, x, 0, w, H, amp);
        }
    }

    Material Quad(string name, Shader shader, float x, float y, float w, float h)
    {
        var image = new GameObject(name, typeof(RectTransform)).AddComponent<RawImage>(); var r = image.rectTransform; r.SetParent(root, false);
        r.anchorMin = r.anchorMax = r.pivot = new Vector2(0, 1); r.anchoredPosition = new Vector2(x, -y); r.sizeDelta = new Vector2(w, h);
        var m = new Material(shader); m.SetVector("_Box", new Vector4(x, y, w, h)); image.texture = art[name]; image.material = m; image.raycastTarget = false; made.Add(m); return m;
    }

    void Sway(string name, float kind, float x, float y, float w, float h, float amp = 0, float phase = 0, bool flip = false)
    {
        var m = Quad(name, swayShader, x, y, w, h); m.SetFloat("_Kind", kind); m.SetFloat("_Amp", amp); m.SetFloat("_Phase", phase); m.SetFloat("_Flip", flip ? 1 : 0);
    }

    void Update()
    {
        time += Time.deltaTime * L.wind.speed; Shader.SetGlobalFloat("_MeadowTime", time);
        var size = ((RectTransform)transform).rect.size; root.localScale = Vector3.one * Mathf.Max(size.x / W, size.y / H);
    }

    void OnDestroy() { foreach (var m in made) Destroy(m); }
}

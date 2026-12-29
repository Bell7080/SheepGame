using UnityEngine;
using UnityEngine.UI;

/// <summary>
/// 휜 주사위 게이지. 480x300 상자에 arch, arch-fill, sweet, 달리는 양을 겹쳐 둔다. 웹 시안 src/art/gauge.ts와 같은 자리다.
/// 넷 모두 이 오브젝트의 자식으로 두면 자리는 이 스크립트가 잡는다. Value에 0~1을 넣으면 차오른다.
/// </summary>
public class DiceGauge : MonoBehaviour
{
    [SerializeField] Image arch, fill, sweet; [SerializeField] RectTransform runner;
    [Tooltip("딱 맞는 칸이 시작하고 끝나는 자리(0~1)")] [SerializeField] Vector2 perfect = new(.86f, .95f);
    const float Radius = 214, Spread = 62;
    float value;

    public float Value { get => value; set { this.value = Mathf.Clamp01(value); Show(); } }

    void Awake()
    {
        ((RectTransform)transform).sizeDelta = new Vector2(480, 300);
        foreach (var i in new[] { arch, fill }) { i.type = Image.Type.Simple; Pin(i.rectTransform, 0, 0); i.rectTransform.pivot = new Vector2(.5f, 0); i.rectTransform.sizeDelta = new Vector2(480, 300); }
        fill.type = Image.Type.Filled; fill.fillMethod = Image.FillMethod.Radial180; fill.fillOrigin = (int)Image.Origin180.Bottom; fill.fillClockwise = true;
        float mid = (perfect.x + perfect.y) / 2; Pin(sweet.rectTransform, mid, Radius);
        sweet.rectTransform.sizeDelta = new Vector2((perfect.y - perfect.x) * 2 * Spread * Mathf.Deg2Rad * Radius + 10, 2 * (8 + 7 * mid) + 20); Show();
    }
    /// <summary>아래 가운데를 중심으로 k만큼 돌아간 자리에 놓는다</summary>
    static void Pin(RectTransform r, float k, float radius)
    {
        float a = (k * 2 - 1) * Spread * Mathf.Deg2Rad; r.anchorMin = r.anchorMax = new Vector2(.5f, 0); if (radius <= 0) { r.anchoredPosition = Vector2.zero; return; }
        r.anchoredPosition = new Vector2(Mathf.Sin(a), Mathf.Cos(a)) * radius; r.localRotation = Quaternion.Euler(0, 0, -a * Mathf.Rad2Deg);
    }
    void Show() { fill.fillAmount = value <= 0 ? 0 : (90 - Spread + 2 * Spread * value) / 180; if (runner) Pin(runner, value, Radius + 33); }
}

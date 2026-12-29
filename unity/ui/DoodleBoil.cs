using UnityEngine;

/// <summary>낙서가 꼬물거리는 효과. 좌우 뒤집기와 조금 늘인 두 자세를 번갈아 보인다. 불꽃 고리(aura-0~2)와 희귀 번쩍임(burst)에 붙인다.</summary>
public class DoodleBoil : MonoBehaviour
{
    [SerializeField] float interval = .28f; [SerializeField] Vector2 second = new(-1.02f, 1.07f);
    Vector3 first; void Awake() => first = transform.localScale;
    void Update() => transform.localScale = Mathf.Repeat(Time.time, interval * 2) < interval ? first : Vector3.Scale(first, new Vector3(second.x, second.y, 1));
}

# UI 그림 (유니티용)

코드와 SVG로 그리던 단추, 말풍선, 창, 주사위, 이름표, 소품을 그림으로 바꾼 묶음입니다. 웹 시안과 같은 그림입니다. **유니티에서 아직 열어 보지 않았습니다.**

1. 이 폴더를 `Assets/UiArt`로 복사합니다. `Editor/UiSpriteImporter.cs`가 `ui.json`을 읽어 `Sprites`의 그림을 스프라이트로 바꾸고 9조각 테두리를 채웁니다. 테두리가 비어 있으면 `Sprites` 폴더를 Reimport 합니다.
2. 늘리는 틀은 `Image Type`을 `Sliced`로, `Pixels Per Unit Multiplier`를 `1 / scale`로 둡니다(`scale`은 `ui.json`, Canvas 기준 1280×720).
3. 글자는 그림에 없습니다. 위에 텍스트를 올립니다. `btn-gold`와 `btn-cream`은 아래에 턱이 있으니 글자와 아이콘을 단추 전체가 아니라 **윗면의 가운데**에 둡니다: 위로 `scale × 18`px(예: 0.2면 3.6px). `btn-red`는 턱이 없어 가운데 그대로입니다.

## 늘려 쓰는 틀

| 그림 | 쓰는 곳 |
|---|---|
| `btn-gold` `btn-cream` | 주 단추(노랑), 작은 단추와 선택지(크림). 눌림은 3px 아래로 |
| `tray` | 간식 주머니, 양을 손으로 되돌리는 칸 |
| `bubble` `bubble-wool` | 안내 양 말풍선과 적의 다음 행동, 적 말풍선과 튜토리얼 |
| `talk` `name-tag` | 대사 상자와 이름표 |
| `note` `card-window` `window` `settings` | 설명 상자, 카드 크게 보기, 보상 창, 소리·설정 창 |
| `row` `board` `banner` `notebook` `toast` | 보상 한 줄, 나무 팻말, 고객 후기, 양 수첩, 새 양 알림 |
| `chip` `chip-dark` `tier-0~2` | 값 딱지, 결과 숫자 칸, 등급 딱지와 양 이름표(일반, 고급, 희귀). 이름표는 배율 0.3 |
| `ring-box` | 튜토리얼이 가리키는 테. 가운데가 비어 있어 Fill Center를 끈다 |

## 그대로 쓰는 그림

- 닫기, 나가기, 건너뛰기, 취소는 모두 붉은 `btn-red`(양털 없는 늘리는 틀, 배율 0.28, 흰 글자에 검은 테두리)
- 차례 마치기 `btn-turn`, 상대 차례 `btn-turn-off`(164×78), 둥근 단추 `round` + `sound`/`gear`, 양털 단추 `btn-wool`
- 말풍선은 세 겹이다: 부드럽지 않은 그림자(아래로 5px, #1c1418 30%), 몸통(`bubble` 배율 0.36, `bubble-wool` 배율 0.3), 꼬리(44×35). 꼬리는 위쪽이 트여 있어 몸통 테두리의 안쪽 선에 맞춰 덮는다. 아래로 난 꼬리는 음영색 `tail-low`, 옆으로 난 꼬리는 `tail`, `tail-white`
- 희귀 카드 뒤 `burst`, 카드 그림 칸 `pic-0~3`(일반, 고급, 희귀, 짐승)
- 주사위 빈 면 `die-0~3`, `die-plain`과 눈 `dot-light`, `dot-dark`(고구마만 밝은 점)
- 게이지 `arch`, `arch-fill`, `sweet`: `DiceGauge.cs`가 자리를 잡고 채운다. 누르는 양 `push-open/shut/grin` + 받침 `push-stand`
- 양 놓을 자리 `slot`, 막아서기 `wall`, 두꺼운 털 `wool`, 그림자 `shadow`, 쓰러질 표시 `tag`, 다음 대사 `tri`
- 특식 불꽃 고리 `aura-0~2`(매운맛, 든든한 맛, 불맛)와 떠오르는 `star` `heart` `fire`: 고리에는 `DoodleBoil.cs`
- 능력치 화살표 `arrow`, 고른 줄 밑줄 `underline`, 도시락 `bento`, 울타리 `fence`, 꽃 `flower-0/1`, 지도 바탕 `map.png`(1920×3276)

원본 시트와 프롬프트는 `art-src/ui/src`, 자르는 도구는 `tools/ui.py`입니다. 돌리면 이 폴더의 그림과 `ui.json`도 다시 써집니다.

# 초원 전투판과 화면 톤 (유니티용)

웹 시안의 전투 배경과 같은 그림, 같은 계산입니다. **유니티에서 아직 열어 보지 않았습니다.** 처음 넣을 때 콘솔에 오류가 없는지 봐 주세요.

1. 이 폴더를 `Assets/Meadow`로 복사합니다. `MeadowCommon.cginc`는 셰이더와 같은 폴더에 있어야 합니다.
2. `Textures`의 그림은 Texture Type `Default`, `Alpha Is Transparency` 켬, 압축 `None` 또는 `High Quality`, `Non-Power of 2`는 `None`. `ground`만 Wrap Mode `Repeat`, 나머지는 `Clamp`.
3. 전투 Canvas 맨 뒤에 꽉 찬 빈 오브젝트를 두고 `MeadowBoard`를 붙입니다. `layout.json`, 셰이더 두 개(`MeadowGround`, `MeadowSway`), `Textures`의 그림 전부를 넣습니다.
4. 맨 위에 오는 Canvas의 꽉 찬 빈 오브젝트에 `ScreenTone`을 붙이고 `layout.json`과 `ScreenTone` 셰이더를 넣습니다.
5. 퀵 보따리상 화면에도 맨 뒤에 `MeadowBoard`를 하나 더 붙이고 `Shop`을 켭니다. 같은 잔디 위에 보자기(`cloth`)가 깔립니다.

색은 웹(감마) 기준입니다. 프로젝트의 Color Space가 Linear면 비네트가 더 옅게, 얼룩은 더 세게 보일 수 있어 `layout.json`의 값을 다시 맞춰야 합니다.

## 값 (`layout.json`)

좌표는 1280×720, 왼쪽 위가 0입니다.

| 값 | 뜻 |
|---|---|
| `wind` | `tuft` 풀, `flower` 꽃, `frame` 덤불이 흔들리는 폭(px), `gust` 돌풍 세기, `speed` 빠르기 |
| `ground` | `light`, `dark` 잔디 얼룩에 곱하는 색, `cloud` 구름 그늘 색, `cloudSpeed` 초당 px |
| `tone` | `inner`부터 `outer`까지 어두워진다. `mulEdge`를 1에 가깝게 하면 비네트가 옅어진다. `add`는 더하는 빛, `grain`은 종이 결 |
| `shop` | `cloth` 보자기 자리, `flutter` 가장자리가 나부끼는 폭, `fold` 주름에 곱하는 색, `frame` 덤불 흔들림, `sprites` 둘레의 풀과 꽃 |
| `sprites` | 풀과 꽃의 발 자리, 크기, 뒤집기, 흔들림 시작점 |

원본은 `art-src/board/layout.json`입니다. 고친 뒤 `python3 tools/meadow.py`나 `python3 tools/shopcloth.py`를 돌리면 여기로 복사됩니다.

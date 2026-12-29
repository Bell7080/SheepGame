# 휴식처 모닥불 (유니티용)

파츠로 나눈 모닥불 그림을 관절처럼 휘고, 은은한 글로우를 셰이더로 얹습니다. 웹 시안과 같은 그림, 같은 계산입니다. **유니티에서 아직 열어 보지 않았습니다.** 처음 넣을 때 콘솔에 오류가 없는지 봐 주세요.

1. 이 폴더를 `Assets/Campfire`로 복사합니다.
2. `Textures`의 그림은 Texture Type `Default`, `Alpha Is Transparency` 켬, `Generate Mip Maps` 켬, Wrap Mode `Clamp`, `Non-Power of 2`는 `None`.
3. 휴식처 배경 위, 캐릭터와 버튼 아래에 꽉 찬 빈 오브젝트를 두고 `Campfire`를 붙입니다. `campfire.json`, `CampfireGlow` 셰이더, `Textures`의 그림 전부를 넣습니다.

불꽃 한 장만 따로 쓰려면(횃불, 촛불) 빈 UI 오브젝트에 `JointedFlame`만 붙이고 매 프레임 `Pose(Time.time)`을 부르면 됩니다.

| 파일 | 하는 일 |
|---|---|
| `JointedFlame.cs` | 불꽃 한 장을 관절 네 개로 휜다. 위로 갈수록 늦고 크게 따라온다 |
| `Campfire.cs` | 글로우, 장작, 불꽃, 불씨, 연기를 놓고 움직인다 |
| `CampfireGlow.shader` | 땅에 고인 빛과 불 둘레의 번짐. 아래 그림에 더하기만 한다 |

## 값 (`campfire.json`)

좌표는 1280×720, 왼쪽 위가 0입니다.

| 값 | 뜻 |
|---|---|
| `sway` | `bend`는 전체 흔들림 폭, `speed`는 빠르기. `fps`는 웹에서만 쓴다 |
| `glow` | `rx` `ry` 땅 빛의 크기, `poolPower` 땅 빛 세기, `halo` `haloPower` 번짐, `flicker` 깜빡임 폭, `grain` 종이 결 |
| `parts` | 뒤에서 앞 순서. `x` `y`는 그림 발치 가운데, `w` 폭, `bend` 꺾임, `phase` 시작점, `stretch` 늘었다 줄기 |
| `rise` | 떠오르는 불씨와 연기. `up` 올라가는 높이, `drift` 옆으로 밀림, `life` 한 번 도는 초 |

색은 웹(감마) 기준입니다. Color Space가 Linear면 빛이 다르게 보일 수 있으니 `poolPower`와 `haloPower`를 다시 맞춰 주세요.

원본은 `art-src/campfire`입니다. 고친 뒤 `python3 tools/campfire.py`를 돌리면 여기로 복사됩니다.

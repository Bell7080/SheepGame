# 중꺾양 (SheepGame)

목원대학교 게임잼 5조. 양치기 소년이 양 떼를 배달하며 적 리더와 싸우는 턴제 로그라이크의 웹 시안입니다. 이름은 "중요한 건 꺾이지 않는 양 배달"의 줄임말입니다.

`main`에 합쳐진 내용이 버셀에 자동으로 배포됩니다.

## 내 컴퓨터에서 돌리기

[Node.js](https://nodejs.org) 22 이상이 필요합니다.

```
git clone https://github.com/Bell7080/SheepGame.git
cd SheepGame
npm ci
npm run dev
```

http://localhost:5173 을 열고, 코드를 고친 뒤 새로고침하면 다시 빌드됩니다.

## 같이 고치는 순서

1. `main`을 최신으로 받습니다: `git switch main && git pull`
2. 내 브랜치를 만듭니다: `git switch -c 깃허브이름/고칠내용` (예: `bell7080/shop-price`)
3. 고치고 `npm run build`가 통과하는지 봅니다. 타입 오류가 있으면 배포도 멈춥니다.
4. 커밋하고 올립니다: `git push -u origin HEAD`
5. 깃허브에서 `main`으로 PR을 엽니다. 합치면 배포 주소에 반영됩니다.

### 커밋에 내 깃허브 이름이 남게 하기

처음 한 번, 저장소 폴더 안에서 설정합니다. 이메일이 내 깃허브 계정의 것이어야 커밋에 내 이름과 사진이 붙습니다.

```
git config user.name "내깃허브이름"
git config user.email "깃허브에 등록한 이메일"
```

이메일을 공개하고 싶지 않으면 깃허브의 [이메일 설정](https://github.com/settings/emails)에 나오는 `...@users.noreply.github.com` 주소를 쓰세요. GitHub Desktop으로 로그인하거나 깃허브 웹에서 바로 고치면 따로 설정하지 않아도 됩니다.

AI로 고칠 때도 같은 설정을 쓰면 시킨 사람 이름으로 남습니다.

## 어디를 고치면 되나

| 고칠 것 | 파일 |
|---|---|
| 양, 유물, 아이템의 숫자와 설명 | `src/sim/cards.ts` |
| 적 리더의 체력, 행동, 데려오는 하수인 | `src/sim/leaders.ts` |
| 지도, 보상, 상점 값 | `src/sim/run.ts` |
| 전투 규칙 | `src/sim/battle.ts` |
| 대사 | `src/view/lines.ts`, `src/view/foes.ts` |
| 화면 배치와 색 | `src/styles/` |
| 단추, 말풍선, 창의 그림 | `art-src/ui` (`tools/ui.py`, 유니티용은 `unity/ui/`) |
| 덱의 문, 농장 팻말, 칼과 심장 아이콘 | `art-src/gate` (`tools/gate.py`, 이어서 `tools/atlas.py`) |
| 모닥불의 자리, 흔들림, 빛 세기 | `art-src/campfire/campfire.json` (유니티용은 `unity/campfire/`) |
| 초원 전투판의 풀 자리, 바람, 비네트와 톤 | `art-src/board/layout.json` (유니티용은 `unity/meadow/`) |
| 시작 화면, 들판, 상점의 배경 | `art-src/bg/` (같은 이름의 PNG로 덮어쓰면 된다) |
| 그림 원본 | `art-src/` (넣은 뒤 `python3 tools/atlas.py`) |
| 소리 | `src/audio/` |
| 시작과 엔딩 컷씬 영상 | `art-src/cut/` (같은 이름의 mp4로 바꾸면 된다) |

`src/art/atlas.ts`와 `src/art/backdrops.ts`는 `tools/atlas.py`가 만드는 파일이라 직접 고치지 않습니다. 그림을 바꾸는 사람은 한 번에 한 명이면 충돌이 없습니다.

규칙과 구조의 자세한 설명은 [ARCHITECTURE.md](ARCHITECTURE.md)에 있습니다.

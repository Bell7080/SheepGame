# 타격음 프롬프트

ElevenLabs `eleven_text_to_sound_v3`로 하나에 네 개씩 뽑아 고른 것이다. 한 번에 소리 하나, 재질과 울림을 콕 집어 짧게 적는다.
바꾸고 싶으면 같은 이름으로 mp3를 넣고 `python3 tools/hits.py`를 돌린다.

| 이름 | 쓰는 곳 | 길이 | 프롬프트 |
| --- | --- | --- | --- |
| soft | 약한 들이받기 | 0.5 | Light cartoon bonk, small hollow woodblock knock muffled by fluffy wool, soft plush thud, dry, close-mic, very short |
| mid | 보통 들이받기 | 0.6 | Cartoon headbutt, hollow coconut bonk with a squashy pillow thump, punchy sharp attack, dry, close-mic, very short |
| big | 센 들이받기, 땅 구르기 | 0.9 | Heavy comedic body slam, deep rubbery bass thump followed by a springy wobble, punchy, dry, close-mic |
| thump | 맞을 때 깔리는 묵직한 소리 | 0.5 | Inflated rubber balloon bouncing off a wall, springy boing, dry, very short |
| spring | 세게 맞고 튕길 때, 보호막 | 0.7 | Single jaw harp twang, comedic springy boing with a quick wobbling pitch bend, dry, short |
| dash | 달려 나갈 때 | 0.5 | Quick cartoon dash, airy whoosh with rising pitch zip, light and playful, dry, very short |
| scramble | 달리기 전 발 구르기 | 0.6 | Cartoon feet scrambling in place, rapid tiny bongo pitter-patter speeding up, dry, short |
| squeak | 리더가 맞을 때 | 0.6 | Comedic slap with a squeaky rubber toy squeal, sharp attack, dry, close-mic, very short |
| poof | 쓰러질 때 | 0.6 | Cartoon poof, cork pop followed by a soft puff of fluff, playful, dry, short |
| plop | 판에 내려앉을 때 | 0.5 | Plush toy plopping onto grass, soft squish with a tiny bounce, dry, close-mic, very short |
| herd | 돌격을 알릴 때 | 1.2 | Small flock of sheep stampeding on grass, many light fast hoof taps, playful, dry |

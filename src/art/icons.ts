// 표식, 지도 칸, 물건, 자원 아이콘. 24×24 칸에 굵은 검은 외곽선과 단색 색면으로 그린다.
// 색은 여기서 직접 칠한다(fill 속성). 선 색과 굵기는 .ic가 정하므로 바탕에 따라 바뀐다.
import type { ItemId, NodeKind, RelicId, SigilId } from '../sim/types';
// 팀원 그림의 색: 흰 바탕, 새까만 선, 명암 없는 또렷한 포인트 색(응태)
const WOOL = '#fff', GOLD = '#ffd42e', RED = '#e8303a', MOSS = '#5ed14b', SKY = '#4fd0ff', PLUM = '#b48fc6', GREY = '#cfcfd6', INK = '#141014', WOOD = '#a8662a', EMBER = '#ff8f1f';
const p = (d: string, fill = 'none', more = ''): string => `<path d="${d}" fill="${fill}" ${more}/>`;
const o = (x: number, y: number, r: number, fill = 'none', more = ''): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
/** 외곽선 없는 색점 */
const dot = (x: number, y: number, r: number, fill = INK): string => o(x, y, r, fill, 'stroke="none"');
/** 뾰족한 별 모양 */
const spikes = (n: number, r1: number, r2: number): string => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n - Math.PI / 2, r = i % 2 ? r2 : r1; return `${(12 + Math.cos(a) * r).toFixed(1)} ${(12 + Math.sin(a) * r).toFixed(1)}`; }).join('L') + 'z';
const PUFF = 'M7 19a5 5 0 0 1-2-9 6 6 0 0 1 11-3 5 5 0 0 1 4 9 5 5 0 0 1-4 3z';

const YAM = '#d63a78', FLESH = '#ffe45c', SPUD = '#e2a84f', EYE = '#8b5a1e', CORN = '#ffe01f';
/** 안쪽 결. 양의 털 무늬처럼 짧고 둥근 선 몇 개만, 바탕보다 짙은 색으로 긋는다 */
const mark = (d: string, color: string): string => p(d, 'none', `stroke="${color}" stroke-width="1.7"`);
/** 한 입 베어 문 고구마 */
const yam = p('M1.700 20C.5 12 7 4.500 14.500 3.200 20 2.200 23.300 4.800 22.300 9 20.500 16 12 21.500 5.500 22 3.200 22.200 2 21.700 1.700 20z', YAM) + p('M14.500 3.200C20 2.200 23.300 4.800 22.300 9c-.3 1.200-.8 2.300-1.500 3.300-1.900.3-2.800-.8-2.700-2.300-1.900.2-2.900-.9-2.500-2.500-1.700-.6-2.200-2.600-1.100-4.300z', FLESH) + mark('M6.500 11.500c1-.2 2 .3 2.500 1.200M5 17c1.200-.4 2.300 0 3 1M12.500 15.500c.4-.9 1.300-1.400 2.300-1.300', '#8f1d4b');
/** 싹 난 감자 */
const spud = p('M12 8.500V4.500') + p('M12 5C8.500 5.500 6.500 4 6.300 1.300 9.500 1 11.700 2.300 12 5zM12 5c.3-2.700 2.500-4 5.700-3.700C17.500 4 15.500 5.500 12 5z', MOSS) + p('M2 15.500C1.500 10.500 5 7.300 10 8c5-1.300 11.500 1 12 7 .4 5-4 7.800-9.500 7.500C7 23 2.400 21 2 15.500z', SPUD) + mark('M6 13.500c.8-1 2-1.200 3-.5M14.500 12c1-.6 2.200-.4 2.900.5M10 18.500c.8.8 2 .9 3 .2M17.500 17.500c.6-.2 1.100-.6 1.400-1.200', EYE);
/** 껍질을 반쯤 깐 옥수수 */
const cob = p('M6.500 14C5.500 6.500 8 1.300 12 1.300S18.500 6.500 17.500 14L15 21H9z', CORN) + mark('M7.500 6.500c3 1 6 1 9 0M6.800 11c3.400 1 7 1 10.400 0M10 2.500c-.6 4-.6 8 0 12M14 2.500c.6 4 .6 8 0 12', '#d99a00') + p('M12 22.700C5 22.500 2 16.500 2.300 9.500c5 1.500 8.700 6 9.700 13.200zM12 22.700c7-.2 10-6.200 9.700-13.200-5 1.500-8.700 6-9.700 13.200z', MOSS) + mark('M5.500 14c1.300 1.300 2.400 2.900 3.200 4.700M18.500 14c-1.300 1.300-2.400 2.900-3.200 4.700', '#1f7d2a');
/** 같은 그림 둘을 겹쳐 놓는다 */
const two = (s: string): string => `<g stroke-width="3"><g transform="translate(8.300 -.3) scale(.66)">${s}</g><g transform="translate(-.3 8.300) scale(.66)">${s}</g></g>`;

const P: Record<string, string> = {
  // 표식
  fly: p('M3 18C2 9 9 3 22 3c0 3-1 5-3 6h2c0 3-2 5-5 5h1c-3 5-9 7-14 4z', SKY) + p('M7 14c4 0 7-2 9-5'),
  watch: p('M1.500 12.500c5-9 16-9 21 0-5 8-16 8-21 0z', WOOL) + o(12, 12, 4, MOSS) + dot(12, 12, 2),
  thorn: p(spikes(9, 11, 5.8), MOSS) + dot(12, 12, 2.4),
  pierce: p('M8 3c6 0 8 4 8 9s-2 9-8 9c2-3 3-6 3-9s-1-6-3-9z', WOOL) + p('M1 9.500h13V6l9 6-9 6v-3.500H1z', RED),
  quake: p('M7 1h10v7h4l-9 8-9-8h4z', RED) + p('M1 17h7l2 3 2-4 2 4 2-3h7v6H1z', WOOD),
  venom: p('M2 4c0 6 1 9 4 12 2-3 3-5 3-8h6c0 3 1 5 3 8 3-3 4-6 4-12z', WOOL) + p('M12 14c-3 4-3 8 0 8s3-4 0-8z', MOSS),
  fork: p('M12 22v-6c0-4-6-3-6-8M12 16c0-4 6-3 6-8') + p('M1.500 9L6 2l4.500 7z', GOLD) + p('M13.500 9L18 2l4.500 7z', GOLD),
  fluffy: o(7, 16, 5, WOOL) + o(17, 16, 5, WOOL) + o(12, 8, 5.500, WOOL) + p('M10 8c1-2 4-1 3 1'),
  dream: p('M19 16A9 9 0 1 1 9 3a8 8 0 0 0 10 13z', '#fff6c4') + p('M15 3h6l-6 6h6'),
  lead: p('M4 20c2-2 1-10 8-11 7 1 6 9 8 11z', GOLD) + p('M10 22h4') + p('M12 6C9 1 4 1 3 3s1 6 9 3zM12 6c3-5 8-5 9-3s-1 6-9 3z', RED) + dot(12, 6, 1.700),
  bomb: o(10, 15, 7.500, INK) + p('M15 9c1-3 3-4 5-4') + p(spikes(5, 11, 5), EMBER, 'transform="translate(15 0) scale(.42)"') + dot(7, 12.500, 1.600, WOOL),
  drift: p('M1.500 12L8 5v4h8V5l6.500 7L16 19v-4H8v4z', SKY),
  grow: p('M12 22V12') + p('M12 14C5 15 2 10 2 5c6 0 10 3 10 9z', MOSS) + p('M12 12c0-6 4-9 10-9 0 6-4 10-10 9z', MOSS),
  thick: p('M12 2l9 3c0 9-2 13-9 17-7-4-9-8-9-17z', SKY) + p('M7 12a2.500 2.500 0 0 1 1-5 4 4 0 0 1 7 0 2.500 2.500 0 0 1 2 5z', WOOL),
  hide: p('M2 20c-1-6 2-8 4-7 0-7 10-9 12-1 3-1 5 2 4 8z', MOSS) + dot(9, 15.500, 1.700) + dot(15, 15.500, 1.700),
  chime: p('M2 14c2-1 1-7 5-8 4 1 3 7 5 8z', GOLD) + p('M11 20c2-1 1-7 5-8 4 1 3 7 5 8z', GOLD) + p('M7 3v3M16 9v3M6 17h2M15 23h2M16 4l2-2M20 7l3-1'),
  call: p('M2 9h5l9-6v18l-9-6H2z', RED) + p('M4 15l2 6h3l-2-6', WOOL) + p('M19 8c2 2 2 6 0 8M21.500 4.500c3 4 3 11 0 15'),
  charge: p('M9 5c8-4 14 2 13 9-1 5-7 7-9 3-1-3 2-5 4-3 1-4-4-6-8-3z', '#d9a58b') + p('M1.500 7h4M1 12h6M2 17h6'),
  lull: p('M9 18V5l12-3v13') + p('M9 9l12-3') + `<ellipse cx="6" cy="18" rx="3.500" ry="3" fill="${PLUM}"/><ellipse cx="18" cy="15.500" rx="3.500" ry="3" fill="${PLUM}"/>`,
  flock: p('M12 21C3 15 1 11 3 7c3-4 7-2 9 1 2-3 6-5 9-1 2 4 0 8-9 14z', WOOL) + p('M12 8v13') + dot(8, 12, 1.400) + dot(16, 12, 1.400),
  brave: p('M2 9c6-4 14-4 20 0v5c-6-4-14-4-20 0z', RED) + p('M5 13l-3 8 4-2 1 3 2-9', RED) + p(spikes(5, 11, 5), GOLD, 'transform="translate(7.500 4.300) scale(.45)"'),
  poke: p('M3 11c3-6 9-5 10 0-1 5-8 6-10 0z', WOOL) + p('M14 10l5-3M15 13h7M14 16l4 4') + o(19, 6.500, 1.500, SKY),
  split: p('M12 21c-7 0-10-5-8-9 2-4 6-3 8-6 2 3 6 2 8 6 2 4-1 9-8 9z', '#d9a58b') + p('M12 6c-1-3-4-4-6-3 0 3 3 4 6 3zM12 6c1-3 4-4 6-3 0 3-3 4-6 3z', MOSS) + dot(9, 14, 1.200) + dot(15, 16, 1.200),
  // 지도
  battle: p('M3 3c6 4 8 10 6 18C7 14 6 9 3 3z', RED) + p('M10 2c6 4 8 11 5 20-1-8-2-13-5-20z', RED) + p('M17 3c5 4 6 9 3 16 0-6-1-11-3-16z', RED),
  elite: p('M3 2l6 5h6l6-5c2 10-1 17-9 20C4 19 1 12 3 2z', '#a08ba6') + p('M7.500 11l3 2M16.500 11l-3 2') + p('M10 18h4l-2 2z', INK),
  boss: p('M3 20h18l2-13-6 5-5-9-5 9-6-5z', GOLD) + o(12, 15.500, 1.800, RED),
  recruit: p('M8 17v4M15 17v4') + p('M6 18a4 4 0 0 1-2-8 5 5 0 0 1 9-3 5 5 0 0 1 5 8 4 4 0 0 1-3 3z', WOOL) + p('M14 9c4-1 8 0 8 3s-3 4-5 3-3-4-3-6z', '#a9707a') + dot(18.500, 11.800, 1),
  fire: p('M12 1c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-5 2-7 2 1 3 2 3 3 2-3 2-6 2-9z', EMBER) + p('M12 12c2 2 3 3 3 5a3 3 0 0 1-6 0c0-2 2-3 3-5z', GOLD) + p('M3 22l18-2M3 20l18 2'),
  feast: p('M3 13h18c0 6-4 9-9 9s-9-3-9-9z', RED) + p('M4 13c0-3 2-4 3-4 1-3 4-3 5-2 2-2 5 0 5 2 2 0 3 2 3 4z', WOOL) + p('M2 13h20') + p('M9 4c-1-1 1-2 0-3M14 4c-1-1 1-2 0-3'),
  shop: p('M4 10v11h16V10', WOOL) + p('M2 10l3-7h14l3 7c0 3-4 3-5 0-1 3-4 3-5 0-1 3-4 3-5 0-1 3-5 3-5 0z', RED) + p('M9.500 21v-6h5v6', WOOD),
  gift: p('M8 6V4a4 3 0 0 1 8 0v2') + p('M4 21V11a8 6 0 0 1 16 0v10z', WOOD) + p('M7 21v-6h10v6z', GOLD) + p('M4 11h16M12 14.500V17'),
  mystery: p('M7 8c0-8 11-7 10 0 0 4-5 4-5 8', 'none', 'stroke-width="3.4"') + dot(12, 21, 1.9),
  // 물건
  shears: p('M8 16L17 2c2 3 1 6-1 8l-5 7z', GREY) + p('M16 16L7 2C5 5 6 8 8 10l5 7z', GREY) + o(6, 19, 3.200, RED) + o(18, 19, 3.200, RED),
  pebble: p('M2 17c0-6 5-12 11-12s9 5 9 9-4 7-10 7-10-1-10-4z', GREY) + p('M8 12c1-2 3-3 5-3'),
  whistle: p('M9 7h13v6h-6a7 7 0 1 1-7-6z', GOLD) + o(9, 14, 2.600, INK) + p('M15 7V3'),
  pouch: p('M8 7c-8 6-7 15 4 15S24 13 16 7z', WOOD) + p('M6 2l3 5h6l3-5-4 1-2-1.500L10 3z', WOOD) + p('M8 7.500h8', 'none', 'stroke="#e8303a"') + o(12, 15, 2.500, GOLD),
  hourglass: p('M6 3c0 8 5 7 5 9s-5 1-5 9h12c0-8-5-7-5-9s5-1 5-9z', WOOL) + p('M8.500 20c0-3 2-4 3.500-5 1.500 1 3.500 2 3.500 5zM9 7h6l-3 3.500z', GOLD, 'stroke="none"') + p('M4 2.500h16M4 21.500h16'),
  scarecrow: p('M12 12v11M3 14h18') + p('M7 13h10l2 7H5z', RED) + o(12, 8.500, 4, '#f6dcae') + p('M4 6.500c5 2 11 2 16 0l-4-1.500-1-4H9L8 5z', GOLD) + dot(10.500, 9, 0.900) + dot(13.500, 9, 0.900),
  salt: p('M3 9l9-6 9 5v8l-9 6-9-5z', '#f4f0f6') + p('M3 9l9 4 9-5M12 13v9') + dot(6.500, 14, 0.900, PLUM) + dot(16.500, 14, 0.900, PLUM),
  yarn: o(11, 11, 8.500, PLUM) + p('M4 7c6 0 11 4 13 10M8 3c5 1 9 5 11 8M3 13c4 0 7 2 8 6M17 17c1 4 3 2 5 5'),
  yams: two(yam),
  spuds: two(spud),
  cobs: two(cob),
  token: o(12, 12, 10, GOLD) + p('M7 7h10v10H7z', WOOL) + p('M10.300 7v10M13.700 7v10') + dot(8.600, 12, 1) + dot(12, 12, 1) + dot(15.400, 12, 1),
  lunch: p('M2 9h20v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z', RED) + p('M4 9V6h16v3', WOOL) + p('M12 9v13M2 15h20', 'none', 'stroke="#fff" stroke-width="2.400"') + p('M9 6c0-5 6-5 6 0'),
  lid: p('M1.500 17c0-8 5-11 10.500-11s10.500 3 10.500 11z', RED) + o(12, 4, 2.400, RED) + p('M1.500 17h21v3h-21z', GREY) + p('M6 13c1-2 2-3 4-3.500', 'none', 'stroke="#fff" stroke-width="2"'),
  coffee: p('M3 9h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z', WOOL) + p('M17 11c6-1 6 7 0 7') + p('M3 9h14v3H3z', WOOD) + p('M7 6c-2-2 2-3 0-5M12 6c-2-2 2-3 0-5'),
  pepper: p('M7 8h10l2 14H5z', WOOL) + p('M7 8c0-8 10-8 10 0z', GREY) + dot(10, 4.500, 0.900) + dot(14, 4.500, 0.900) + dot(12, 6.300, 0.900) + p('M10 19v-6h3a1.500 1.500 0 0 1 0 3.500h-3') ,
  parcel: p('M2 7l10-5 10 5v11l-10 5-10-5z', WOOD) + p('M2 7l10 5 10-5M12 12v11') + p('M16 21c5 0 6-6 2-7h-6M14.500 11l-3 3 3 3', 'none', 'stroke="#e8303a" stroke-width="3"'),
  bandage: p('M2 15L15 2c4-1 8 3 7 7L9 22c-4 1-8-3-7-7z', '#f6dcae') + p('M8.500 8.500l7 7') + p('M7 16h.1M9.500 18h.1M15 6.500h.1M17.500 9h.1', 'none', 'stroke-width="2.600"'),
  // 유물
  stroller: p('M3 11h15c0 5-3 7-7.500 7S3 16 3 11z', '#ff9db0') + p('M3 11c0-6 4-8 7.500-8v8z', '#d6428f') + p('M18 11l4-5') + o(6.500, 20.500, 2, WOOL) + o(14.500, 20.500, 2, WOOL),
  rope: p('M5 9c-6 14 20 14 14 0', 'none', 'stroke="#d6428f" stroke-width="2.800"') + p('M3.500 2h3.500v8H3.500zM17 2h3.500v8H17z', GOLD),
  cracker: p('M2 22L8 8l8 8z', RED) + p('M5 15l4 4', 'none', 'stroke="#fff" stroke-width="2.200"') + p('M13 8c1-3 0-4-1-6M16 11c3-1 4 0 6 1M15 9l5-6') + dot(20, 7.500, 1.300) + dot(16, 3, 1.300),
  rainbow: p('M4 4h16v16H4z', '#fff') + p('M4 9V4h6z', '#d6428f') + p('M20 9V4h-6z', GOLD) + p('M4 15v5h6z', '#7fb7e8') + p('M20 15v5h-6z', MOSS) + dot(8.500, 15.500, 1.700) + dot(12, 12, 1.700) + dot(15.500, 8.500, 1.700),
  woolly: p('M4 4h16v16H4z', WOOL) + o(12, 12, 4.500, '#ffd9e0') + dot(10.400, 11.500, 0.900) + dot(13.600, 11.500, 0.900) + p('M10.500 14c1 1 2 1 3 0'),
  coin: o(12, 12, 10, GOLD) + p('M9 9h6v6H9z', INK) + p('M5 9c1-2 2-3 4-4'),
  spoon: p('M9 13L20 2l2 2L12 15z', GREY) + p('M2 17c0-5 5-7 9-5 3 3 1 9-4 10-3 0-5-2-5-5z', GREY) + p('M5 17c0-2 2-3 3-3'),
  clover: p('M12 12c-6 1-10-2-9-6 3-2 5-1 6 1 0-4 2-6 5-5 3 2 2 6-2 10z', MOSS) + p('M12 12c6-1 10 1 9 5-2 3-5 2-6 0 0 4-3 5-5 4-3-2-2-6 2-9z', MOSS) + p('M12 12c-2 5-5 8-9 10'),
  sticks: p('M3 3l3-1 9 20-3 1zM12 2l3 0 0 21-3 0z', WOOD) + p('M7 10l8 0M8 13l7 0', 'none', 'stroke="#e8303a" stroke-width="2.600"'),
  patch: p('M1 6c7 0 15 0 22 3') + p('M5 7h13c1 8-2 13-6 13S4 15 5 7z', INK) + p('M8.500 10.500l6 6M14.500 10.500l-6 6', 'none', 'stroke="#fff" stroke-width="2.200"'),
  marker: p('M15 1l7 6L10 20l-7 3 1-8z', RED) + p('M4 15l6 5-7 3z', WOOL) + p('M12 5l7 6') + p('M13 22h8', 'none', 'stroke="#e8303a" stroke-width="2.600"'),
  honey: p('M5 8h14c3 4 3 14-2 14H7C2 22 2 12 5 8z', GOLD) + p('M4 3h16v5H4z', WOOD) + p('M6 8c0 4 3 4 3 1 0 6 4 6 4 1 0 3 4 3 4-2', EMBER),
  boot: p('M7 2h9l-1 11c4 1 8 2 7 8H5c-1-5 2-9 2-19z', WOOD) + p('M5 18h17M7 6h8'),
  crook: p('M11 23V9C11 1 21 1 20 8c-1 4-5 3-5 0', 'none', 'stroke-width="6"') + p('M11 23V9C11 1 21 1 20 8c-1 4-5 3-5 0', 'none', 'stroke="#c98e62" stroke-width="2.600"'),
  popgun: p('M1 7h16v6H11l-2 8H4l2-8H1z', RED) + p('M17 8h3v4h-3', GREY) + o(22, 4, 1.500, MOSS) + p('M11 13c0 3-1 4-2 4'),
  basket: p('M4 11C5-1 19-1 20 11') + p('M2 11h20l-3 11H5z', WOOD) + p('M4 16h16M9 11l1 11M15 11l-1 11', 'none', 'stroke-width="1.600"') + o(8, 9, 2.500, '#d6428f') + o(15, 9, 2.500, '#ffd62e'),
  twins: p('M12 2C8 4 7 6 7 9M12 2c4 2 5 4 5 7') + o(7, 15, 5.500, GOLD) + o(17, 15, 5.500, GOLD) + p('M4 16h6M14 16h6') + dot(7, 18.500, 1.100) + dot(17, 18.500, 1.100),
  comb: p('M3 6c6-4 12-4 18 0v5H3z', PLUM) + p('M4 11v9M8 11v10M12 11v10M16 11v10M20 11v9'),
  blanket: p('M2 6c7-4 13 3 20-1v14c-7 4-13-3-20 1z', RED) + p('M2 9c7-4 13 3 20-1M2 15c7-4 13 3 20-1M7 5v13M12 6v13M17 6v14', 'none', 'stroke="#fff" stroke-width="1.800"') + p('M2 6c7-4 13 3 20-1v14c-7 4-13-3-20 1z'),
  // 자원
  wool: p(PUFF, WOOL) + p('M9 13c0-3 5-3 4 0'),
  // 간식: 고구마, 감자, 옥수수. snack은 아무 간식이나
  snack0: yam,
  snack1: spud,
  snack2: cob,
  snack: p('M3.500 7.500h17L19 22.500H5z', WOOL) + p('M3.500 7.500L5 2.500l3.500 3L12 1.500l3.500 4 3.500-3 1.500 5z', RED) + p('M9.500 13c0-3.500 5-3 4.800 0 0 1.800-2.300 1.800-2.300 3.300') + dot(12, 19.300, 1.3),
  food: p('M10 14.500C4.500 9 8.500 1.500 15 1.500s10 6.500 5.500 11c-3 3-6.500 4-10.500 2z', '#e8574a') + p('M10 14.500l-4 4c-2-1-4.200 0-4.200 2s2.200 2.200 3.200 1.200c0 2 2.200 2.200 3.200 1.200s1-2.200 0-3.200l4-4z', WOOL) + mark('M14.500 5.500c2-.8 4 .4 4 2.500', '#9c2219'),
  bell: p('M4 17c3-2 2-11 8-12 6 1 5 10 8 12z', GOLD) + p('M12 2v3M10 20.500h4'),
  hay: p('M4 22c0-7 2-9 5-11L5 3l4 2 3-3 3 3 4-2-4 8c3 2 5 4 5 11z', GOLD) + p('M8 11h8', 'none', 'stroke="#e8303a"') + p('M9 21l1-5M15 21l-1-5'),
  power: p('M3 21C2 10 8 3 21 2c-1 6-3 8-7 9 4 0 4 0 4 0-2 7-8 10-15 10z', EMBER),
  hp: p('M12 21C3 14 2 9 4 6c3-4 7-1 8 1 1-2 5-5 8-1 2 3 1 8-8 15z', RED),
  /** 양 카드의 노란 별, 맞았을 때의 폭발 */
  pow: p('M12 1.800c1.800 2.400 3 3 5.400 2.400 0 2.400 1.200 3.600 4.200 4.200-1.800 2.400-1.800 4.200 0 6.600-3 .6-4.200 1.800-4.200 4.800-2.400-.6-4.200 0-5.400 2.400-1.800-2.400-3.600-3-6-2.400 0-3-1.200-4.200-3.600-4.800 1.200-2.400 1.200-4.200-.6-6.600 3-.6 4.200-1.800 4.200-4.200 2.400.6 4.200 0 6-2.400z', '#ffc23d'),
  dmg: p(spikes(8, 11.300, 6.200), RED) + p(spikes(6, 5, 2.600), '#fff', 'stroke="none"'),
  lantern: p('M8 8V5h8v3M12 1.500V5') + p('M7 8h10l2 13H5z', GOLD) + p('M12 11c2 2 2 3 2 4a2 2 0 0 1-4 0c0-1 0-2 2-4z', EMBER),
};
export type IconId = SigilId | NodeKind | ItemId | RelicId | 'snack' | `snack${0 | 1 | 2}` | 'food' | 'wool' | 'bell' | 'hay' | 'power' | 'hp' | 'pow' | 'dmg' | 'lantern' | 'recruit';
export const icon = (id: IconId, cls = ''): string => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[id] ?? ''}</svg>`;

/** 설명 글의 {pow+1}, {hp+2}, {dmg2}, {draw1}, {s0+1} 같은 표시를 아이콘과 수치로 바꾼다. 수치가 없으면 아이콘만 */
const MARK: Record<string, { id: IconId; word: string; say?: (n: string) => string }> = {
  pow: { id: 'pow', word: '힘' }, hp: { id: 'hp', word: '체력' }, dmg: { id: 'dmg', word: '피해', say: n => `피해 ${n}` }, draw: { id: 'recruit', word: '뽑기', say: n => `${n === '1' ? '한' : '두'} 마리 뽑기` },
  s0: { id: 'snack0', word: '고구마' }, s1: { id: 'snack1', word: '감자' }, s2: { id: 'snack2', word: '옥수수' },
};
export const rich = (s: string): string => s.replace(/\{(pow|hp|dmg|draw|s\d)([+-]?\d*)\}/g, (_, k: string, n: string) => { const m = MARK[k]; return `<span class="k k-${k}"><span class="sr">${m.say ? '' : m.word}</span>${icon(m.id)}${n ? `<b>${m.say ? m.say(n) : n.replace('-', '−')}</b>` : ''}</span>`; });

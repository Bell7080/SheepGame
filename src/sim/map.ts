// 지역 지도 한 장. 길을 긋고(trails), 갈림길마다 고를 것이 서로 다르도록 칸의 종류를 정한다(fill).
import type { Rng } from './rng';
import type { MapNode, NodeKind } from './types';

/** 지도의 크기: 세로 줄 수(보스 빼고), 가로 자리, 아래에서 위로 긋는 길의 수 */
export const ROWS = 13, COLS = 7;
const TRAILS = 6;
/** 길이 하나뿐인 칸에 옆길을 하나 더 낼 확률 */
const SIDEWAY = 0.45;
/** 어느 길로 가도 보스 전에 만나는 유물(배낭이나 사나운 리더)의 최소 횟수, 한 길에서 만나는 평균의 상한. 출발할 때 받는 하나는 따로다 */
const MIN_RELICS = 3, AVG_RELICS = 3.6;
/** 어느 길로 가도 보스 전에 치르는 전투의 최소 횟수, 쉬지 않고 이어지는 전투의 최대 횟수 */
const MIN_FIGHTS = 6, MAX_STREAK = 3;
/** 사나운 리더는 어느 길로 가도 이 줄까지 한 번, 그 뒤로 한 번이나 두 번 만난다. 그래서 적어도 두 번은 싸운다(응태) */
const HALF = 6;
/** 한 지도에 있어야 할 칸의 수 [최소, 최대]. 보스 앞줄은 세지 않는다 */
const COUNT: Partial<Record<NodeKind, readonly [number, number]>> = { fire: [3, 6], shop: [3, 5], mystery: [7, 12] };
/** 길 위에서 바로 이어 나오지 않는 칸 */
const APART: readonly NodeKind[] = ['elite', 'fire', 'shop', 'gift'];
/** 길의 성격. 지도를 세 토막으로 나누고, 토막마다 왼쪽·가운데·오른쪽에 하나씩 섞어 맡긴다 */
const MOODS: readonly NodeKind[] = ['elite', 'shop', 'mystery'];
/** 칸을 고쳐 보는 횟수 */
const TRIES = 4000;

/** 그 줄에 나올 수 있는 칸. 여러 번 적은 것은 그만큼 자주 고른다 */
function kindsAt(row: number): readonly NodeKind[] {
  if (row === 0) return ['battle'];
  if (row === ROWS - 1) return ['fire', 'shop'];
  const out: NodeKind[] = ['battle', 'battle', 'mystery'];
  if (row >= 2 && row < ROWS - 2) out.push('fire');
  if (row >= 2) out.push('gift');
  if (row >= 3) out.push('elite');
  if (row >= 4) out.push('shop');
  return out;
}
const fights = (k: NodeKind): boolean => k === 'battle' || k === 'elite', relic = (k: NodeKind): boolean => k === 'gift' || k === 'elite';

/** 지도의 나쁜 점을 더한 값. 작을수록 고르는 재미가 있다 */
function flaws(map: readonly MapNode[], mood: (n: MapNode) => NodeKind): number {
  let bad = 0; const least: number[] = [], bags: number[] = [], mean: number[] = [], miss: [number[], number[]] = [[], []], most: [number[], number[]] = [[], []], sells: boolean[] = [], run: number[] = Array(map.length).fill(0), count: Partial<Record<NodeKind, number>> = {};
  for (const n of map) { // 아래 줄부터
    if (n.kind === 'boss') continue;
    if (n.row < ROWS - 1) count[n.kind] = (count[n.kind] ?? 0) + 1;
    if (n.kind === mood(n)) bad -= 1.5;
    run[n.id] = fights(n.kind) ? run[n.id] + 1 : 0; if (run[n.id] > MAX_STREAK) bad += 12;
    const ups = n.next.map(i => map[i].kind);
    n.next.forEach((i, a) => {
      run[i] = Math.max(run[i], run[n.id]);
      if (ups[a] === n.kind) bad += APART.includes(n.kind) ? 20 : n.kind === 'mystery' ? 3 : 0;
      for (let b = 0; b < a; b++) if (ups[a] === ups[b]) bad += 10; // 갈림길의 두 칸이 같다
    });
    if (n.row === ROWS - 2 && !ups.includes('fire')) bad += 12; // 보스 앞에서 쉴 수 있다
  }
  for (let i = map.length - 1; i >= 0; i--) { // 위 줄부터
    const n = map[i]; least[i] = (fights(n.kind) ? 1 : 0) + (n.next.length ? Math.min(...n.next.map(u => least[u])) : 0); sells[i] = n.kind === 'shop' && n.row < ROWS - 1 || n.next.some(u => sells[u]);
    for (const h of [0, 1] as const) { // 앞 절반, 뒤 절반에서 사나운 리더를 못 만날 확률과 가장 많이 만나는 수
      const hard = n.kind === 'elite' && Number(n.row > HALF) === h, ups = n.next;
      miss[h][i] = hard ? 0 : ups.length ? ups.reduce((k, u) => k + miss[h][u], 0) / ups.length : 1; most[h][i] = Number(hard) + Math.max(0, ...ups.map(u => most[h][u]));
      if (n.row === 0) bad += (miss[h][i] > 0 ? 40 : 0) + miss[h][i] * 90 + Math.max(0, most[h][i] - 1 - h) * 25;
    }
    const bag = Number(relic(n.kind)), ways = n.next; bags[i] = bag + (ways.length ? Math.min(...ways.map(u => bags[u])) : 0); mean[i] = bag + (ways.length ? ways.reduce((k, u) => k + mean[u], 0) / ways.length : 0);
    if (n.row === 0) bad += Math.max(0, MIN_RELICS - bags[i]) * 40 + Math.max(0, mean[i] - AVG_RELICS) * 30;
    if (n.row === 0) bad += Math.max(0, MIN_FIGHTS - least[i]) * 60 + (sells[i] ? 0 : 40);
  }
  for (const [k, [low, high]] of Object.entries(COUNT) as [NodeKind, readonly [number, number]][]) { const c = count[k] ?? 0; bad += Math.max(0, low - c, c - high) * 6; }
  return bad;
}

/** 무작위로 채운 뒤 한 칸씩 바꿔 보며 나쁜 점을 줄인다. 처음에는 나빠지는 변화도 가끔 받아들인다 */
function fill(map: MapNode[], rng: Rng): void {
  const moods = [0, 1, 2].map(() => rng.shuffle([...MOODS])), mood = (n: MapNode): NodeKind => moods[Math.min(2, Math.floor(n.row / 5))][Math.min(2, Math.floor(n.x * 3))];
  for (const n of map) if (n.kind !== 'boss') n.kind = rng.pick(kindsAt(n.row));
  const free = map.filter(n => n.kind !== 'boss' && n.row > 0); let now = flaws(map, mood);
  for (let t = 0; t < TRIES; t++) {
    const n = rng.pick(free), was = n.kind; n.kind = rng.pick(kindsAt(n.row)); if (n.kind === was) continue;
    const next = flaws(map, mood), heat = 6 * (1 - t / TRIES) ** 2;
    if (next <= now || rng.next() < Math.exp((now - next) / Math.max(heat, 0.01))) now = next; else n.kind = was;
  }
}

/** 아래에서 위로 여러 길을 긋는다. 길은 만나고 갈라지지만 서로 가로지르지 않는다 */
function trails(rng: Rng): MapNode[] {
  const grid: (MapNode | undefined)[][] = Array.from({ length: ROWS }, () => []), all: MapNode[] = [];
  const at = (row: number, col: number): MapNode => { let n = grid[row][col]; if (!n) { n = grid[row][col] = { id: 0, row, x: (col + 0.5 + (rng.next() - 0.5) * 0.34) / COLS, kind: 'battle', next: [] }; all.push(n); } return n; };
  const ups = new Map<MapNode, MapNode[]>(), link = (a: MapNode, b: MapNode) => { const u = ups.get(a) ?? []; if (!u.includes(b)) u.push(b); ups.set(a, u); };
  const crosses = (row: number, col: number, to: number): boolean => { const side = grid[row][to]; return to !== col && !!side && (ups.get(side) ?? []).some(u => u === grid[row + 1][col]); };
  // 들머리는 왼쪽, 가운데, 오른쪽에 고루 벌린다
  const starts = [0, 2, 4, 6].map(c => Math.min(COLS - 1, c + rng.int(2)));
  for (let t = 0; t < TRAILS; t++) {
    let col = starts[t % starts.length];
    for (let row = 0; row < ROWS - 1; row++) {
      const here = at(row, col);
      // 아직 빈 자리로 갈 마음이 더 크다. 길이 가운데로 몰리지 않고 지도를 넓게 쓴다
      const to = rng.pick([col - 1, col, col + 1].filter(c => c >= 0 && c < COLS && !crosses(row, col, c)).flatMap(c => (grid[row + 1][c] ? [c] : [c, c, c])));
      link(here, at(row + 1, to)); col = to;
    }
  }
  // 외길에는 옆길을 더 내서 고를 일을 늘린다
  for (let row = 0; row < ROWS - 1; row++) for (let col = 0; col < COLS; col++) {
    const n = grid[row][col]; if (!n || ups.get(n)!.length > 1 || rng.next() >= SIDEWAY) continue;
    const side = [col - 1, col, col + 1].filter(c => grid[row + 1][c] && !ups.get(n)!.includes(grid[row + 1][c]!) && !crosses(row, col, c)); if (side.length) link(n, grid[row + 1][rng.pick(side)]!);
  }
  const boss: MapNode = { id: 0, row: ROWS, x: 0.5, kind: 'boss', next: [] };
  for (const n of all) if (n.row === ROWS - 1) link(n, boss);
  all.sort((a, b) => a.row - b.row || a.x - b.x); all.push(boss); all.forEach((n, i) => { n.id = i; });
  for (const [a, u] of ups) a.next = u.map(b => b.id).sort((x, y) => x - y);
  return all;
}

/** 어느 길로 가도 사나운 리더, 전투, 유물을 정한 만큼 만나는지 */
function fair(map: readonly MapNode[]): boolean {
  const least = (n: MapNode, ok: (n: MapNode) => boolean): number => (ok(n) ? 1 : 0) + (n.next.length ? Math.min(...n.next.map(i => least(map[i], ok))) : 0);
  return map.filter(n => n.row === 0).every(n => least(n, m => m.kind === 'elite' && m.row <= HALF) > 0 && least(n, m => m.kind === 'elite' && m.row > HALF) > 0 && least(n, m => fights(m.kind)) >= MIN_FIGHTS && least(n, m => relic(m.kind)) >= MIN_RELICS);
}
export function drawMap(rng: Rng): MapNode[] { for (let k = 0; ; k++) { const map = trails(rng); fill(map, rng); if (k > 50 || fair(map)) return map; } }
/** 자주 나오는 얼굴(main)과 가끔 나오는 얼굴(guest) */
export interface Cast { main: readonly string[]; guest: readonly string[] }
/** 칸마다 기다리는 리더. 보통 전투는 main에서 고르고, 이웃한 줄과 갈림길의 옆 칸이 모두 겹칠 때만 guest가 온다.
 *  사나운 리더는 앞 절반에 main의 첫째, 뒤 절반의 마지막에 둘째가 온다. 그 사이와, 오는 길에 이미 만났을 수 있을 때는 guest */
export function seat(map: readonly MapNode[], rng: Rng, foes: Cast, elites: Cast): void {
  const seen = new Map<string, number>(), met = new Map<number, Set<string>>(), count = (id: string): number => seen.get(id) ?? 0;
  for (const n of map) {
    const below = map.filter(b => b.next.includes(n.id)), past = new Set(below.flatMap(b => [...met.get(b.id)!])); met.set(n.id, past);
    if (n.kind === 'elite') {
      const last = (m: MapNode): boolean => m.next.every(i => map[i].kind !== 'elite' && last(map[i]));
      const lead = n.row > HALF && !last(n) ? '' : elites.main[n.row <= HALF ? 0 : elites.main.length - 1], all = [...elites.main.filter(id => id !== lead), ...elites.guest];
      n.foe = lead && !past.has(lead) ? lead : rng.shuffle(lead ? all : [...elites.guest]).sort((a, b) => Number(past.has(a)) - Number(past.has(b)) || count(a) - count(b))[0]; past.add(n.foe);
    } else if (n.kind === 'battle' || n.kind === 'mystery') {
      const near = new Set(below.flatMap(b => [b.foe, ...b.next.map(i => map[i].foe)])), cost = (id: string): number => (near.has(id) ? 100 : 0) + (foes.guest.includes(id) ? 50 : 0) + count(id);
      n.foe = rng.shuffle([...foes.main, ...foes.guest]).sort((a, b) => cost(a) - cost(b))[0];
    } else continue;
    seen.set(n.foe, count(n.foe) + 1);
  }
}

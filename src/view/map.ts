// 지도 화면. 갈 칸을 고르면 양 떼가 길을 따라 걸어간 뒤 그 번호를 돌려준다.
import { ROWS } from '../sim/map';
import type { Run } from '../sim/run';
import type { NodeKind } from '../sim/types';
import { LEADERS, REGIONS } from '../sim/leaders';
import { piece, plump } from '../art/portraits';
import { anim, button, clock, el, tip, wait } from './dom';
import { LOST, WON, AGAIN, ENTER, mapLine, pick } from './lines';
import type { Stage } from './stage';

/** 칸 그림과 지도 위의 크기. 테두리 없이 그림만 놓는다. 도시락은 미지였던 칸이다 */
const ICON: Record<NodeKind, string> = { battle: 'n_battle', elite: 'n_elite', boss: 'n_boss', fire: 'n_fire', shop: 'n_shop', mystery: 'n_mystery', feast: 'n_mystery', gift: '' };
const BIG: Partial<Record<NodeKind, number>> = { battle: 68, elite: 90, boss: 170, mystery: 52 };
export const NODE: Record<NodeKind, { name: string; text: string }> = {
  battle: { name: '적 리더', text: '한판 붙는다.' }, elite: { name: '사나운 리더', text: '더 세다. 이기면 유물.' }, boss: { name: '우두머리', text: '이 지역의 주인.' },
  fire: { name: '모닥불', text: '쉬거나, 양을 먹인다.' }, feast: { name: '버려진 도시락', text: '양 한 마리를 먹인다.' },
  shop: { name: '퀵 보따리상', text: '짚으로 물건을 산다.' }, gift: { name: '버려진 배낭', text: '유물을 하나 줍는다.' },
  mystery: { name: '미지', text: '가 봐야 안다.' },
};
/** 배낭 낙서. 다른 칸 그림처럼 흔들리는 검은 선에 색은 하나만 쓴다 */
const BAG = '<path d="M27 25C26 4 63 2 64 24" fill="none" stroke-width="7"/><path d="M19 38C22 17 70 15 74 37c4 14 6 34 3 48-14 6-47 7-61 1-4-13-1-33 3-48z" fill="#fffaf2"/><path d="M18 40c-2 15 9 22 29 22 21 0 31-9 28-24-4-22-52-21-57 2z" fill="#f0913a"/><path d="M29 66c9 3 27 3 36-1l1 17c-10 4-28 4-36 1z" fill="#fffaf2"/><path d="M41 54l12-1 1 15-12 1z" fill="#ffd23f"/><path d="M16 60c-9 2-10 17-2 20M79 58c9 2 10 17 1 21" fill="none"/>';
const mark = (k: NodeKind, w: number): Element => k !== 'gift' ? piece(ICON[k], w) : el('i', 'piece bag', `<svg viewBox="0 0 94 94" width="${w}" height="${w}" stroke="#1c1418" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${BAG}</svg>`);
/** 지도 종이의 크기. 화면보다 길어서 위아래로 굴려 본다 */
const W = 1280, STEP = 142, H = STEP * (ROWS - 1) + 480, VIEW = 720;
/** 칸이 놓이는 가로 범위. 왼쪽은 배차 담당 양과 길잡이의 자리다 */
const LEFT = 372, RIGHT = 1236;
const DECO = [['p_tree1', 'p_flower', 'p_bush', 'p_grass', 'p_grass', 'p_flower'], ['p_tree2', 'p_tree2_far', 'p_shroom', 'p_tree2', 'p_bush', 'p_shroom'], ['p_rock0', 'p_tree2_far', 'p_rock1', 'p_tree2_far', 'p_rock0', 'p_grass']];
const SIZE: Record<string, number> = { p_tree1: 62, p_tree2: 56, p_tree2_far: 50, p_bush: 48, p_flower: 24, p_grass: 26, p_shroom: 26, p_rock0: 42, p_rock1: 50 };

/** 한 판 동안 화면이 기억하는 것: 지나온 칸, 지난번 전투 수 */
interface Memo { region: number; trail: number[]; fights: number }
const memos = new WeakMap<Run, Memo>();
type Pt = { x: number; y: number };

export async function showMap(st: Stage, run: Run): Promise<number> {
  const old = memos.get(run), fresh = old?.region !== run.region, memo: Memo = { region: run.region, trail: fresh ? [] : old.trail, fights: run.fights };
  memos.set(run, memo);
  const s = await st.swap('map'); st.region(run.region); st.hud(run);
  st.mood(run.hp <= run.maxHp * 0.35 ? 'shock' : fresh ? 'kind' : 'calm');
  st.say(''); // 앞 장면에서 하던 말이 장 제목과 겹치지 않게
  if (fresh) await st.chapter(run.trip > 1 ? `${run.trip}번째 배달` : '오늘의 배달', REGIONS[run.region].name);
  const boss = run.open.length === 1 && run.map[run.open[0]].kind === 'boss';
  st.say(fresh ? run.trip > 1 ? pick(AGAIN) : ENTER : run.hp <= run.maxHp * 0.35 && !boss ? pick(LOST) : old && run.fights > old.fights ? pick(WON) : boss ? `이 앞은 ${LEADERS[REGIONS[run.region].boss].name}네 구역이에요. 거기만 넘으면 고객님 댁이요.` : mapLine());

  const pos = new Map<number, Pt>();
  for (const n of run.map) pos.set(n.id, { x: n.kind === 'boss' ? (LEFT + RIGHT) / 2 : LEFT + n.x * (RIGHT - LEFT), y: n.kind === 'boss' ? 168 : H - 150 - n.row * STEP + ((n.id * 37) % 37) - 18 });
  const start: Pt = { x: (LEFT + RIGHT) / 2, y: H - 34 }, curve = (a: Pt, b: Pt) => { const m = (a.y + b.y) / 2; return `M${a.x},${a.y} C${a.x},${m} ${b.x},${m} ${b.x},${b.y}`; };
  const view = el('div', 'mapview'), sheet = el('div', 'mapsheet'), passed = run.at < 0 ? -1 : run.map[run.at].row;
  const edge = (from: number, to: number, a: Pt, b: Pt) => { const walked = memo.trail.includes(to) && (from < 0 || memo.trail[memo.trail.indexOf(to) - 1] === from); return `<path data-to="${to}" class="${walked ? 'walked' : from === run.at ? 'open' : run.map[to].row <= passed ? 'gone' : ''}" data-from="${from}" d="${curve(a, b)}"/>`; };
  const edges = run.map.filter(n => n.row === 0).map(n => edge(-1, n.id, start, pos.get(n.id)!)).join('') + run.map.flatMap(a => a.next.map(n => edge(a.id, n, pos.get(a.id)!, pos.get(n)!))).join('');
  sheet.style.height = H + 'px'; sheet.append(ground(run.region)); sheet.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 ${W} ${H}">${edges}</svg>`); view.append(sheet); s.append(view, el('div', 'mapside'), legend(sheet));
  scatter(sheet, run, [...pos.values(), start], [...sheet.querySelectorAll('path')]);
  const night = el('div', 'mapnight'); sheet.append(night);

  const here = run.at < 0 ? start : pos.get(run.at)!, flock = new Flock(run, sheet, night); flock.stand(here);
  const look = (y: number) => Math.max(0, Math.min(H - VIEW, y - VIEW * 0.62)); view.scrollTop = look(here.y); dragScroll(view);
  return new Promise(done => {
    for (const n of run.map) {
      const open = run.open.includes(n.id), p = pos.get(n.id)!, info = NODE[n.kind] ?? { name: '낯선 곳', text: '' };
      const b = button('', `node n-${n.kind}`, () => void go(n.id));
      b.disabled = !open; b.classList.toggle('open', open); b.classList.toggle('past', n.row <= passed && n.id !== run.at); b.classList.toggle('been', memo.trail.includes(n.id)); b.classList.toggle('here', n.id === run.at);
      b.style.left = p.x + 'px'; b.style.top = p.y + 'px';
      b.append(mark(n.kind, BIG[n.kind] ?? 70));
      // 누가 기다리는지는 들어가 봐야 안다(응태)
      b.dataset.kind = n.kind; b.dataset.tip = tip(info.name, info.text); b.setAttribute('aria-label', info.name);
      sheet.append(b);
    }
    // 새 지역에서는 우두머리를 보여 주고 제자리로 돌아온다(응태)
    if (fresh && clock.speed) void tour(view, look(here.y), sheet.querySelector<HTMLElement>('.n-boss')!);
    let gone = false;
    const go = async (id: number): Promise<void> => {
      if (gone) return; gone = true; memo.trail.push(id); st.say('');
      sheet.querySelectorAll<HTMLButtonElement>('.node').forEach(b => { b.disabled = true; b.classList.remove('open'); });
      const path = [...sheet.querySelectorAll('path')].find(p => p.dataset.to === String(id) && p.dataset.from === String(run.at)); path?.setAttribute('class', 'walked');
      if (path) { const y = pos.get(id)!.y; if (clock.speed) glide(view, view.scrollTop, look(y), 900 / clock.speed); await flock.walk(path); } done(id);
    };
  });
}

/** 내 자리에서 우두머리까지 올라가 잠깐 비추고 돌아온다. 누르면 바로 돌아오고, 굴리면 그 자리에서 멈춘다 */
async function tour(view: HTMLElement, home: number, boss: HTMLElement): Promise<void> {
  let how: '' | 'skip' | 'stop' = ''; const skip = () => { how ||= 'skip'; }, stop = () => { how ||= 'stop'; }, pause = async (ms: number) => { for (let t = 0; t < ms && !how; t += 50) await wait(50); };
  view.addEventListener('pointerdown', skip, { once: true }); view.addEventListener('wheel', stop, { once: true, passive: true });
  await pause(500); if (!how) { glide(view, home, 0, 1700 / clock.speed); await pause(1700); }
  if (!how) { boss.classList.add('shown'); await pause(1300); boss.classList.remove('shown'); }
  view.removeEventListener('pointerdown', skip); view.removeEventListener('wheel', stop);
  if ((how as string) !== 'stop' && view.isConnected) glide(view, view.scrollTop, home, (how ? 380 : 1500) / clock.speed);
}
/** 종이를 부드럽게 굴린다. 손으로 굴리면 멈춘다 */
function glide(view: HTMLElement, from: number, to: number, ms: number): void {
  let stop = false; const t0 = performance.now(), off = () => { stop = true; }; view.addEventListener('wheel', off, { once: true, passive: true }); view.addEventListener('pointerdown', off, { once: true }); view.scrollTop = from;
  const step = (t: number) => { if (stop || !view.isConnected) return; const k = Math.max(0, Math.min(1, (t - t0) / ms)); view.scrollTop = from + (to - from) * k * k * (3 - 2 * k); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
/** 마우스로 종이를 끌어 굴린다. 끈 뒤에 떼는 누름은 칸 고르기로 치지 않는다 */
function dragScroll(view: HTMLElement): void {
  let y0 = 0, top = 0, on = false, moved = false;
  view.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; on = true; moved = false; y0 = e.clientY; top = view.scrollTop; });
  view.addEventListener('pointermove', e => { if (!on) return; if (!e.buttons) { on = false; return; } const d = (e.clientY - y0) * VIEW / view.getBoundingClientRect().height; if (Math.abs(d) > 6) moved = true; if (moved) view.scrollTop = top - d; });
  view.addEventListener('click', e => { on = false; if (moved) { moved = false; e.stopPropagation(); e.preventDefault(); } }, true);
}
/** 칸 그림의 뜻. 올리면 지도에서 같은 칸이 빛난다 */
function legend(sheet: HTMLElement): HTMLElement {
  const o = el('div', 'legend', '');
  for (const k of ['battle', 'elite', 'gift', 'fire', 'shop', 'mystery'] as const) {
    const row = el('div', `key n-${k}`, `<i></i><span>${NODE[k].name}</span>`); row.querySelector('i')!.append(mark(k, k === 'mystery' ? 28 : 38)); row.dataset.tip = tip(NODE[k].name, NODE[k].text);
    const lit = (on: boolean) => sheet.querySelectorAll<HTMLElement>(`.node[data-kind=${k}]`).forEach(n => n.classList.toggle('lit', on)); row.addEventListener('pointerenter', () => lit(true)); row.addEventListener('pointerleave', () => lit(false)); o.append(row);
  }
  return o;
}

/** 별빛 등을 든 맨 앞 양과 뒤따르는 내 양들 */
class Flock {
  private readonly all: HTMLElement[];
  constructor(run: Run, sheet: HTMLElement, private readonly night: HTMLElement) {
    this.all = [null, ...run.deck.slice(0, 3)].map((c, i) => { const e = el('div', i ? 'walker' : 'walker lead'); e.append(c ? plump(c.id, c.fed) : piece('h_lantern', 26)); sheet.append(e); return e; });
  }
  private set(e: HTMLElement, p: Pt): void { e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; }
  private glow(p: Pt): void { this.night.style.setProperty('--x', p.x + 'px'); this.night.style.setProperty('--y', p.y + 'px'); }
  stand(p: Pt): void { [[31, -16], [7, -8], [-17, 0], [-4, 13]].forEach(([x, y], i) => this.all[i] && this.set(this.all[i], { x: p.x + x, y: p.y + y })); this.glow(p); }
  async walk(path: SVGPathElement): Promise<void> {
    if (!clock.speed) return;
    const len = path.getTotalLength(), ms = 950 / clock.speed, t0 = performance.now(); this.all.forEach(e => e.classList.add('walking'));
    await new Promise<void>(done => {
      const step = (t: number) => {
        const k = Math.max(0, Math.min(1, (t - t0) / ms)), at = (k * k * (3 - 2 * k)) * (len + 20);
        this.all.forEach((e, i) => { const p = path.getPointAtLength(Math.max(0, at - i * 24)); this.set(e, { x: p.x + 14 - i * 5, y: p.y - 6 }); if (!i) this.glow(p); });
        if (k < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    });
    await anim(this.all[1] ?? this.all[0], [{ transform: 'translate(-50%,-100%)' }, { transform: 'translate(-50%,-130%)' }, { transform: 'translate(-50%,-100%)' }], 160);
  }
}
const rand = (seed: number): (() => number) => { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; };

/** 길과 칸을 피해 나무와 꽃을 심는다. 같은 판에서는 늘 같은 자리다. */
function scatter(sheet: HTMLElement, run: Run, spots: Pt[], paths: SVGPathElement[]): void {
  const r = rand(run.seed * 7 + run.region * 101 + 3), keep: (Pt & { r: number })[] = spots.map(p => ({ ...p, r: 66 }));
  for (const p of paths) { const n = p.getTotalLength(); for (let d = 0; d <= n; d += 16) { const q = p.getPointAtLength(d); keep.push({ x: q.x, y: q.y, r: 21 }); } }
  const list: { name: string; w: number; x: number; y: number }[] = [];
  for (let i = 0; i < 2600 && list.length < 170; i++) {
    const name = DECO[run.region][Math.floor(r() * 6)], w = SIZE[name] * (0.82 + r() * 0.36), x = 34 + r() * (W - 68), y = 34 + r() * (H - 60);
    if (keep.some(k => Math.hypot(k.x - x, (k.y - y) * 1.15) < k.r + w * 0.44)) continue;
    keep.push({ x, y, r: w * 0.4 }); list.push({ name, w, x, y });
  }
  for (const d of list.sort((a, b) => a.y - b.y)) { const e = piece(d.name, d.w, d.x % 2 < 1); e.classList.add('deco'); e.style.left = d.x + 'px'; e.style.top = d.y + 'px'; sheet.append(e); }
}

/** 종이 위에 그린 땅: 초원의 개울, 숲의 안개, 고개의 봉우리 */
function ground(region: number): HTMLCanvasElement {
  const c = el('canvas', 'ground'), g = c.getContext('2d')!, r = rand(region * 977 + 5); c.width = W; c.height = H;
  const [base, blob, line] = [['#f3dfb8', '#dfe0a4', '#c4b47e'], ['#c9d3b8', '#a9bf9f', '#83987f'], ['#eceaf2', '#ffffff', '#b3b8d3']][region] ?? ['#f3dfb8', '#dfe0a4', '#c4b47e'];
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  g.fillStyle = blob; g.globalAlpha = 0.6; for (let i = 0; i < 110; i++) { g.beginPath(); g.ellipse(r() * W, r() * H, 70 + r() * 110, 34 + r() * 46, 0, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.lineCap = g.lineJoin = 'round';
  if (region < 2) {
    const river = () => { g.beginPath(); for (const y of [H * 0.24, H * 0.5, H * 0.77]) { g.moveTo(-20, y); g.bezierCurveTo(W * 0.22, y - 110, W * 0.37, y + 100, W * 0.58, y); g.bezierCurveTo(W * 0.72, y - 80, W * 0.87, y + 70, W + 20, y - 40); } };
    river(); g.strokeStyle = region ? '#7d9f9c' : '#8cbcc4'; g.lineWidth = 44; g.stroke(); river(); g.strokeStyle = region ? '#a3c2b9' : '#bfe3e0'; g.lineWidth = 32; g.stroke();
    g.strokeStyle = '#ffffff99'; g.lineWidth = 3; g.setLineDash([16, 30]); river(); g.stroke(); g.setLineDash([]);
  } else for (let i = 0; i < 14; i++) {
    const x = (i % 2 ? W - 40 : 40) + r() * 50 - 25, y = 130 + i * (H - 150) / 13, h = 74 + r() * 34, w = h * 0.9;
    g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.3, y - h * 0.7, x, y - h); g.quadraticCurveTo(x + w * 0.35, y - h * 0.6, x + w, y); g.closePath(); g.fillStyle = '#c3c8e0'; g.fill();
    g.beginPath(); g.moveTo(x - w * 0.34, y - h * 0.62); g.quadraticCurveTo(x - 8, y - h * 0.95, x, y - h); g.quadraticCurveTo(x + 12, y - h * 0.9, x + w * 0.36, y - h * 0.58); g.lineTo(x + w * 0.12, y - h * 0.7); g.lineTo(x, y - h * 0.54); g.lineTo(x - w * 0.14, y - h * 0.7); g.closePath(); g.fillStyle = '#fff'; g.fill();
  }
  g.strokeStyle = line; g.globalAlpha = 0.55; g.lineWidth = 3; for (let i = 0; i < 190; i++) { const x = r() * W, y = r() * H, w = 12 + r() * 20; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - 9, x + w, y); g.stroke(); }
  return c;
}

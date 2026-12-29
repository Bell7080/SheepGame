// UI 그림(art-src/ui/parts, 배포에서는 ui/). 단추와 창의 틀은 styles/70-skin.css가 입히고, 여기서는 낱개 그림을 놓는다.
export const ui = (name: string): string => `ui/${name}.png`;
/** 그림 한 장. 높이는 비율대로 */
export function drawn(name: string, width: number, cls = 'prop'): HTMLImageElement { const i = new Image(width); i.src = ui(name); i.alt = ''; i.className = cls; i.draggable = false; return i; }
/** 처음 뜰 때 빈 틀이 보이지 않게 자주 쓰는 그림을 미리 받는다 */
export function preloadUi(): void {
  for (const n of ['btn-gold', 'btn-cream', 'btn-turn', 'btn-turn-red', 'btn-turn-off', 'bubble', 'bubble-wool', 'tail', 'tail-white', 'tray', 'round', 'sound', 'note', 'talk', 'name-tag', 'row', 'window', 'board', 'chip', 'chip-dark', 'card-window', 'name-0', 'name-1', 'name-2', 'tier-0', 'tier-1', 'tier-2', 'burst', 'slot', 'farm', 'gate-hole', 'gate-leaf-l', 'gate-leaf-r', 'gate-post-l', 'gate-post-r', 'wall', 'wool', 'die-0', 'die-1', 'die-2', 'die-3', 'die-plain', 'arch', 'arch-fill', 'sweet', 'push-open', 'push-shut', 'push-grin', 'push-stand']) new Image().src = ui(n);
}

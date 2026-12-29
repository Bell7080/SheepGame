// 캔버스 지키기. 브라우저의 그래픽 처리가 끊기면(메모리 부족, 드라이버 재시작) 캔버스에 그려 둔 그림이 모두 지워진다.
// 한 번만 그리는 캔버스는 여기를 거쳐 그려서, 돌아왔을 때 스스로 다시 그리게 한다.
export function keep(c: HTMLCanvasElement, paint: () => void): void { paint(); c.addEventListener('contextrestored', paint); }

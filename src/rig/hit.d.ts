export const HIT_TIME: number;
export const warmHit: (src?: string) => HTMLImageElement;
export const hitFrame: (c: CanvasRenderingContext2D, i: number, x: number, y: number, r: number, rot?: number, flip?: boolean) => void;
export const drawHit: (c: CanvasRenderingContext2D, x: number, y: number, r: number, k: number, rot?: number, flip?: boolean) => void;
export const hitBit: (c: CanvasRenderingContext2D, name: 'star' | 'puff' | 'drop', x: number, y: number, r: number, rot?: number) => void;

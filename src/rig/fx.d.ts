import type { Rig } from './engine.js';
export const ink: (c: CanvasRenderingContext2D, w: number, fill?: string) => void;
export const star: (c: CanvasRenderingContext2D, x: number, y: number, r: number, n: number, inn: number, rot: number, fill: string, w?: number) => void;
export const drawFx: (c: CanvasRenderingContext2D, rig: Rig, f: { k: string; t: number; d: number }, head: { x: number; y: number; r: number }) => void;

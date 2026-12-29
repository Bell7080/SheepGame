export type Pose = Record<string, number>;
export interface Key { t: number; e?: string; x?: string; hitAt?: number; p?: Pose }
export interface Act { keys: Key[]; loop?: [number, number]; look?: number; hold?: boolean }
export interface RigDef { name: string; face?: number; foot?: number[]; head?: { x: number; y: number; r: number }; view?: { x: number; y: number; h: number; w?: number }; acts: Record<string, Act> }
export interface Part { name: string; n: number; ix: number[]; uv: number[]; out: Float32Array }
export interface Meta { w: number; h: number; scale: number; aw: number; ah: number }
export const clamp: (v: number, a: number, b: number) => number;
export const lerp: (a: number, b: number, k: number) => number;
export const EASE: Record<string, (k: number) => number>;
export class Rig {
  constructor(def: RigDef, meta: Meta, from?: Rig);
  d: RigDef; act: string; at: number; pos: [number, number]; scale: number; flip: number; tint: number; warm: boolean;
  /** 몸 전체가 앞뒤로, 위로 나가는 정도. 게임에서는 칸이 움직이므로 줄여 쓴다 */
  reach?: number; jump?: number;
  /** 아래가 잘린 상반신 그림: 아래쪽을 바닥에 붙들어 잘린 자리가 들리지 않게 한다 */
  planted?: boolean;
  look: number[]; lookT: number[]; fx: { k: string; t: number; d: number }[]; M: Record<string, number[]>;
  play(act: string, force?: boolean): void; setExpr(name: string): void; update(dt: number): void; list(): Part[]; point(bone: string, x: number, y: number): [number, number];
}

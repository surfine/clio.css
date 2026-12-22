export type MorphEra = "system6" | "system7" | "drawingboard" | "platinum";
export type EraState = { era: MorphEra; morph: string | null; mix: number | null };
export const ERAS: MorphEra[];
export function smoothstep(t: number): number;
export function eraState(progress: number): EraState;
export function snapped(progress: number, detent?: number): number;
export function setEra(progress: number, el?: HTMLElement): EraState;
export function preload(href: string): Promise<void>;
export function tour(options?: { dwell?: number; travel?: number; onFrame?: (progress: number) => void }): () => void;

// kulepafta.js için tür bildirimi. Dosya Doruk'un paylaştığı hazır bileşenin kopyası (aslı paylas/web/tower-sheet.js).
// Kopyaya yalnızca iki küçük ek yapıldı: metinler dışarıdan başka dile çevrilebiliyor (say, describe).
export interface KuleGorunus { kind: string; title: string; z: number; bars: unknown[] }
export interface KuleSekil {
  state: { t: number };
  go(to: number): void;
  select(i: number): void;
  destroy(): void;
}
export function mount(
  root: HTMLElement,
  data: unknown,
  options?: { still?: boolean; say?: (s: string) => string; describe?: (v: KuleGorunus, kisa: boolean) => string },
): KuleSekil;

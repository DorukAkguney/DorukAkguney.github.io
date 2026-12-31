// Ortak küçük yardımcılar.
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (p: number) => 1 - Math.pow(1 - clamp(p), 3);

// Canvas'ı kutusuna ve ekran yoğunluğuna oturtur.
export function fit(cv: HTMLCanvasElement) {
  const D = Math.min(devicePixelRatio || 1, 2);
  const W = cv.clientWidth;
  const H = cv.clientHeight;
  if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) {
    cv.width = Math.round(W * D);
    cv.height = Math.round(H * D);
  }
  const c = cv.getContext('2d')!;
  c.setTransform(D, 0, 0, D, 0, 0);
  return { c, W, H, D };
}

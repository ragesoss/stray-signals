export const tau = 2 * Math.PI;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export function random(seed) {
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  next.fork = () => random(seed);
  return next;
}
export function noise(seed) {
  const rng = random(seed);
  const values = Float32Array.from({ length: 65536 }, () => rng() * 2 - 1);
  const sample = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y);
    x -= i;
    y -= j;
    const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y);
    const k = (i & 255) + 256 * j, right = ((i + 1) & 255) + 256 * j;
    return mix(
      mix(values[k & 65535], values[right & 65535], u),
      mix(values[(k + 256) & 65535], values[(right + 256) & 65535], u),
      v,
    );
  };
  // The lookup table never changes after construction.
  sample.fork = () => sample;
  return sample;
}

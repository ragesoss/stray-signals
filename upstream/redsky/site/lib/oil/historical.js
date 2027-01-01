// Sitting II at a6fb358. This policy has no optical knowledge of its canvas.
// Keep the order of the historical arithmetic for controlled paired experiments.
import { clamp } from '../base/math.js';
import { recipe } from './palette.js';
const well = (r, g, b) => ((r >> 5) * 64 + (g >> 5) * 8 + (b >> 5));
// Each seed follows its tangent over *adjacent* lattice sites. A break
// in the path, a new hue or an untouched interval forces a lift and a new dip.
export function historicalSweep(f, head, samples, dt, first) {
  const { speed, service, requireTransfer } = f.hand;
  const { w, h, visited, previous, path } = f;
  const { sites } = head;
  // The prepared ground has its own measured cost. In a continuing
  // painting no head can borrow time from the others or a future frame.
  let budget = first ? Infinity : head.credit + dt * speed;
  head.credit = 0;
  for (let m = 0; m < sites.length; m++) {
    const i = sites[head.cursor];
    head.cursor = (head.cursor + 1) % sites.length;
    if (visited[i]) continue;
    const p = i * 4, r = samples[p], g = samples[p + 1], b = samples[p + 2], angle = samples[p + 3];
    const delta = Math.abs(previous[p] - r) + Math.abs(previous[p + 1] - g) + Math.abs(previous[p + 2] - b);
    if (!first && delta < 3) continue;
    const flight = Math.hypot(i % w - head.end % w, Math.floor(i / w) - Math.floor(head.end / w));
    const overhead = flight + service * speed;
    if (budget < overhead + 1) {
      // Only unfinished work carries across frames. A resting brush
      // cannot bank minutes of idle time for an instantaneous repaint.
      head.credit = budget;
      head.cursor = (head.cursor + sites.length - 1) % sites.length;
      break;
    }
    budget -= overhead;
    f.air += flight;
    const before = f.distance;
    const pressure = first ? 1 : clamp((1 - Math.exp(-dt * 8)) * (.23 + delta * .016), .13, .91);
    const a = Math.PI * (angle / 255 - .5);
    const dx = Math.cos(a), dy = Math.sin(a), scale = Math.max(Math.abs(dx), Math.abs(dy));
    let length = 0, need = 0, last = i;
    for (let l = 0; l < path.length; l++) {
      const x = i % w + Math.round(l * dx / scale), y = Math.floor(i / w) + Math.round(l * dy / scale);
      if (x < 0 || y < 0 || x >= w || y >= h) break;
      const j = x + y * w, q = j * 4;
      if (visited[j]) break;
      if (l) {
        const gap = Math.abs(samples[q] - r) + Math.abs(samples[q + 1] - g) + Math.abs(samples[q + 2] - b);
        if (gap > 21) break;
        if (
          !first && Math.abs(previous[q] - samples[q]) + Math.abs(previous[q + 1] - samples[q + 1]) +
                Math.abs(previous[q + 2] - samples[q + 2]) < 3
        ) break;
      }
      const cost = l && j % w !== last % w && Math.floor(j / w) !== Math.floor(last / w) ? Math.SQRT2 : 1;
      if (cost > budget) break;
      budget -= cost;
      last = j;
      visited[j] = 1;
      path[length++] = j;
      need += Math.max(0, f.tooth[j] - f.mobile[j] + f.movable(j, pressure));
    }
    recipe(r, g, b, f.mix);
    f.dip(f.mix, need, .55, well(r, g, b));
    last = i;
    for (let l = 0; l < length; l++) {
      const j = path[l], q = j * 4;
      const cost = l && j % w !== last % w && Math.floor(j / w) !== Math.floor(last / w) ? Math.SQRT2 : 1;
      const moved = f.contact(
        j,
        angle,
        pressure,
        Math.max(0, f.tooth[j] - f.mobile[j] + f.movable(j, pressure)),
        cost,
      );
      if (!requireTransfer || moved) {
        previous[q] = samples[q];
        previous[q + 1] = samples[q + 1];
        previous[q + 2] = samples[q + 2];
      }
      last = j;
    }
    f.lift();
    head.end = last;
    const cost = (overhead + f.distance - before) / speed;
    if (first) head.preparation += cost;
    else head.spent += cost;
  }
}

import { Film, oil, stride, whiteDemand } from './paint.js';
import { clamp } from '../base/math.js';

// Studio estimates in palette order. Ratios relative to the historical 140 s.
// Oil demand is the volume of binder per pigment volume in fresh paint.
export const drying = [.68, 1.95, 1.15, .81, 1.8, .86, 1.3, 1.04];
export const demand = [whiteDemand, .92, .42, .61, .96, .58, .78, .64];

// The working surface. A layer is a local mobile mixture over an ordered diffuse backing.
// Temperature is a condition of the studio, in degrees Celsius.
const thermalFactor = (temperature) => 2 ** ((20 - temperature) / 12);

export class Oil extends Film {
  constructor(w, h, mode, budget, temperature = 19, prime = 0) {
    super(w, h, mode, budget, prime);
    this.temperature = temperature;
    this.thermal = thermalFactor(temperature);
    this.height = new Float32Array(this.n);
    this.rate = new Float64Array(this.n);
    this.lastSet = new Float64Array(this.n).fill(-Infinity);
    this.lastMove = new Float64Array(this.n).fill(-Infinity);
    this.initialFree = new Float64Array(this.n);
    this.elapsed = new Float64Array(this.n);
    this.resetRelief();
  }
  resetRelief() {
    this.height.set(this.dry);
    this.rate.fill(0);
    this.initialFree.fill(0);
    this.elapsed.fill(0);
    this.lastMove.fill(-Infinity);
    this.lastSet.fill(this.dry[0] > 0 ? 0 : -Infinity);
    this.drySpots = this.dry[0] > 0 ? this.n : 0;
  }
  clear() {
    super.clear();
    if (this.height) this.resetRelief();
  }
  setTemperature(temperature) {
    if (temperature === this.temperature) return;
    this.temperature = temperature;
    this.thermal = thermalFactor(temperature);
    for (let i = 0; i < this.n; i++) {
      if (this.mobile[i]) this.updateRate(i);
    }
  }
  // Height counts 50 μm coats including set material. The historical alpha clips.
  read(i) {
    super.read(i);
    if (!this.height) return;
    const h = this.mobile[i];
    this.height[i] = h + this.dry[i];
    if (h) this.updateRate(i);
    else this.anchor(i);
  }
  // Measure an uninterrupted rest from the mixture at its last change.
  anchor(i) {
    this.initialFree[i] = this.free[i];
    this.elapsed[i] = 0;
  }
  setFilm(i, k) {
    super.setFilm(i, k);
    this.anchor(i);
  }
  updateRate(i) {
    this.anchor(i);
    const h = this.mobile[i];
    let weight = 0;
    const k = i * stride;
    for (let j = 0; j < oil; j++) weight += this.mass[k + j] * drying[j];
    const binder = this.mass[k + oil];
    const pigment = h - binder;
    const time = 140 * this.thermal * (pigment > 1e-12 ? weight / pigment : 1) *
      (.5 + .5 * Math.sqrt(h)) * (.64 + binder / h);
    this.rate[i] = 1 / Math.max(1, time);
  }
  contact(i, angle, pressure, amount, travel = 1, tools) {
    const changed = super.contact(i, angle, pressure, amount, travel, tools);
    if (changed) this.lastMove[i] = this.time;
    return changed;
  }
  rest(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('Invalid film interval');
    this.time += dt;
    for (let i = 0; i < this.n; i++) if (this.mobile[i]) this.bindSite(i, dt);
  }
  // The caller has advanced the clock to the end of this interval.
  bindSite(i, dt) {
    this.elapsed[i] += dt;
    this.free[i] = this.initialFree[i] * Math.exp(-this.elapsed[i] * this.rate[i]);
    if (this.free[i] > .05 * this.mass[stride * i + oil]) return;
    if (!this.dry[i]) this.drySpots++;
    this.setFilm(i);
    this.lastSet[i] = this.time;
  }
  inspect(i) {
    if (!Number.isInteger(i) || i < 0 || i >= this.n) throw RangeError('Site outside canvas');
    return {
      heightMicrons: 50 * this.height[i],
      mobileNL: Array.from(this.mass.subarray(i * stride, (i + 1) * stride), (x) => 50 * x),
      setNL: Array.from(this.setMass.subarray(i * stride, (i + 1) * stride), (x) => 50 * x),
      freeOilNL: this.free[i] * 50,
      lastMove: Number.isFinite(this.lastMove[i]) ? this.lastMove[i] : null,
      lastSet: Number.isFinite(this.lastSet[i]) ? this.lastSet[i] : null,
      bindingSeconds: this.mobile[i] ? 1 / this.rate[i] : null,
    };
  }
}

// A physical reading and one oblique illumination of it. The hand can observe
// colour and local slope. No pigment arrays, target recipes or object identities.
export class Easel {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.face = new Uint8Array(4 * w * h);
    this.rake = new Float32Array(w * h);
  }
  observe(surface) {
    const { w } = this, a = surface.height;
    this.face.set(surface.color);
    for (let i = 0; i < a.length; i++) {
      const x = i % w;
      const dx = a[x === w - 1 ? i : i + 1] - a[x === 0 ? i : i - 1],
        dy = a[i + w >= a.length ? i : i + w] - a[i < w ? i : i - w];
      this.rake[i] = clamp((.6 * dx - .8 * dy) * .025, -1, 1);
      this.face[4 * i + 3] = 255;
    }
  }
}

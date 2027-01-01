import { historicalSweep } from './historical.js';
import { clamp, random } from '../base/math.js';
import { ground, layer, pigments, validStock } from './palette.js';
export { pigments, recipe, reflectance, validStock } from './palette.js';

// Volumes in one 50 µm coat on a 1 mm² site (0.05 µL). The last
// constituent is oil. Free oil is a subset of total oil, never extra volume.
export const oil = 8, stride = 9, capacity = 8;
export const whiteDemand = .44;
const names = [...Object.keys(pigments), 'linseed oil'];
const blank = () => new Float64Array(stride);
const decayTime = 140;
// The hand can distinguish transfers above this fraction of a coat.
const resolution = 1e-10;
// A bank of small brushes with local starting territories. Strokes may
// cross a territory edge. Travel is in mm, service time in seconds.
const span = 8;

export class Film {
  constructor(w, h, mode = 'B', budget, prime = 0) {
    if (!Number.isFinite(prime) || prime < 0) throw RangeError('Invalid priming thickness');
    this.prime = prime;
    this.w = w;
    this.h = h;
    this.n = w * h;
    this.mode = mode;
    this.hand = { speed: 250, service: .025, requireTransfer: false };
    const n = this.n;
    this.mass = new Float64Array(n * stride);
    this.setMass = new Float64Array(n * stride);
    this.free = new Float64Array(n);
    this.mobile = new Float64Array(n);
    this.dry = new Float64Array(n);
    this.base = new Float64Array(3 * n);
    this.linear = new Float64Array(3 * n);
    this.direction = new Uint8Array(n);
    this.under = new Uint8Array(n);
    this.previous = new Uint8Array(n * 4);
    this.color = new Uint8Array(n * 4);
    this.tray = new Float64Array(512 * stride);
    this.reserveFree = new Float64Array(512);
    this.supplied = blank();
    this.cup = blank();
    this.stock = blank();
    this.initial = blank();
    this.load = blank();
    this.mix = new Float64Array(oil);
    this.visited = new Uint8Array(n);
    const order = Uint32Array.from({ length: n }, (_, i) => i);
    this.path = new Int32Array(6);
    const rng = random(513);
    this.tooth = Float32Array.from({ length: n }, () => .83 + .34 * rng());
    // Distribute a limited pass across the painting without a visible scan line.
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = order[i];
      order[i] = order[j];
      order[j] = t;
    }
    const columns = Math.ceil(w / span);
    this.heads = Array.from({ length: columns * Math.ceil(h / span) }, () => ({ sites: [] }));
    for (const i of order) {
      this.heads[Math.floor(i % w / span) + Math.floor(i / w / span) * columns].sites.push(i);
    }
    if (mode === 'C') {
      const amounts = budget || [.85, .37, .095, .12, .053, .22, .19, .105];
      if (!validStock(amounts)) throw Error('Invalid stock');
      this.stock.set(amounts.map((x) => x * n));
      this.stock[oil] = .55 * this.stock.reduce((a, b) => a + b);
      this.initial.set(this.stock);
    }
    this.clear();
    this.time = 0;
  }
  clear() {
    delete this.card;
    for (
      const a of [
        this.mass,
        this.setMass,
        this.free,
        this.mobile,
        this.dry,
        this.previous,
        this.tray,
        this.reserveFree,
        this.supplied,
        this.cup,
        this.load,
      ]
    ) a.fill(0);
    this.stock.set(this.initial);
    this.loaded = this.loadFree = 0;
    this.reused = this.picked = 0;
    this.strokes = this.contacts = this.distance = 0;
    this.air = 0;
    for (const head of this.heads) {
      head.end = head.sites[0];
      head.credit =
        head.cursor =
        head.spent =
        head.preparation =
          0;
    }
    this.direction.fill(128);
    this.under.fill(128);
    const support = this.prime ? this.primeGround() : ground;
    for (let i = 0; i < this.n; i++) {
      this.base.set(support, i * 3);
      this.read(i);
    }
  }
  // A single, fully set flake-white coat before the first look. Charge
  // every canvas, including every fresh start. A short box thins the
  // whole coat. Nothing about a site or its light enters this decision.
  primeGround() {
    const want = this.n * this.prime / 50 / (1 + whiteDemand);
    const white = this.mode === 'C' ? Math.min(want, this.stock[0], this.stock[oil] / whiteDemand) : want;
    const binder = white * whiteDemand;
    if (this.mode === 'C') {
      this.stock[0] -= white;
      this.stock[oil] = Math.max(0, this.stock[oil] - binder);
    } else {
      this.supplied[0] += white;
      this.supplied[oil] += binder;
    }
    for (let k = 0; k < this.setMass.length; k += stride) {
      this.setMass[k] = white / this.n;
      this.setMass[k + oil] = binder / this.n;
    }
    this.dry.fill((white + binder) / this.n);
    this.primerMicrons = this.dry[0] * 50;
    const support = new Float64Array(3);
    layer(this.setMass, 0, ground, 0, support);
    return support;
  }
  read(i) {
    layer(this.mass, i * stride, this.base, i * 3, this.linear, 3 * i);
    for (let j = 0; j < 3; j++) this.color[4 * i + j] = Math.round(255 * this.linear[3 * i + j] ** (1 / 2.1));
    this.color[i * 4 + 3] = Math.min(255, Math.round(180 * (this.dry[i] + this.mobile[i])));
  }
  // Optical contact with the set layers is retained in base, in application order.
  // Only the top film can move. Oil binds in place, with no volume loss.
  rest(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('Invalid film interval');
    this.time += dt;
    const decay = Math.exp(-dt / decayTime);
    for (let i = 0; i < this.n; i++) {
      if (!this.mobile[i]) continue;
      const k = stride * i;
      this.free[i] *= decay;
      if (this.free[i] > .05 * this.mass[k + oil]) continue;
      this.setFilm(i, k);
    }
  }
  setFilm(i, k = i * stride) {
    this.transfers?.set(i);
    this.base.set(this.linear.subarray(3 * i, 3 * i + 3), 3 * i);
    this.under[i] = this.direction[i];
    for (let j = k; j < k + stride; j++) {
      this.setMass[j] += this.mass[j];
      this.mass[j] = 0;
    }
    this.dry[i] += this.mobile[i];
    this.mobile[i] = this.free[i] = 0;
  }
  // A charge belongs to one continuous stroke. At lift-off the remaining
  // mixture goes into a sealed well. No sorting into individual constituents.
  lift() {
    if (this.loaded) {
      const k = this.bin;
      for (let j = 0; j < stride; j++) {
        this.cup[j] += this.load[j];
        this.tray[k * stride + j] += this.load[j];
      }
      this.reserveFree[k] += this.loadFree;
    }
    this.load.fill(0);
    this.loaded = this.loadFree = 0;
  }
  recover(k, volume) {
    const start = k * stride;
    let total = 0;
    for (let j = 0; j < stride; j++) total += this.tray[start + j];
    if (!total || !volume) return;
    const f = Math.min(1, volume / total);
    for (let j = 0; j < stride; j++) {
      const v = this.tray[start + j] * f;
      this.load[j] += v;
      this.tray[start + j] -= v;
      this.cup[j] -= v;
    }
    this.loadFree += this.reserveFree[k] * f;
    this.reserveFree[k] *= 1 - f;
    this.reused += total * f;
    this.loaded += total * f;
  }
  dip(mix, volume, oilRatio = .55, bin = 0) {
    if (
      !Number.isFinite(volume) || volume < 0 || volume > capacity || !Number.isFinite(oilRatio) ||
      oilRatio < 0 ||
      !validStock(mix) || !Number.isInteger(bin) || bin < 0 || bin >= 512
    ) throw RangeError('Invalid charge');
    this.lift();
    this.strokes++;
    this.bin = bin;
    let parts = 0;
    for (let j = 0; j < oil; j++) parts += mix[j];
    if (!volume || !parts) return;
    const limited = this.mode === 'C';
    if (limited) this.recover(bin, volume * .75);
    let amount = (volume - this.loaded) / (1 + oilRatio);
    if (limited && oilRatio) amount = Math.min(amount, this.stock[oil] / oilRatio);
    let pigment = 0;
    for (let j = 0; j < oil; j++) {
      const want = amount * (mix[j] / parts);
      const v = limited ? Math.min(want, this.stock[j]) : want;
      if (limited) this.stock[j] -= v;
      else this.supplied[j] += v;
      this.load[j] += v;
      pigment += v;
    }
    const binder = limited ? Math.min(this.stock[oil], pigment * oilRatio) : pigment * oilRatio;
    if (limited) this.stock[oil] -= binder;
    else this.supplied[oil] += binder;
    this.load[oil] += binder;
    this.loadFree += binder;
    this.loaded += pigment + binder;
    if (limited && volume > this.loaded) this.recover(bin, volume - this.loaded);
  }
  // Yield and mobility depend on mobile binder per unit film. Remove the
  // released share from the hairs before accepting pickup into the vacated space.
  movable(i, pressure) {
    const h = this.mobile[i];
    if (!h) return 0;
    const oiliness = clamp(this.free[i] / (.35 * h));
    const yieldPoint = .08 + .58 * (1 - oiliness);
    return h * clamp((pressure - yieldPoint) / (1 - yieldPoint)) * (.18 + .82 * oiliness);
  }
  contact(i, angle, pressure, amount, travel = 1, tools) {
    if (
      !Number.isInteger(angle) || angle < 0 || angle > 255 ||
      !Number.isInteger(i) || i < 0 || i >= this.n || !Number.isFinite(amount) || amount < 0 ||
      !Number.isFinite(pressure) || pressure < 0 || pressure > 1 || !(travel > 0 && Number.isFinite(travel))
    ) throw RangeError('Invalid contact');
    const old = this.mobile[i], give = Math.min(this.loaded, amount);
    const take = Math.max(0, Math.min(this.movable(i, pressure), capacity - this.loaded + give));
    const delivered = give > resolution ? give : 0;
    const picked = take > resolution ? take : 0;
    const transferred = delivered > 0 || picked > 0;
    if (this.observe) this.observe(i, give, take, pressure, transferred);
    // A sub-resolution residue must not become the entire vote in a
    // normalized memory. The material calculation below keeps both amounts.
    tools?.contact(i, transferred, delivered, picked, travel);
    this.contacts++;
    this.distance += travel;
    if (!(give || take)) return false;
    const out = this.loaded ? give / this.loaded : 0, back = old ? take / old : 0;
    this.transfers?.contact(i, out, back);
    const k = i * stride;
    let h = 0, held = 0;
    for (let j = 0; j < stride; j++) {
      const x = this.load[j], y = this.mass[k + j];
      this.mass[k + j] = y * (1 - back) + x * out;
      this.load[j] = x * (1 - out) + y * back;
      h += this.mass[k + j];
      held += this.load[j];
    }
    const moved = this.loadFree * out, lifted = this.free[i] * back;
    this.loadFree = this.loadFree * (1 - out) + lifted;
    this.free[i] = this.free[i] * (1 - back) + moved;
    this.loaded = held;
    this.picked += take;
    this.mobile[i] = h;
    if (give) this.direction[i] = angle;
    if (!h) this.direction[i] = this.under[i];
    this.read(i);
    return transferred;
  }
  apply(samples, dt) {
    if (samples.length !== 4 * this.n) throw Error('Mismatched optical sample count');
    const fresh = this.mode === 'A';
    if (fresh && this.contacts) this.clear();
    this.rest(dt);
    const first = !this.contacts;
    if (!first && dt === 0) return this.color;
    this.visited.fill(0);
    for (const head of this.heads) historicalSweep(this, head, samples, dt, first);
    return this.color;
  }
  account() {
    const rows = names.map((name, j) => {
      let mobile = 0, set = 0;
      for (let k = j; k < this.mass.length; k += stride) {
        mobile += this.mass[k];
        set += this.setMass[k];
      }
      const deposited = mobile + set,
        initial = this.initial[j],
        added = this.supplied[j],
        cup = this.cup[j],
        stock = this.stock[j],
        brush = this.load[j],
        card = this.card?.[j] ?? 0;
      return {
        name,
        initial,
        added,
        deposited,
        mobile,
        set,
        brush,
        cup,
        stock,
        ...(this.card ? { card } : {}),
        error: initial + added - deposited - cup - stock - brush - card,
      };
    });
    return {
      mode: this.mode,
      ...(this.prime ? { primerMicrons: this.primerMicrons } : {}),
      time: this.time,
      strokes: this.strokes,
      contacts: this.contacts,
      travelMm: this.distance,
      flightMm: this.air,
      brushes: this.heads.length,
      speedMmPerSecond: this.hand.speed,
      liftAndDipSeconds: this.hand.service,
      longestPreparation: this.heads.reduce((a, h) => Math.max(a, h.preparation), 0),
      longestActiveTime: this.heads.reduce((a, h) => Math.max(a, h.spent), 0),
      picked: this.picked,
      reused: this.reused,
      rows,
    };
  }
}

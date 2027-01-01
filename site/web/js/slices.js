// Long work in small pieces, so that the map keeps moving while it is done.
// A builder written as a generator (function*) says with `yield` where it may be interrupted. Each picture gives it a few milliseconds: more while the map stands still, little while it moves.
import { KITS, clearKits } from './hassan.js';

// all at once, for what cannot wait
export const finish = job => { if (!job?.next) return job; for (;;) { const s = job.next(); if (s.done) return s.value; } };

export class Slices {
  constructor(city) { this.city = city; this.busy = null; this.last = 0; this.wanted = new Set(); }   // wanted: what stands where a flight is going; everything else waits for it
  // one at a time: work = { job, kits } waits while another one is being carried on
  free(work) { const w = this.wanted; if (w.size && !w.has(work)) return false; return !this.busy || w.size && !w.has(this.busy) || this.busy === work || performance.now() - this.last > 300; }
  start(work, job) { work.job = job; work.kits = []; }
  drop(work) { work.job = null; work.kits = []; if (this.busy === work) this.busy = null; }
  // carries on for as long as this picture allows; the result when all is done, otherwise nothing
  run(work) {
    const t0 = performance.now(), gone = Math.min(100, t0 - this.last), prep = this.city.prep, most = prep.spare(this.city.map.isMoving() ? Math.min(4, Math.max(3, gone * .15)) : Math.max(10, gone * .45)); this.busy = work; this.last = t0;
    KITS.length = 0; KITS.push(...work.kits); let s;   // the pieces collected so far belong to this builder; others may build something small in between
    try { do s = work.job.next(); while (!s.done && performance.now() - t0 < most); } catch (e) { KITS.length = 0; this.drop(work); throw e; }
    prep.spent += performance.now() - t0; if (s.done) { clearKits(); this.drop(work); return s.value; }
    work.kits = KITS.splice(0); prep.built = this.last = performance.now(); this.city.map.triggerRepaint();   // `built`: nothing else big starts in the same moment
  }
  // the same as a promise, for work that waits outside the frames
  async whole(job) { const work = {}; this.start(work, job); for (;;) { const r = this.free(work) && this.run(work); if (r || !work.job) return r; await new Promise(r => setTimeout(r, 16)); } }
}

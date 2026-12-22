/*
 * Measures a motion frame by frame in the running app and names what is wrong with it.
 *
 * 1. Evaluate this whole file in the page (devtools, preview_evaluate, Playwright addScriptTag).
 * 2. kProbe.arm({ watch: '.row', around: '.row, .footer' })
 *      watch   what appears, leaves or changes
 *      around  what should make room for it (neighbours, the text below, the parent card)
 *      ms      how long to record, default 1000
 *      turns   true when you will reverse it halfway, so going back is expected
 * 3. Do the action with a real pointer click (a key press may be instant by design).
 * 4. await kProbe.result()   → { ok, problems, elements }
 *
 * Run it once for the entrance, once for the exit, once clicking again halfway.
 * It can't see ::before and ::after: sample getComputedStyle(el, '::before') on each frame for those.
 * Tests in jsdom can't see any of this: there are no frames.
 */
(() => {
  const round = (n) => Math.round(n * 100) / 100;

  /** What of the element can be seen: its box cut by every clipping ancestor. */
  function look(el) {
    if (!el.isConnected) return null;
    const own = el.getBoundingClientRect();
    const r = { top: own.top, left: own.left, bottom: own.bottom, right: own.right };
    let ink = 1;
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none') return null;
      ink *= cs.visibility === 'hidden' ? 0 : Number(cs.opacity);
      if (n !== el && cs.overflow !== 'visible') {
        const c = n.getBoundingClientRect();
        r.top = Math.max(r.top, c.top);
        r.left = Math.max(r.left, c.left);
        r.bottom = Math.min(r.bottom, c.bottom);
        r.right = Math.min(r.right, c.right);
      }
    }
    // Rows often fade and slide an only child, not themselves.
    let slideX = own.left;
    let slideY = own.top;
    for (let n = el.children.length === 1 ? el.firstElementChild : null, i = 0; n && i < 3; n = n.children.length === 1 ? n.firstElementChild : null, i++) {
      ink *= Number(getComputedStyle(n).opacity);
      if (i === 0) {
        const c = n.getBoundingClientRect();
        slideX = c.left;
        slideY = c.top;
      }
    }
    const w = Math.max(0, r.right - r.left);
    const h = Math.max(0, r.bottom - r.top);
    return { x: slideX, y: slideY, top: own.top, left: own.left, w, h, ink };
  }

  const name = (el) => {
    const text = (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 28);
    return `${el.tagName.toLowerCase()}${el.classList[0] ? '.' + el.classList[0] : ''}${text ? ` "${text}"` : ''}`;
  };

  let run = null;

  function arm({ watch, around = null, ms = 1000, turns = false }) {
    if (run) run.stop = true;
    const seen = new Map();
    const find = (sel, role) => {
      if (sel) for (const el of document.querySelectorAll(sel)) if (!seen.has(el)) seen.set(el, { role, name: name(el), born: me.frames, track: [] });
    };
    const me = { frames: 0, times: [], stop: false, seen, turns };
    run = me;
    me.done = new Promise((resolve) => {
      let started = null;
      let before = '';
      const tick = (now) => {
        if (me.stop) return resolve();
        find(watch, 'watch');
        find(around, 'around');
        const row = [];
        for (const [el, s] of seen) {
          const l = look(el);
          s.track[me.frames] = l;
          row.push(l ? [l.x, l.y, l.w, l.h, l.ink].map(round).join() : '-');
        }
        me.times[me.frames] = now;
        // The clock starts at the first change, so there is time to click; keep a frame of rest before it.
        const state = row.join('|');
        if (started === null && before && state !== before) started = now;
        if (started === null && me.frames > 0) {
          for (const s of seen.values()) s.track[0] = s.track[me.frames];
          me.times[0] = now;
          me.frames = 0;
        }
        before = state;
        me.frames += 1;
        if (started !== null && now - started > ms) return resolve();
        requestAnimationFrame(tick);
      };
      // The first sample is now, at rest: a busy page can hold the next frame until after the click.
      tick(performance.now());
    });
    return 'armed: act now, then await kProbe.result()';
  }

  function judge(s, times, problems, turns) {
    const t = s.track;
    const n = times.length;
    const at = (i) => t[i] || null;
    const first = at(0);
    const last = at(n - 1);
    const shown = [];
    for (let i = 0; i < n; i++) if (at(i)) shown.push(i);
    if (!shown.length) return null;
    const flag = (code, why) => problems.push({ code, element: s.name, why });
    const kind = !first && last ? 'entered' : first && !last ? 'left' : !first ? 'came and went' : 'stayed';

    const moved = [];
    for (let k = 1; k < shown.length; k++) {
      const a = at(shown[k - 1]);
      const b = at(shown[k]);
      if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.w - b.w) + Math.abs(a.h - b.h) > 0.3 || Math.abs(a.ink - b.ink) > 0.01) moved.push(shown[k]);
    }
    const from = moved.length ? moved[0] - 1 : shown[0];
    const to = moved.length ? moved[moved.length - 1] : shown[0];
    const a = at(from) || at(shown[0]);
    const b = at(to);
    const out = {
      element: s.name,
      role: s.role,
      kind,
      ms: moved.length ? Math.round(times[to] - times[from]) : 0,
      moves: `x ${round(b.x - a.x)}, y ${round(b.y - a.y)}, width ${round(a.w)} → ${round(b.w)}, height ${round(a.h)} → ${round(b.h)}, opacity ${round(a.ink)} → ${round(b.ink)}`,
    };

    if (s.role === 'watch' && kind === 'entered' && moved.length < 3) flag('POPPED_IN', 'it was complete on its first frames; the start state never painted, or there is no entrance');
    if (s.role === 'watch' && kind === 'left') {
      const end = at(shown[shown.length - 1]);
      const rest = at(shown[0]);
      // Folding ends at no size, fading at no ink: either one is a finished exit.
      const share = Math.min(end.ink / Math.max(0.01, rest.ink), (end.w * end.h) / Math.max(1, rest.w * rest.h));
      if (moved.length < 3) flag('VANISHED', 'it was removed without any exit frames; whatever renders it must keep it until the exit ends');
      else if (share > 0.15) flag('CUT_SHORT', `it was removed with ${Math.round(share * 100)} % still showing; remove it when the last channel ends, not on a shorter timer`);
      else {
        // How far along its path it was when it stopped being readable.
        const gone = shown.find((i) => i >= from && at(i).ink < 0.4);
        const total = Math.abs(b.x - a.x) + Math.abs(b.y - a.y) + Math.abs(b.w - a.w) + Math.abs(b.h - a.h);
        if (gone !== undefined && total > 4) {
          const g = at(gone);
          const way = (Math.abs(g.x - a.x) + Math.abs(g.y - a.y) + Math.abs(g.w - a.w) + Math.abs(g.h - a.h)) / total;
          if (way < 0.35) flag('FADED_FIRST', `it was below 40 % opacity after ${Math.round(way * 100)} % of its way out; start the fade later or slow it`);
        }
        if (total <= 4) flag('ONLY_FADED', 'it has no way out, only a fade; fine for a tooltip or a full-area swap, not for something that came from a place');
      }
    }

    // Steps of the place it takes. A restart or a neighbour's removal shows as one big step.
    for (const axis of ['top', 'left']) {
      let up = 0;
      let down = 0;
      const steps = [];
      for (let k = 1; k < shown.length; k++) {
        if (shown[k] - shown[k - 1] !== 1) continue;
        const d = at(shown[k])[axis] - at(shown[k - 1])[axis];
        if (d > 0) down += d;
        else up -= d;
        // A dropped frame doubles a step; count per 16.7 ms.
        steps.push({ px: Math.abs(d) / Math.max(1, (times[shown[k]] - times[shown[k - 1]]) / 16.7), when: times[shown[k]] });
      }
      const total = up + down;
      // Eased motion has neighbours of similar size; a snap stands alone.
      // What enters or leaves may take a quick first step of its own; what is around it may not.
      const least = s.role === 'watch' && kind !== 'stayed' ? 12 : 3;
      const snap = steps.find(({ px }, i) => px > least && (px > total * 0.45 || px > 2.5 * Math.max(steps[i - 1]?.px ?? 0, steps[i + 1]?.px ?? 0) + 1));
      if (snap) flag('JUMPED', `${round(snap.px)} of ${round(total)} px (${axis}) in one frame, ${Math.round(snap.when - times[0])} ms in; something changed size without a transition: a gap, a margin, a placeholder, an unmount`);
      if (!turns && up > 3 && down > 3) flag('TURNED_BACK', `it went ${round(up)} px one way and ${round(down)} px the other (${axis}); two things are moving it on different clocks (a spring's own overshoot stays under 3 px here)`);
    }
    return out;
  }

  async function result() {
    if (!run) return { ok: false, problems: [{ code: 'NOT_ARMED', why: 'call kProbe.arm first' }] };
    const me = run;
    await Promise.race([me.done, new Promise((r) => setTimeout(r, 6000))]);
    me.stop = true;
    run = null;
    const problems = [];
    const times = me.times.slice(0, me.frames);
    const elements = [];
    for (const s of me.seen.values()) {
      s.track.length = me.frames;
      const e = judge(s, times, problems, me.turns);
      if (e && (e.ms > 0 || e.kind !== 'stayed')) elements.push(e);
    }
    if (!elements.length) problems.push({ code: 'NOTHING_MOVED', why: 'nothing watched changed: wrong selector, the action did not land, reduced motion, or keyboard mode' });
    const spans = times.slice(1).map((t, i) => t - times[i]).sort((x, y) => x - y);
    if (spans[spans.length - 1] > 50) problems.push({ code: 'STALLED', why: `a frame took ${Math.round(spans[spans.length - 1])} ms; run it again, and if it stays, the main thread is blocked during the motion` });
    return {
      ok: problems.length === 0,
      problems,
      elements,
      frames: times.length,
      slowestFrameMs: Math.round(spans[spans.length - 1] || 0),
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      inputMode: document.documentElement.dataset.inputMode || null,
    };
  }

  window.kProbe = { arm, result };
  return 'kProbe ready';
})();

/* 双汐航标 · deterministic rules. No clocks, DOM or random inputs. */
(function (root, build) {
  'use strict';
  const engine = build();
  if (typeof module === 'object' && module.exports) module.exports = engine;
  else root.Tide = engine;
}(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const DIRS = Object.freeze(['U', 'R', 'D', 'L']);
  const V = Object.freeze({ U:[0,-1], R:[1,0], D:[0,1], L:[-1,0] });
  Object.values(V).forEach(Object.freeze);
  const OPP = Object.freeze({ U:'D', D:'U', L:'R', R:'L' });
  const bound = (n, lo, hi) => Math.min(hi,Math.max(lo,n));
  const state = (a,b,t) => Object.freeze({a,b,t});
  function parse(spec) {
    const n = Array.isArray(spec.grid) ? spec.grid.length : 0;
    if (n < 3 || n > 9 || ![...spec.grid].every(s => typeof s === 'string' && s.length === n && /^[.#ABab~+=]+$/.test(s))) throw Error('Invalid square chart');
    if (![0,1].includes(spec.tide)) throw Error('Invalid tide');
    const flat = spec.grid.join('');
    for (const code of 'ABab') if (flat.indexOf(code) < 0 || flat.indexOf(code) !== flat.lastIndexOf(code)) throw Error('Expected one '+code);
    const cells = flat.replace(/[ABab]/g,'.');
    return Object.freeze({
      n, cells, starts:state(flat.indexOf('A'),flat.indexOf('B'),spec.tide),
      goalA:flat.indexOf('a'), goalB:flat.indexOf('b')
    });
  }
  const done = (c,s) => s.a === c.goalA && s.b === c.goalB;
  const same = (s,t) => s.a === t.a && s.b === t.b && s.t === t.t;
  const key = (c,s) => (s.a * c.cells.length + s.b) * 2 + s.t;
  const gateOpen = (g,t) => !(g === '+' && t === 1 || g === '=' && t === 0);
  function target(c,i,d,t) {
    const [dx,dy] = V[d];
    const x = i % c.n + dx, y = Math.floor(i / c.n) + dy;
    if (x < 0 || y < 0 || x >= c.n || y >= c.n) return i;
    const j = y*c.n + x, g = c.cells[j];
    return g === '#' || !gateOpen(g,t) ? i : j;
  }

  // Evaluate both destinations against the original state, then commit once.
  function sail(c,s,d) {
    if (!DIRS.includes(d)) throw Error('Unknown command: '+d);
    const bDir = s.t ? OPP[d] : d;
    if (done(c,s)) return {next:s, reason:'won', da:d, db:bDir, a:s.a, b:s.b, hold:false};
    const a = target(c,s.a,d,s.t), b = target(c,s.b,bDir,s.t);
    const reason = a === b ? 'clash' :
      (a === s.b && b === s.a) ? 'swap' :
      (a === s.a && b === s.b) ? 'blocked' : '';
    const hold = !reason && ((a !== s.a && c.cells[a] === '~') || (b !== s.b && c.cells[b] === '~'));
    return {next: reason ? s : state(a,b,hold ? s.t : 1-s.t), reason, da:d, db:bDir, a, b, hold};
  }

  // Exact, not heuristic. One command has unit cost. IDs include the tide.
  function shortest(c,start) {
    if (done(c,start)) return '';
    const queue = [start], book = new Map([[key(c,start),'']]);
    for (let head=0; head < queue.length; head++) {
      const s = queue[head], path = book.get(key(c,s));
      for (const d of DIRS) {
        const r = sail(c,s,d);
        if (r.reason) continue;
        const id = key(c,r.next);
        if (book.has(id)) continue;
        if (done(c,r.next)) return path+d;
        book.set(id,path+d);
        queue.push(r.next);
      }
    }
    return null;
  }

  // The game keeps a history of *valid* states, never of animations.
  function voyage(c) {
    const stack = [c.starts];
    function current() { return stack[stack.length-1]; }
    return Object.freeze({
      chart:c, current, steps:()=>stack.length-1, won:()=>done(c,current()),
      forecast:d=>sail(c,current(),d),
      move(d) {
        const action = sail(c,current(),d);
        if (!action.reason) stack.push(action.next);
        return action;
      },
      undo() { if (stack.length <= 1) return false; stack.pop(); return true; },
      reset() { stack.length=1; },
      route:()=>shortest(c,current())
    });
  }

  function rating(par,spent) {
    if (!Number.isSafeInteger(par) || par < 1 || !Number.isSafeInteger(spent) || spent < par) return 0;
    return spent === par ? 3 : spent - par <= 2 ? 2 : 1;
  }
  function progress(json,pars) {
    let best=[];
    try {
      const val=JSON.parse(json);
      if (val && val.v === 1 && Array.isArray(val.best)) best=val.best;
    } catch (_) { /* local storage is optional */ }
    const result=[];
    for (let i=0; i<pars.length; i++) {
      const v=best[i];
      result.push((i === 0 || result[i-1] !== null) && Number.isSafeInteger(v) && v >= pars[i] ? v : null);
    }
    return result;
  }
  const keys = Object.freeze({
    arrowup:'U', arrowdown:'D', arrowright:'R', arrowleft:'L',
    w:'U', a:'L', s:'D', d:'R'
  });
  function keyDirection(k) {
    const name=String(k).toLowerCase();
    return Object.prototype.hasOwnProperty.call(keys,name)?keys[name]:null;
  }
  // All pointer geometry is in chart units, independent of pixel ratio.
  function gesture(dx,dy,threshold=0.30) {
    if (!Number.isFinite(dx+dy) || Math.max(Math.abs(dx),Math.abs(dy)) < threshold) return null;
    if (Math.min(Math.abs(dx),Math.abs(dy)) > Math.max(Math.abs(dx),Math.abs(dy)) * 0.84) return null;
    return Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'R' : 'L' : dy > 0 ? 'D' : 'U';
  }
  function nearCell(c,s,x,y) {
    if (x<0 || y<0 || x>=c.n || y>=c.n) return null;
    const dx = Math.floor(x) - s.a % c.n, dy = Math.floor(y) - Math.floor(s.a/c.n);
    return Math.abs(dx)+Math.abs(dy) === 1 ? gesture(dx,dy) : null;
  }
  return Object.freeze({DIRS,V,OPP,parse,done,same,key,gateOpen,sail,shortest,voyage,rating,progress,keyDirection,gesture,nearCell,bound});
}));

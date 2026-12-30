// Animations. Without this file, or with reduced motion on, the page shows everything as plain sections.
{
const root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = document.querySelector('.stage'), canvas = document.querySelector('canvas');
const ctx = canvas && canvas.getContext('2d');
if (ctx && !reduce && 'IntersectionObserver' in window) {
  root.classList.add('live');
  // a refresh starts at the top, so the opening always plays
  history.scrollRestoration = 'manual';

  /* ---------- opening scene: logo, then one person, a team, an institution ---------- */
  const CREAM = '#f7f3ea', GOLD = '#c2a36d', TAU = Math.PI * 2;
  const MW = 1215, MH = 1102, DOT = [606, 281, 111];           // the logo's size and its gold dot
  const arms = [...document.querySelectorAll('.still path')].slice(0, 2).map(p => new Path2D(p.getAttribute('d')));
  const steps = [...document.querySelectorAll('.step')];
  const rtl = root.dir === 'rtl';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  // 37 dots: the gold one, then rings of 6, 12 and 18
  const dots = [{ ring: 0, i: 0, n: 1 }];
  for (const ring of [1, 2, 3]) for (let i = 0; i < ring * 6; i++) dots.push({ ring, i, n: ring * 6 });
  let W, H, cx, cy, R, shown = 0, seen = true, start = 0, frame = 0;

  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    const narrow = W <= 820;
    R = narrow ? Math.min(W * .4, H * .23) : Math.min(W * .21, H * .36);
    cx = narrow ? W / 2 : rtl ? W * .27 : W * .73;
    cy = narrow ? H * .35 : H * .51;
  };
  const circle = (x, y, r, color, a = 1) => {
    if (r < .2 || a <= 0) return;
    ctx.globalAlpha = a; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  };
  const wire = (a, b, alpha) => {
    if (alpha <= .01) return;
    ctx.globalAlpha = alpha; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  };

  const draw = now => {
    frame = 0;
    start ||= now;                                           // the opening plays from the first frame anyone sees
    const box = stage.getBoundingClientRect();
    const goal = clamp(-box.top / (box.height - H)) * 3.5;
    shown += (goal - shown) * .12;
    if (Math.abs(goal - shown) < .0005) shown = goal;
    const time = (now - start) / 1000;
    // each change happens between two stops; the scene rests at each stop
    const go = k => ease(clamp((shown - k + .8) / .6));
    const one = go(1), team = go(2), inst = go(3);

    steps.forEach((el, i) => {
      const inn = i ? go(i) : 1, out = i < 3 ? go(i + 1) : 0;
      const o = clamp(inn * 2 - 1) * clamp(1 - out * 2);
      el.style.opacity = o; el.style.visibility = o < .02 ? 'hidden' : '';
      el.style.transform = `translateY(${(1 - inn) * 60 - out * 60}px)`;
    });

    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1; ctx.strokeStyle = CREAM;
    // logo: outline draws, then fills; leaves as the first change begins
    const s = R * 2.05 / MW, ox = cx - MW * s / 2, oy = cy - MH * s / 2;
    const line = ease(clamp(time / 1.7)), fill = ease(clamp((time - 1.1) / .9)), left = 1 - clamp(one * 1.6);
    if (left > 0) {
      ctx.save();
      ctx.translate(cx, cy); ctx.scale(1 + one * .35, 1 + one * .35); ctx.translate(-cx, -cy);
      ctx.translate(ox, oy); ctx.scale(s, s);
      ctx.lineWidth = 3 / s * .6; ctx.setLineDash([5200 * line, 6000]);
      for (const p of arms) {
        ctx.globalAlpha = left * (fill < 1 ? 1 : 0); ctx.stroke(p);
        ctx.globalAlpha = left * fill; ctx.fillStyle = CREAM; ctx.fill(p);
      }
      if (fill > 0) { ctx.setLineDash([]); ctx.lineWidth = 5; ctx.globalAlpha = left * fill; if (left === 1) for (const p of arms) ctx.stroke(p); }
      ctx.restore();
    }

    // where every dot is now
    const spin = time * .06, place = dots.map((d, k) => {
      const late = clamp(inst * 1.5 - d.ring * .16), l = ease(late);
      const ringR = R * [0, .36, .68, 1][d.ring], a3 = d.i / d.n * TAU - Math.PI / 2 + spin * (d.ring % 2 ? 1 : -1);
      const inTeam = k < 6, a2 = k / 6 * TAU - Math.PI / 2 + spin;
      let x = cx, y = cy, r = 0;
      if (k === 0) {
        const drop = ease(clamp((time - 1.5) / .9));
        x = mix(ox + DOT[0] * s, cx, one); y = mix(mix(-60, oy + DOT[1] * s, drop), cy, one);
        r = mix(DOT[2] * s, R * .2, one);
      }
      if (inTeam) {
        x = mix(x, cx + Math.cos(a2) * R * .78, team); y = mix(y, cy + Math.sin(a2) * R * .78, team);
        r = mix(r, R * .105, team);
      }
      x = mix(x, cx + Math.cos(a3) * ringR, inTeam ? inst : l); y = mix(y, cy + Math.sin(a3) * ringR, inTeam ? inst : l);
      r = mix(r, R * (k ? .05 : .11), inTeam ? inst : l);
      return [x, y, r];
    });

    // one person: rings of attention
    const calm = one * (1 - team);
    if (calm > .01) for (let i = 0; i < 4; i++) {
      const t = (time * .16 + i / 4) % 1;
      ctx.globalAlpha = calm * (1 - t) * .55; ctx.beginPath(); ctx.arc(cx, cy, R * (.2 + t * .85), 0, TAU); ctx.stroke();
    }
    // a team: everyone linked to everyone
    const mesh = team * (1 - inst) * .38;
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) wire(place[i], place[j], mesh);
    // an institution: rings, each dot linked inwards
    if (inst > .01) {
      for (const f of [.36, .68, 1]) { ctx.globalAlpha = inst * .22; ctx.beginPath(); ctx.arc(cx, cy, R * f, 0, TAU); ctx.stroke(); }
      dots.forEach((d, k) => { if (d.ring === 1) wire(place[0], place[k], inst * .3); });
    }
    for (let k = dots.length - 1; k >= 0; k--) circle(place[k][0], place[k][1], place[k][2], k ? CREAM : GOLD);
    ctx.globalAlpha = 1;
    if (seen) frame = requestAnimationFrame(draw);
  };
  size(); addEventListener('resize', size);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !frame) frame = requestAnimationFrame(draw); }).observe(stage);

  /* ---------- the rest: words light up, sections rise ---------- */
  const say = document.querySelector('.say h2');
  const words = say.textContent.trim().split(/\s+/);
  say.setAttribute('aria-label', words.join(' '));
  say.replaceChildren(...words.flatMap(w => { const b = document.createElement('span'); b.textContent = w; b.ariaHidden = 'true'; return [b, ' ']; }));
  const spans = [...say.querySelectorAll('span')];
  const light = () => {
    const b = say.getBoundingClientRect(), t = (innerHeight * .88 - b.top) / (innerHeight * .5);
    spans.forEach((el, i) => el.classList.toggle('on', t > (i + .4) / spans.length));
  };
  addEventListener('scroll', light, { passive: true }); light();
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .18 });
  document.querySelectorAll('.rise').forEach(el => io.observe(el));
  // the photo is clipped to nothing until it shows, so watch its section
  const photo = document.querySelector('.photo');
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { photo.classList.add('in'); o.disconnect(); } }, { threshold: .25 }).observe(photo.parentElement);
}
}

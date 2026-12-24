/* Feixe de fibra: cada fibra termina em um alvo da tela e acende conforme a força (0 a 1).
   feixe(canvas, { alvos: () => [{x, y}], forcas: [..], novo: índice que acende por último }) */
function feixe(cv, op){
  const cx = cv.getContext('2d'), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const N = 44, ini = performance.now(); let W = 0, H = 0, D = 1, fs = [], fundo = null, visivelJa = true, roda = false, mx = -1e4, my = -1e4, ax = -1e4, ay = -1e4;
  let sem = 11; const rnd = () => (sem = sem * 16807 % 2147483647) / 2147483647;
  const P = (f, t, dobra) => {
    const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    let x = a * f.o.x + b * f.a.x + c * f.b.x + d * f.p.x, y = a * f.o.y + b * f.a.y + c * f.b.y + d * f.p.y;
    if(dobra){ const dx = x - ax, dy = y - ay, r = Math.hypot(dx, dy) || 1; if(r < 170){ const k = (1 - r / 170) ** 2 * 26 * Math.sin(Math.PI * t); x += dx / r * k; y += dy / r * k; } }
    return [x, y]; };
  const curva = (o, p) => ({ o, p, a: { x: o.x - (o.x - p.x) * .42, y: o.y + (p.y - o.y) * .04 }, b: { x: p.x, y: p.y - (p.y - o.y) * .72 } });
  function medir(){
    const r = cv.getBoundingClientRect(); if(!r.width) return;
    W = r.width; H = r.height; D = Math.min(devicePixelRatio || 1, 2); cv.width = W * D; cv.height = H * D;
    const al = op.alvos(r), o = op.origem ? op.origem(W, H, al) : { x: W + 60, y: H * .1 }; sem = 11;
    fs = al.map((p, i) => { const f = curva({ x: o.x, y: o.y + (i - al.length / 2) * Math.min(7, 60 / al.length) }, p), g = cx.createLinearGradient(o.x, o.y, p.x, p.y);
      g.addColorStop(0, '#8b2be2'); g.addColorStop(.55, '#d63bd0'); g.addColorStop(1, '#ff8fd2');
      return { ...f, g, k: op.forcas[i] || 0, novo: i === op.novo, fase: rnd(), v: .16 + rnd() * .08 }; });
    // fibras de fundo: desenhadas uma vez só
    fundo = document.createElement('canvas'); fundo.width = cv.width; fundo.height = cv.height; const q = fundo.getContext('2d'); q.scale(D, D);
    const l = q.createRadialGradient(o.x, o.y, 0, o.x, o.y, Math.max(W * .6, 420)); l.addColorStop(0, 'rgba(150,40,210,.6)'); l.addColorStop(1, 'rgba(120,20,180,0)'); q.fillStyle = l; q.fillRect(0, 0, W, H);
    const e = al.length ? [Math.min(...al.map(p => p.x)), Math.max(...al.map(p => p.x))] : [0, W];
    for(let i = 0; i < 46; i++){ const x = e[0] - 50 + rnd() * (e[1] - e[0] + 130), f = curva({ x: o.x, y: o.y + (rnd() - .5) * 70 }, { x, y: H + 50 });
      q.beginPath(); q.moveTo(f.o.x, f.o.y); q.bezierCurveTo(f.a.x, f.a.y, f.b.x, f.b.y, f.p.x, f.p.y); q.lineWidth = .5 + rnd() * .9; q.strokeStyle = `rgba(214,170,245,${.05 + rnd() * .13})`; q.stroke(); }
    if(calmo) quadro(1e9);
  }
  function traco(f, ate, dobra){ cx.beginPath(); const n = Math.max(1, Math.round(N * ate)); for(let i = 0; i <= n; i++){ const p = P(f, i / n * ate, dobra); i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]); } }
  function risca(w, cor, al){ cx.lineWidth = w; cx.strokeStyle = cor; cx.globalAlpha = al; cx.stroke(); }
  function quadro(agora){
    const t = agora - ini; ax += (mx - ax) * .14; ay += (my - ay) * .14;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.clearRect(0, 0, cv.width, cv.height); if(fundo) cx.drawImage(fundo, 0, 0); cx.setTransform(D, 0, 0, D, 0, 0); cx.lineCap = 'round';
    fs.forEach((f, i) => {
      traco(f, 1, true); risca(4, '#caa2e6', .17); risca(1, '#fff', .16);
      if(!f.k) return;
      const at = f.novo ? 700 : Math.min(i * 90, 700), e = calmo ? 1 : Math.min(1, Math.max(0, (t - at) / (f.novo ? 1100 : 800))), k = f.k, s = 1 - (1 - e) ** 3;
      if(!s) return;
      cx.globalCompositeOperation = 'lighter'; traco(f, s, true);
      risca(20, f.g, .05 + .05 * k); risca(9, f.g, .1 + .14 * k); risca(3.4, f.g, .35 + .6 * k); risca(1.2, '#fff', .75 * k);
      if(!calmo && e === 1) for(let j = 0; j < 2; j++){ // luz correndo pela fibra
        const u = (t / 1000 * f.v + f.fase + j * .5) % 1.15; cx.beginPath(); let ini2 = false;
        for(let m = 0; m <= 7; m++){ const tt = u - .1 + m * .1 / 7; if(tt < 0 || tt > 1) continue; const p = P(f, tt, true); ini2 ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]); ini2 = true; }
        risca(7, '#ff9be0', .2 * k); risca(2.4, '#fff', .9 * k); }
      if(e === 1){ const [x, y] = [f.p.x, f.p.y], b = calmo ? 1 : 1 + Math.sin(t / 900 + i) * .12, r = 34 * b * (.5 + k / 2), g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,190,236,.75)'); g.addColorStop(1, 'rgba(230,0,126,0)'); cx.globalAlpha = k; cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2);
        const c = t - at - 1100; if(f.novo && !calmo && c > 0 && c < 900){ cx.beginPath(); cx.arc(x, y, 10 + c * .13, 0, 7); risca(2, '#ffd9f2', 1 - c / 900); } }
      cx.globalCompositeOperation = 'source-over'; });
  }
  function laco(a){ if(!cv.isConnected){ fim(); return; } if(!visivelJa){ roda = false; return; } quadro(a); requestAnimationFrame(laco); }
  const liga = () => { if(!roda && !calmo){ roda = true; requestAnimationFrame(laco); } };
  const mexe = e => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; if(ax < -9e3){ ax = mx; ay = my; } }, sai = () => { mx = my = -1e3; };
  const ro = new ResizeObserver(medir), io = new IntersectionObserver(e => { visivelJa = e[0].isIntersecting; if(visivelJa) liga(); });
  function fim(){ ro.disconnect(); io.disconnect(); removeEventListener('pointermove', mexe); removeEventListener('pointerup', solta); }
  const solta = e => { if(e.pointerType !== 'mouse') sai(); };
  addEventListener('pointermove', mexe, { passive: true }); addEventListener('pointerup', solta, { passive: true });
  ro.observe(cv); io.observe(cv); medir(); liga();
}

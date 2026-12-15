/* 變身特效：光環升起 → 虹彩粒子螺旋環繞 → 閃光（此時換角色）→ 星光散開
 * charge()      開始蓄力，影片還在載入時會持續環繞
 * release(swap) 蓄力至少 CHARGE 毫秒後閃光，最亮的瞬間呼叫 swap()
 */
window.createMagic = (canvas) => {
  const CHARGE = 300;   // 最短蓄力時間
  const RISE = 90;      // 閃光由暗到最亮
  const FADE = 300;     // 閃光消退
  const HUES = [182, 200, 225, 265, 295, 325, 350, 45, 155];
  const TAU = Math.PI * 2;

  const ctx = canvas.getContext("2d");
  const rand = (a, b) => a + Math.random() * (b - a);
  const layer = (w, h, draw) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"));
    return c;
  };

  // ---- 預先畫好的圖樣，播放時只需貼圖 ----
  const glows = HUES.map((h) => layer(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "#fff");
    r.addColorStop(0.16, `hsl(${h} 100% 88%)`);
    r.addColorStop(0.4, `hsl(${h} 100% 65% / .45)`);
    r.addColorStop(1, `hsl(${h} 100% 60% / 0)`);
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  }));
  const stars = HUES.map((h, i) => layer(96, 96, (g) => {
    g.globalAlpha = 0.7;
    g.drawImage(glows[i], 24, 24, 48, 48);
    g.globalAlpha = 1;
    g.translate(48, 48);
    g.fillStyle = `hsl(${h} 100% 90%)`;
    g.beginPath();
    for (let k = 0; k < 8; k++) {
      const r = k % 2 ? 4 : 46;
      g.lineTo(Math.cos((k * TAU) / 8) * r, Math.sin((k * TAU) / 8) * r);
    }
    g.fill();
  }));
  const flash = layer(256, 448, (g) => {
    const rainbow = g.createLinearGradient(0, 0, 256, 448);
    [182, 225, 285, 325, 40, 160, 190].forEach((h, i) => rainbow.addColorStop(i / 6, `hsl(${h} 100% 78%)`));
    g.fillStyle = rainbow;
    g.fillRect(0, 0, 256, 448);
    g.globalCompositeOperation = "destination-in";
    g.scale(256, 448);
    const mask = g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5);
    mask.addColorStop(0, "#000");
    mask.addColorStop(0.55, "rgb(0 0 0 / .92)");
    mask.addColorStop(0.8, "rgb(0 0 0 / .4)");
    mask.addColorStop(1, "transparent");
    g.fillStyle = mask;
    g.fillRect(0, 0, 1, 1);
  });

  // ---- 狀態 ----
  let W = 0, H = 0;
  let running = false;
  let charging = false;
  let startAt = 0;
  let flashAt = 0;
  let onPeak = null;
  let spawnDebt = 0;
  let last = 0;
  let swirl = [];
  let sparks = [];

  function resize() {
    // 粒子本身是柔光，限制解析度即可省下大量運算
    const k = Math.min(devicePixelRatio || 1, 720 / Math.max(1, canvas.clientWidth));
    const w = Math.round(canvas.clientWidth * k);
    const h = Math.round(canvas.clientHeight * k);
    if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h; }
    W = w; H = h;
  }

  function spawnSwirl() {
    const t = Math.random();
    swirl.push({
      a: rand(0, TAU), va: rand(9, 14),        // 繞行角度與速度
      r: rand(0.24, 0.43), y: rand(0.8, 1), vy: rand(2, 3.8),
      size: t > 0.9 ? rand(0.08, 0.13) : rand(0.022, 0.065),
      star: t > 0.86, c: (Math.random() * HUES.length) | 0, p: rand(0, TAU),
    });
  }

  function burst() {
    for (let i = 0; i < 170; i++) {
      const a = rand(0, TAU);
      const v = rand(0.25, 1.9);
      const star = Math.random() > 0.72;
      sparks.push({
        x: 0.5 + rand(-0.12, 0.12), y: rand(0.28, 0.75),
        vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.62 - 0.08,
        age: 0, life: rand(0.25, 0.7), star,
        size: star ? rand(0.05, 0.13) : rand(0.015, 0.055),
        c: (Math.random() * HUES.length) | 0, p: rand(0, TAU),
      });
    }
  }

  // 立體光環：後半圈較暗，看起來像繞在角色身後
  function ring(y, rx, alpha, spin) {
    if (alpha <= 0.01) return;
    const cx = W / 2, cy = y * H, r = rx * W;
    const hue = ctx.createConicGradient(spin, cx, cy);
    HUES.concat(HUES[0]).forEach((h, i, all) => hue.addColorStop(i / (all.length - 1), `hsl(${h} 100% 72%)`));
    ctx.strokeStyle = hue;
    for (const [from, to, k] of [[Math.PI, TAU, 0.3], [0, Math.PI, 1]]) {
      for (const [w, o] of [[0.034, 0.22], [0.014, 0.5], [0.005, 1]]) {
        ctx.globalAlpha = alpha * k * o;
        ctx.lineWidth = w * W;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, r * 0.17, 0, from, to);
        ctx.stroke();
      }
    }
  }

  function stamp(img, x, y, size, alpha) {
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const s = size * W;
    ctx.drawImage(img, x * W - s / 2, y * H - s / 2, s, s);
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now - startAt;
    const sec = now / 1000;

    if (charging && onPeak && t >= CHARGE && !flashAt) flashAt = now;
    if (flashAt && onPeak && now - flashAt >= RISE) {
      const swap = onPeak;
      onPeak = null;
      charging = false;
      burst();
      swap();
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";

    // 蓄力光環：三道由下往上依序掃過
    if (charging) {
      const fadeIn = Math.min(1, t / 90);
      ring(0.965, 0.4, fadeIn, sec * 5);
      for (let i = 0; i < 3; i++) {
        const p = (t / 340 - i * 0.28) % 1;
        if (p > 0) ring(0.965 - p * 0.86, 0.41 - p * 0.05, fadeIn * Math.sin(p * Math.PI) * 0.95, sec * 6 + i * 2);
      }
      spawnDebt += dt * 800;
      while (spawnDebt >= 1) { spawnDebt--; spawnSwirl(); }
    }

    swirl = swirl.filter((s) => s.y > 0.02);
    for (const s of swirl) {
      s.a += s.va * dt;
      s.y -= s.vy * dt;
      const depth = Math.sin(s.a); // 1 = 最前面，-1 = 最後面
      const edge = Math.min(1, (s.y - 0.02) * 6);
      const twinkle = 0.75 + 0.25 * Math.sin(sec * 22 + s.p);
      stamp((s.star ? stars : glows)[s.c],
        0.5 + Math.cos(s.a) * s.r, s.y + depth * s.r * 0.095,
        s.size * (1 + depth * 0.4) * 1.35, edge * twinkle * (0.55 + depth * 0.45));
    }

    if (flashAt) {
      const f = now - flashAt;
      const k = f < RISE ? f / RISE : Math.max(0, 1 - (f - RISE) / FADE);
      const power = f < RISE ? k * k : k * k * k;
      const grow = 1.1 + (f / (RISE + FADE)) * 0.4;
      ctx.globalAlpha = power;
      ctx.drawImage(flash, (W - W * grow) / 2, (H - H * grow) / 2, W * grow, H * grow);
      ctx.drawImage(flash, 0, H * 0.04, W, H * 0.92);
      // 換角後一道光環向外擴散
      const out = (f - RISE) / 350;
      if (out > 0 && out < 1) ring(0.965, 0.18 + out * 0.3, (1 - out) ** 1.5, sec * 4);
      if (f > RISE + 350) flashAt = 0;
    }

    const drag = Math.exp(-4 * dt);
    sparks = sparks.filter((s) => (s.age += dt) < s.life);
    for (const s of sparks) {
      s.vx *= drag;
      s.vy = s.vy * drag + 0.1 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const left = 1 - s.age / s.life;
      stamp((s.star ? stars : glows)[s.c], s.x, s.y, s.size * (0.4 + left * 0.8),
        left * (0.65 + 0.35 * Math.sin(sec * 18 + s.p)) * 1.3);
    }

    if (charging || flashAt || swirl.length || sparks.length) requestAnimationFrame(frame);
    else { running = false; ctx.clearRect(0, 0, W, H); }
  }

  return {
    charge() {
      onPeak = null;
      if (charging) return; // 連續點選：延續目前的蓄力
      charging = true;
      flashAt = 0;
      spawnDebt = 0;
      resize();
      startAt = performance.now();
      if (!running) { running = true; last = startAt; requestAnimationFrame(frame); }
    },
    release(swap) { onPeak = swap; },
  };
};

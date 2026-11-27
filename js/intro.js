/**
 * CESARANI — Godzilla Cinematic Opening Intro Director (EXTENDED CUT)
 * Renders a ~22s animated Kaiju sequence on HTML5 Canvas:
 *
 *   PHASE 1 — THE SILENCE (0 – 3s)
 *     Pure darkness, distant low rumble, tiny embers drift in pitch black
 *
 *   PHASE 2 — FIRST SIGNS (3 – 6s)
 *     Maroon mist slowly rises, faint city silhouette fades in,
 *     seismic tremors begin, ground shakes subtly
 *
 *   PHASE 3 — AWAKENING (6 – 9.5s)
 *     Crimson eye ignites with pulse rings, searchlights sweep desperately,
 *     lightning flashes illuminate the monster briefly, rain starts falling
 *
 *   PHASE 4 — THE RISE (9.5 – 13s)
 *     Godzilla rises slowly from behind the city skyline,
 *     massive camera push-in, buildings cast in shadow,
 *     ash intensifies, second rumble/roar
 *
 *   PHASE 5 — CHARGING (13 – 15.5s)
 *     Dorsal spines ignite one by one (slower, more dramatic),
 *     energy hum builds, screen trembles, rain glows red
 *
 *   PHASE 6 — ATOMIC BREATH (15.5 – 18.5s)
 *     Jaw opens, massive atomic breath beam fires,
 *     explosive flash, shockwave rings, buildings rim-lit,
 *     screen shake at maximum, roar blast audio
 *
 *   PHASE 7 — THE REVEAL (18.5 – 22s)
 *     Flash fades to dark, text sequence:
 *     "SESUATU YANG BESAR AKAN DATANG..." → "CESARANI" glitch reveal
 *     → "SELAMAT DATANG DI DUNIAKU" → [MASUK KE DUNIAKU] button
 *
 *   Features:
 *   - Play/Pause toggle button
 *   - Phase indicator showing current act
 *   - Rewind/replay capability
 *   - Progress bar with phase markers
 *   - Lightning system with fork patterns
 *   - Rain particle system
 *   - Shockwave ring effects
 */
window.CesaraniIntro = (() => {
  const SESSION_KEY = 'cesarani_intro_seen';
  const DURATION_MS = 22000;

  const stage = document.getElementById('intro-stage');
  const canvas = document.getElementById('intro-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const flashEl = document.getElementById('intro-flash');
  const progressBar = document.getElementById('intro-progress-bar');

  const pretitleEl = document.getElementById('intro-pretitle');
  const titleEl = document.getElementById('intro-title');
  const subtitleEl = document.getElementById('intro-subtitle');
  const ctaWrapEl = document.getElementById('intro-cta-wrap');

  const soundBtn = document.getElementById('intro-sound-btn');
  const soundLabel = document.getElementById('intro-sound-label');
  const skipBtn = document.getElementById('skip-intro-btn');
  const enterBtn = document.getElementById('enter-world-btn');
  const curtain = document.getElementById('transition-curtain');
  const mainProfile = document.getElementById('main-profile');

  const pauseBtn = document.getElementById('intro-pause-btn');
  const phaseLabel = document.getElementById('intro-phase-label');

  let rafId = null;
  let startTime = 0;
  let isPlaying = false;
  let isPaused = false;
  let pausedElapsed = 0;
  let audioCuesFired = {};
  let buildings = [];
  let embers = [];
  let fogBlobs = [];
  let rainDrops = [];
  let lightningFlashes = [];
  let shockwaveRings = [];
  let onCompleteCallback = null;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Utility ---- */
  function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }
  function lerp(a, b, t) { return a + (b - a) * clamp(t, 0, 1); }
  function easeOutCubic(t) { const x = clamp(t, 0, 1); return 1 - Math.pow(1 - x, 3); }
  function easeInOutQuad(t) { const x = clamp(t, 0, 1); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }

  /* ---- Phase names ---- */
  const PHASES = [
    { start: 0, end: 3, name: 'KEHENINGAN' },
    { start: 3, end: 6, name: 'TANDA PERTAMA' },
    { start: 6, end: 9.5, name: 'KEBANGKITAN' },
    { start: 9.5, end: 13, name: 'KEMUNCULAN' },
    { start: 13, end: 15.5, name: 'PENGISIAN ENERGI' },
    { start: 15.5, end: 18.5, name: 'NAPAS ATOMIK' },
    { start: 18.5, end: 22, name: 'TERUNGKAP' }
  ];

  function getCurrentPhase(sec) {
    for (let i = PHASES.length - 1; i >= 0; i--) {
      if (sec >= PHASES[i].start) return PHASES[i];
    }
    return PHASES[0];
  }

  /* ---- Scene entities ---- */
  function setupSceneEntities(w, h) {
    buildings = [];
    const count = Math.max(22, Math.floor(w / 45));
    for (let i = 0; i < count; i++) {
      const bw = (w / count) * (0.85 + Math.random() * 0.65);
      const bx = (i / count) * w - bw * 0.15;
      const bh = h * (0.16 + Math.random() * 0.34);
      const layer = i % 2 === 0 ? 0 : 1;
      const windows = [];
      const cols = Math.max(2, Math.floor(bw / 14));
      const rows = Math.max(4, Math.floor(bh / 18));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (Math.random() < 0.22) {
            windows.push({ rx: (c + 0.35) / cols, ry: (r + 0.3) / rows, warm: Math.random() < 0.35 });
          }
        }
      }
      buildings.push({ x: bx, w: bw, h: bh, layer, antenna: Math.random() < 0.35, windows });
    }

    embers = [];
    const emberCount = Math.min(140, Math.floor((w * h) / 11000));
    for (let i = 0; i < emberCount; i++) {
      embers.push({
        x: Math.random() * w, y: Math.random() * h,
        r: 0.8 + Math.random() * 2.2,
        vx: (Math.random() - 0.35) * 0.6,
        vy: -(0.35 + Math.random() * 1.1),
        alpha: 0.2 + Math.random() * 0.65,
        crimson: Math.random() < 0.65
      });
    }

    fogBlobs = [];
    for (let i = 0; i < 14; i++) {
      fogBlobs.push({
        x: (i / 13) * w * 1.2 - w * 0.1,
        y: h * (0.64 + Math.random() * 0.28),
        rx: w * (0.22 + Math.random() * 0.2),
        ry: h * (0.1 + Math.random() * 0.08),
        speed: (i % 2 === 0 ? 1 : -1) * (8 + Math.random() * 14),
        alpha: 0.12 + Math.random() * 0.14
      });
    }

    // Rain particles
    rainDrops = [];
    const rainCount = Math.min(300, Math.floor((w * h) / 6000));
    for (let i = 0; i < rainCount; i++) {
      rainDrops.push({
        x: Math.random() * w, y: Math.random() * h,
        len: 12 + Math.random() * 22,
        speed: 600 + Math.random() * 400,
        alpha: 0.08 + Math.random() * 0.18
      });
    }
  }

  function resizeCanvas() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    setupSceneEntities(w, h);
  }

  /* ---- Draw functions ---- */
  function drawSkyAndAura(w, h, sec) {
    // Phase 1: pitch dark. Phase 2+: slowly reveal maroon sky
    const auraStrength = clamp((sec - 2.0) / 7.0, 0.0, 1);
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#040404');
    skyGrad.addColorStop(0.55, `rgba(38, 4, 12, ${0.45 * auraStrength})`);
    skyGrad.addColorStop(0.88, `rgba(110, 4, 24, ${0.55 * auraStrength})`);
    skyGrad.addColorStop(1, '#080808');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Behind-monster crimson bloom
    const bloomStrength = clamp((sec - 4) / 5, 0, 1);
    const cx = w * 0.48, cy = h * 0.56;
    const rad = Math.max(w, h) * 0.55;
    const bloom = ctx.createRadialGradient(cx, cy, 10, cx, cy, rad);
    bloom.addColorStop(0, `rgba(193, 18, 47, ${0.28 * bloomStrength})`);
    bloom.addColorStop(0.45, `rgba(90, 0, 16, ${0.22 * bloomStrength})`);
    bloom.addColorStop(1, 'rgba(8, 8, 8, 0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, w, h);
  }

  function drawSearchlights(w, h, sec) {
    const vis = clamp((sec - 5) / 2.0, 0, 1) * (1 - clamp((sec - 17) / 2, 0, 0.7));
    if (vis <= 0.01) return;

    for (let i = 0; i < 3; i++) {
      ctx.save();
      const origins = [w * 0.15, w * 0.5, w * 0.82];
      const originX = origins[i];
      const originY = h * 0.92;
      const baseAngle = [-0.5, -0.08, 0.45][i];
      const angle = baseAngle + Math.sin(sec * (0.7 + i * 0.3)) * 0.25;
      ctx.translate(originX, originY);
      ctx.rotate(angle);
      const beamGrad = ctx.createLinearGradient(0, 0, 0, -h * 0.95);
      beamGrad.addColorStop(0, `rgba(220, 120, 135, ${0.1 * vis})`);
      beamGrad.addColorStop(1, 'rgba(193, 18, 47, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(-w * 0.06, -h * 0.95);
      ctx.lineTo(w * 0.06, -h * 0.95);
      ctx.lineTo(6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawLightning(w, h, sec) {
    // Trigger lightning at specific dramatic moments
    const lightningTimes = [6.5, 7.8, 8.6, 11.2, 14.5];
    lightningTimes.forEach(t => {
      const diff = sec - t;
      if (diff >= 0 && diff < 0.15) {
        const intensity = 1 - (diff / 0.15);
        // Screen flash
        ctx.save();
        ctx.fillStyle = `rgba(200, 180, 220, ${0.12 * intensity})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();

        // Fork lightning bolt
        ctx.save();
        ctx.strokeStyle = `rgba(220, 200, 255, ${0.8 * intensity})`;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = 'rgba(180, 160, 255, 0.9)';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        const startX = w * (0.2 + (t % 3) * 0.25);
        let lx = startX, ly = 0;
        ctx.moveTo(lx, ly);
        const segments = 12;
        for (let s = 0; s < segments; s++) {
          lx += (Math.random() - 0.5) * 60;
          ly += h / segments * (0.6 + Math.random() * 0.4);
          ctx.lineTo(lx, ly);
          // Branch
          if (Math.random() < 0.35) {
            const bx = lx + (Math.random() - 0.5) * 100;
            const by = ly + 30 + Math.random() * 60;
            ctx.moveTo(lx, ly);
            ctx.lineTo(bx, by);
            ctx.moveTo(lx, ly);
          }
        }
        ctx.stroke();
        ctx.restore();
      }
    });
  }

  function drawRain(w, h, dtSec, sec) {
    // Rain fades in during phase 3 (from 6s)
    const rainIntensity = clamp((sec - 6) / 2, 0, 1) * (1 - clamp((sec - 18) / 1, 0, 1));
    if (rainIntensity <= 0.01) return;

    // During atomic breath, rain glows red
    const isBreath = sec >= 15.5 && sec < 18;
    const rainColor = isBreath ? '193, 60, 80' : '160, 170, 200';

    ctx.save();
    ctx.lineWidth = 1;
    rainDrops.forEach(drop => {
      drop.y += drop.speed * dtSec;
      drop.x -= 40 * dtSec; // slight wind
      if (drop.y > h) { drop.y = -drop.len; drop.x = Math.random() * w; }
      if (drop.x < -20) drop.x = w + 10;

      ctx.strokeStyle = `rgba(${rainColor}, ${drop.alpha * rainIntensity})`;
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - 3, drop.y + drop.len);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawSkyline(w, h, layerFilter, sec) {
    // City fades in slowly during phase 2
    const cityReveal = clamp((sec - 3) / 3, 0.0, 1);
    if (cityReveal <= 0.01) return;

    const blastFlash = sec > 15.5 && sec < 18 ? Math.sin(((sec - 15.5) / 2.5) * Math.PI) : 0;

    ctx.globalAlpha = cityReveal;
    buildings.forEach(b => {
      if (b.layer !== layerFilter) return;
      const topY = h - b.h;
      ctx.fillStyle = b.layer === 0 ? '#0d0709' : '#060506';
      ctx.fillRect(b.x, topY, b.w + 1, b.h + 4);

      if (b.antenna) {
        ctx.fillRect(b.x + b.w * 0.48, topY - 22, 2, 22);
        if (Math.sin(sec * 4 + b.x) > 0.2) {
          ctx.fillStyle = 'rgba(255, 40, 70, 0.85)';
          ctx.beginPath();
          ctx.arc(b.x + b.w * 0.48 + 1, topY - 23, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (blastFlash > 0.05) {
        ctx.strokeStyle = `rgba(255, 110, 130, ${0.45 * blastFlash})`;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(b.x, topY, b.w, b.h);
      }

      // Flicker windows: power goes out at atomic breath
      b.windows.forEach(win => {
        const flickerOut = sec > 16 && Math.sin(b.x + win.rx * 20) > 0.3;
        if (flickerOut) return;
        ctx.fillStyle = win.warm
          ? `rgba(235, 130, 110, ${0.22 * cityReveal})`
          : `rgba(193, 18, 47, ${0.26 * cityReveal})`;
        ctx.fillRect(b.x + win.rx * b.w, topY + win.ry * b.h, 3, 4);
      });
    });
    ctx.globalAlpha = 1;
  }

  function drawGodzilla(w, h, sec) {
    // Godzilla slowly rises: starts at 4s, fully visible by 12s
    const emerge = easeOutCubic(clamp((sec - 4) / 8, 0, 1));
    const scaleFactor = Math.min(w / 1280, h / 720);
    const kaijuScale = Math.max(0.58, scaleFactor) * 1.18;

    const baseX = w * 0.44;
    const baseY = lerp(h * 1.25, h * 0.96, emerge);

    if (emerge <= 0.01) return;

    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.scale(kaijuScale, kaijuScale);

    // Body silhouette
    const bodyGrad = ctx.createLinearGradient(-120, -560, 120, 0);
    bodyGrad.addColorStop(0, '#070506');
    bodyGrad.addColorStop(0.7, '#0b0507');
    bodyGrad.addColorStop(1, '#14060a');

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-460, 20);
    ctx.quadraticCurveTo(-310, -45, -210, -140);
    ctx.bezierCurveTo(-185, -260, -125, -390, -55, -475);
    ctx.lineTo(-10, -525);
    ctx.lineTo(35, -545);
    ctx.lineTo(95, -532);
    ctx.lineTo(148, -504);
    ctx.lineTo(140, -486);

    const jawOpen = sec > 15.0 && sec < 18.5 ? 16 * Math.sin(clamp((sec - 15.0) / 3.5, 0, 1) * Math.PI) : 0;
    ctx.lineTo(95, -482);
    ctx.lineTo(138, -468 + jawOpen);
    ctx.lineTo(124, -452 + jawOpen);
    ctx.lineTo(72, -456 + jawOpen * 0.4);
    ctx.bezierCurveTo(96, -395, 130, -320, 118, -230);
    ctx.lineTo(165, -205);
    ctx.lineTo(150, -182);
    ctx.lineTo(104, -188);
    ctx.bezierCurveTo(135, -110, 145, -35, 165, 30);
    ctx.lineTo(-460, 30);
    ctx.closePath();
    ctx.fill();

    // Rim light during charging/firing
    const chargeIntensity = clamp((sec - 12.5) / 2, 0, 1) * (1 - clamp((sec - 18.3) / 0.8, 0, 1));
    if (chargeIntensity > 0.02) {
      ctx.strokeStyle = `rgba(193, 18, 47, ${0.5 * chargeIntensity})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Dorsal spines – ignite sequentially from 13s
    const spines = [
      { x: -205, y: -150, s: 0.72, a: -0.95 },
      { x: -182, y: -202, s: 0.88, a: -0.9 },
      { x: -158, y: -258, s: 1.05, a: -0.85 },
      { x: -132, y: -318, s: 1.25, a: -0.8 },
      { x: -102, y: -378, s: 1.35, a: -0.75 },
      { x: -72, y: -432, s: 1.15, a: -0.7 },
      { x: -42, y: -475, s: 0.92, a: -0.62 },
      { x: -15, y: -510, s: 0.68, a: -0.55 }
    ];

    spines.forEach((sp, idx) => {
      const triggerAt = 13.0 + idx * 0.25;
      const spineGlow = clamp((sec - triggerAt) / 0.45, 0, 1) * (1 - clamp((sec - 18.0) / 1, 0, 0.85));

      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.a);
      ctx.scale(sp.s, sp.s);

      if (spineGlow > 0.05) {
        ctx.shadowColor = '#c1122f';
        ctx.shadowBlur = 28 * spineGlow;
        ctx.fillStyle = `rgba(${Math.round(lerp(18, 255, spineGlow))}, ${Math.round(lerp(8, 70, spineGlow))}, ${Math.round(lerp(10, 95, spineGlow))}, 1)`;
      } else {
        ctx.fillStyle = '#090506';
      }

      ctx.beginPath();
      ctx.moveTo(-18, 12); ctx.lineTo(-8, -32); ctx.lineTo(0, -18);
      ctx.lineTo(10, -48); ctx.lineTo(18, -14); ctx.lineTo(28, -26); ctx.lineTo(22, 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    // Glowing eye – ignites at 6.5s with pulse rings
    const eyeGlow = clamp((sec - 6.5) / 1.0, 0, 1);
    if (eyeGlow > 0.01) {
      const eyeX = 82, eyeY = -512;
      const eyeRadius = 26 * eyeGlow;

      // Pulse ring effect on eye ignition
      if (sec >= 6.5 && sec < 8.0) {
        const pulseProgress = (sec - 6.5) / 1.5;
        for (let ring = 0; ring < 3; ring++) {
          const ringT = clamp(pulseProgress - ring * 0.2, 0, 1);
          if (ringT > 0 && ringT < 1) {
            ctx.strokeStyle = `rgba(255, 59, 92, ${0.5 * (1 - ringT)})`;
            ctx.lineWidth = 2 * (1 - ringT);
            ctx.beginPath();
            ctx.arc(eyeX, eyeY, 10 + ringT * 60, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      const eGrad = ctx.createRadialGradient(eyeX, eyeY, 1, eyeX, eyeY, eyeRadius);
      eGrad.addColorStop(0, `rgba(255, 220, 225, ${eyeGlow})`);
      eGrad.addColorStop(0.28, `rgba(255, 35, 70, ${0.95 * eyeGlow})`);
      eGrad.addColorStop(0.65, `rgba(128, 0, 32, ${0.5 * eyeGlow})`);
      eGrad.addColorStop(1, 'rgba(128, 0, 32, 0)');
      ctx.fillStyle = eGrad;
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, eyeRadius, 0, Math.PI * 2);
      ctx.fill();

      // Eye slit
      ctx.fillStyle = `rgba(255, 235, 240, ${eyeGlow})`;
      ctx.beginPath();
      ctx.ellipse(eyeX, eyeY, 6.5, 2.3, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Atomic Breath (15.5s – 18s)
    if (sec >= 15.4 && sec <= 18.5) {
      const beamLife = clamp((sec - 15.4) / 0.3, 0, 1) * (1 - clamp((sec - 17.8) / 0.7, 0, 1));
      const mouthX = 128, mouthY = -480;
      const targetX = mouthX + 950, targetY = mouthY - 260;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // Outer plasma sheath
      ctx.strokeStyle = `rgba(128, 0, 32, ${0.75 * beamLife})`;
      ctx.lineWidth = (62 + Math.sin(sec * 45) * 10) * beamLife;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(mouthX, mouthY); ctx.lineTo(targetX, targetY); ctx.stroke();

      // Mid crimson beam
      ctx.strokeStyle = `rgba(193, 18, 47, ${0.95 * beamLife})`;
      ctx.lineWidth = (32 + Math.sin(sec * 60) * 5) * beamLife;
      ctx.beginPath(); ctx.moveTo(mouthX, mouthY); ctx.lineTo(targetX, targetY); ctx.stroke();

      // White-hot core
      ctx.strokeStyle = `rgba(255, 230, 235, ${beamLife})`;
      ctx.lineWidth = 12 * beamLife;
      ctx.beginPath(); ctx.moveTo(mouthX, mouthY); ctx.lineTo(targetX, targetY); ctx.stroke();

      // Mouth energy flare
      const flare = ctx.createRadialGradient(mouthX, mouthY, 2, mouthX, mouthY, 95 * beamLife);
      flare.addColorStop(0, `rgba(255, 240, 245, ${beamLife})`);
      flare.addColorStop(0.35, `rgba(193, 18, 47, ${0.9 * beamLife})`);
      flare.addColorStop(1, 'rgba(128, 0, 32, 0)');
      ctx.fillStyle = flare;
      ctx.beginPath(); ctx.arc(mouthX, mouthY, 95 * beamLife, 0, Math.PI * 2); ctx.fill();

      ctx.restore();

      // Shockwave ring from breath impact
      if (sec >= 15.8 && sec < 17.5) {
        const shockT = (sec - 15.8) / 1.7;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 100, 130, ${0.4 * (1 - shockT)})`;
        ctx.lineWidth = 3 * (1 - shockT);
        ctx.beginPath();
        ctx.arc(mouthX + 400, mouthY - 100, shockT * 300, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  function drawFog(w, h, dtSec, sec) {
    const fogVis = clamp((sec - 2) / 3, 0.0, 1);
    if (fogVis <= 0.01) return;
    fogBlobs.forEach(f => {
      f.x += f.speed * dtSec;
      if (f.x - f.rx > w) f.x = -f.rx;
      if (f.x + f.rx < 0) f.x = w + f.rx;

      const grad = ctx.createRadialGradient(f.x, f.y, 10, f.x, f.y, f.rx);
      grad.addColorStop(0, `rgba(128, 0, 32, ${f.alpha * fogVis})`);
      grad.addColorStop(0.6, `rgba(90, 0, 16, ${f.alpha * 0.55 * fogVis})`);
      grad.addColorStop(1, 'rgba(8, 8, 8, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, f.rx, f.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawEmbers(w, h, dtSec, sec) {
    // Embers visible from phase 1 but very faint, intensify over time
    const baseAlpha = clamp(sec / 5, 0.15, 1);
    const boost = sec > 15.5 && sec < 18.5 ? 3.0 : (sec > 13 ? 1.5 : 1);
    embers.forEach(p => {
      p.x += p.vx * boost * dtSec * 60;
      p.y += p.vy * boost * dtSec * 60;
      if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
      if (p.x > w + 10) p.x = -10;
      if (p.x < -10) p.x = w + 10;

      ctx.fillStyle = p.crimson
        ? `rgba(220, 30, 65, ${p.alpha * baseAlpha})`
        : `rgba(180, 150, 155, ${p.alpha * 0.55 * baseAlpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  /* ---- Timeline Cues ---- */
  function triggerTimelineCues(elapsedMs) {
    const sec = elapsedMs / 1000;

    // Phase label update
    if (phaseLabel) {
      const phase = getCurrentPhase(sec);
      const phaseIdx = PHASES.indexOf(phase) + 1;
      phaseLabel.textContent = `FASE ${phaseIdx} — ${phase.name}`;
    }

    // Audio cues
    if (sec >= 1.0 && !audioCuesFired.rumble1) {
      audioCuesFired.rumble1 = true;
      window.KaijuAudio?.playDistantRumble();
    }

    if (sec >= 6.5 && !audioCuesFired.eyeIgnite) {
      audioCuesFired.eyeIgnite = true;
      window.KaijuAudio?.playChargeHum();
    }

    if (sec >= 10.0 && !audioCuesFired.rumble2) {
      audioCuesFired.rumble2 = true;
      window.KaijuAudio?.playDistantRumble();
    }

    if (sec >= 13.0 && !audioCuesFired.charge) {
      audioCuesFired.charge = true;
      window.KaijuAudio?.playChargeHum();
    }

    if (sec >= 15.5 && !audioCuesFired.blast) {
      audioCuesFired.blast = true;
      window.KaijuAudio?.playAtomicBlast();
    }

    // Flash during atomic breath
    if (flashEl) {
      if (sec >= 15.5 && sec <= 18) {
        const pulse = Math.sin(((sec - 15.5) / 2.5) * Math.PI);
        flashEl.style.opacity = String(clamp(pulse * 0.72, 0, 0.72));
      } else if (sec >= 6.5 && sec < 6.65) {
        // Brief flash on eye ignition
        flashEl.style.opacity = String(clamp((6.65 - sec) / 0.15 * 0.25, 0, 0.25));
      } else {
        flashEl.style.opacity = '0';
      }
    }

    // Typography reveals (Phase 7)
    if (sec >= 19.0 && pretitleEl && !pretitleEl.classList.contains('is-visible')) {
      pretitleEl.classList.add('is-visible');
    }
    if (sec >= 19.8 && titleEl && !titleEl.classList.contains('is-visible')) {
      titleEl.classList.add('is-visible', 'is-glitching');
      setTimeout(() => titleEl.classList.remove('is-glitching'), 900);
    }
    if (sec >= 20.6 && subtitleEl && !subtitleEl.classList.contains('is-visible')) {
      subtitleEl.classList.add('is-visible');
    }
    if (sec >= 21.0 && ctaWrapEl && !ctaWrapEl.classList.contains('is-visible')) {
      ctaWrapEl.classList.add('is-visible');
    }
  }

  /* ---- Render loop ---- */
  let lastFrameTime = 0;

  function renderLoop(now) {
    if (!isPlaying || isPaused || !ctx) return;

    const elapsedMs = now - startTime;
    const elapsedSec = elapsedMs / 1000;
    const dtSec = lastFrameTime ? Math.min((now - lastFrameTime) / 1000, 0.05) : 0.016;
    lastFrameTime = now;

    const w = window.innerWidth;
    const h = window.innerHeight;

    // Progress bar
    if (progressBar) {
      progressBar.style.width = `${clamp((elapsedMs / DURATION_MS) * 100, 0, 100)}%`;
    }

    // Camera zoom & screen shake
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const camZoom = lerp(1.0, 1.14, easeOutCubic(elapsedSec / 18));
    let shakeX = 0, shakeY = 0;

    if (elapsedSec >= 15.5 && elapsedSec <= 18.0) {
      // Heavy shake during atomic breath
      const shakePower = 14 * (1 - clamp((elapsedSec - 15.5) / 2.5, 0, 1));
      shakeX = (Math.random() - 0.5) * 2 * shakePower;
      shakeY = (Math.random() - 0.5) * 2 * shakePower;
    } else if (elapsedSec >= 13 && elapsedSec < 15.5) {
      // Seismic tremor during charging
      shakeX = (Math.random() - 0.5) * 3.5;
      shakeY = (Math.random() - 0.5) * 3.5;
    } else if (elapsedSec >= 3 && elapsedSec < 6) {
      // Very subtle tremor during first signs
      shakeX = (Math.random() - 0.5) * 1.0;
      shakeY = (Math.random() - 0.5) * 1.0;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2 + shakeX, h / 2 + shakeY);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-w / 2, -h / 2);

    drawSkyAndAura(w, h, elapsedSec);
    drawSearchlights(w, h, elapsedSec);
    drawLightning(w, h, elapsedSec);
    drawSkyline(w, h, 0, elapsedSec);
    drawGodzilla(w, h, elapsedSec);
    drawSkyline(w, h, 1, elapsedSec);
    drawFog(w, h, dtSec, elapsedSec);
    drawRain(w, h, dtSec, elapsedSec);
    drawEmbers(w, h, dtSec, elapsedSec);

    ctx.restore();

    triggerTimelineCues(elapsedMs);

    rafId = requestAnimationFrame(renderLoop);
  }

  function resetTextCues() {
    pretitleEl?.classList.remove('is-visible');
    titleEl?.classList.remove('is-visible', 'is-glitching');
    subtitleEl?.classList.remove('is-visible');
    ctaWrapEl?.classList.remove('is-visible');
    if (progressBar) progressBar.style.width = '0%';
    if (flashEl) flashEl.style.opacity = '0';
    if (phaseLabel) phaseLabel.textContent = '';
  }

  /* ---- Transition to main site ---- */
  function revealMainProfile(withImpact) {
    isPlaying = false;
    isPaused = false;
    if (rafId) cancelAnimationFrame(rafId);

    try { sessionStorage.setItem(SESSION_KEY, 'true'); } catch (_) {}

    if (withImpact) {
      window.KaijuAudio?.playEnterImpact();
      curtain?.classList.add('is-active');
      setTimeout(() => {
        stage?.classList.add('is-leaving');
        mainProfile.hidden = false;
        document.body.classList.remove('intro-active');
        requestAnimationFrame(() => mainProfile.classList.add('is-visible'));
      }, 360);
      setTimeout(() => {
        stage?.classList.add('is-hidden');
        stage?.classList.remove('is-leaving');
        curtain?.classList.remove('is-active');
        if (typeof onCompleteCallback === 'function') onCompleteCallback();
      }, 1050);
    } else {
      stage?.classList.add('is-leaving');
      mainProfile.hidden = false;
      document.body.classList.remove('intro-active');
      requestAnimationFrame(() => mainProfile.classList.add('is-visible'));
      setTimeout(() => {
        stage?.classList.add('is-hidden');
        stage?.classList.remove('is-leaving');
        if (typeof onCompleteCallback === 'function') onCompleteCallback();
      }, 650);
    }
  }

  function showReducedMotionGate() {
    resizeCanvas();
    drawSkyAndAura(window.innerWidth, window.innerHeight, 10);
    drawSkyline(window.innerWidth, window.innerHeight, 0, 10);
    drawGodzilla(window.innerWidth, window.innerHeight, 10);
    drawSkyline(window.innerWidth, window.innerHeight, 1, 10);
    drawFog(window.innerWidth, window.innerHeight, 0, 10);

    pretitleEl?.classList.add('is-visible');
    titleEl?.classList.add('is-visible');
    subtitleEl?.classList.add('is-visible');
    ctaWrapEl?.classList.add('is-visible');
    if (progressBar) progressBar.style.width = '100%';
  }

  /* ---- Play/Pause ---- */
  function togglePause() {
    if (!isPlaying) return;

    if (isPaused) {
      // Resume
      isPaused = false;
      startTime = performance.now() - pausedElapsed;
      lastFrameTime = 0;
      rafId = requestAnimationFrame(renderLoop);
      if (pauseBtn) {
        pauseBtn.querySelector('.pause-label').textContent = 'JEDA';
        pauseBtn.classList.remove('is-paused');
      }
    } else {
      // Pause
      isPaused = true;
      pausedElapsed = performance.now() - startTime;
      if (rafId) cancelAnimationFrame(rafId);
      if (pauseBtn) {
        pauseBtn.querySelector('.pause-label').textContent = 'LANJUT';
        pauseBtn.classList.add('is-paused');
      }
    }
  }

  /* ---- Start/Replay ---- */
  function startIntro(forceReplay = false) {
    if (!stage || !canvas || !ctx) return;

    const params = new URLSearchParams(window.location.search);
    const urlForcesIntro = params.get('intro') === '1';
    let alreadySeen = false;
    try { alreadySeen = sessionStorage.getItem(SESSION_KEY) === 'true'; } catch (_) { alreadySeen = false; }

    if (!forceReplay && !urlForcesIntro && alreadySeen) {
      stage.classList.add('is-hidden');
      mainProfile.hidden = false;
      mainProfile.classList.add('is-visible');
      document.body.classList.remove('intro-active');
      if (typeof onCompleteCallback === 'function') onCompleteCallback();
      return;
    }

    // Prepare intro view
    mainProfile.classList.remove('is-visible');
    mainProfile.hidden = true;
    stage.classList.remove('is-hidden', 'is-leaving');
    document.body.classList.add('intro-active');
    resetTextCues();
    audioCuesFired = {};
    lastFrameTime = 0;
    isPaused = false;
    pausedElapsed = 0;

    if (pauseBtn) {
      pauseBtn.querySelector('.pause-label').textContent = 'JEDA';
      pauseBtn.classList.remove('is-paused');
    }

    if (prefersReducedMotion) {
      isPlaying = false;
      showReducedMotionGate();
      return;
    }

    resizeCanvas();
    startTime = performance.now();
    isPlaying = true;
    rafId = requestAnimationFrame(renderLoop);
  }

  function bindEvents() {
    window.addEventListener('resize', () => {
      if (isPlaying) resizeCanvas();
    });

    soundBtn?.addEventListener('click', () => {
      const next = !window.KaijuAudio?.isEnabled();
      window.KaijuAudio?.setEnabled(next);
      soundBtn.setAttribute('aria-pressed', String(next));
      if (soundLabel) soundLabel.textContent = next ? 'SUARA: ON' : 'SUARA: OFF';
      if (next && isPlaying) {
        window.KaijuAudio?.playDistantRumble();
      }
    });

    skipBtn?.addEventListener('click', () => revealMainProfile(false));
    enterBtn?.addEventListener('click', () => revealMainProfile(true));
    pauseBtn?.addEventListener('click', togglePause);

    window.addEventListener('keydown', (e) => {
      if (stage?.classList.contains('is-hidden')) return;
      if (e.key === 'Escape') {
        revealMainProfile(false);
      } else if (e.key === 'Enter' && ctaWrapEl?.classList.contains('is-visible')) {
        revealMainProfile(true);
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        togglePause();
      }
    });
  }

  function init(onComplete) {
    onCompleteCallback = onComplete;
    bindEvents();
    startIntro(false);
  }

  return {
    init,
    replay: () => startIntro(true)
  };
})();

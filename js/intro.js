/**
 * CESARANI — Godzilla Cinematic Opening Intro Director
 * Renders a ~8.8s animated Kaiju sequence on HTML5 Canvas:
 *   0.0 - 1.6s: Pitch dark, maroon mist, distant rumble
 *   1.6 - 3.6s: Dark city skyline, sweeping lights, crimson Godzilla eyes ignite
 *   3.6 - 5.4s: Slow camera push-in revealing giant Godzilla silhouette & ash particles
 *   5.4 - 6.6s: Sequential dorsal spine ignition
 *   6.6 - 8.0s: Maroon-crimson Atomic Breath beam + screen shake + shockwave flash
 *   7.5 - 8.8s: "SOMETHING BIG IS COMING..." -> "CESARANI" glitch reveal -> "WELCOME TO MY WORLD" + [ ENTER MY WORLD ]
 */
window.CesaraniIntro = (() => {
  const SESSION_KEY = 'cesarani_intro_seen';
  const DURATION_MS = 8800;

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

  let rafId = null;
  let startTime = 0;
  let isPlaying = false;
  let audioCuesFired = {};
  let buildings = [];
  let embers = [];
  let fogBlobs = [];
  let onCompleteCallback = null;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * clamp(t, 0, 1);
  }

  function easeOutCubic(t) {
    const x = clamp(t, 0, 1);
    return 1 - Math.pow(1 - x, 3);
  }

  function setupSceneEntities(w, h) {
    // Generate dark metropolitan skyline
    buildings = [];
    const count = Math.max(18, Math.floor(w / 52));
    for (let i = 0; i < count; i++) {
      const bw = (w / count) * (0.85 + Math.random() * 0.65);
      const bx = (i / count) * w - bw * 0.15;
      const bh = h * (0.16 + Math.random() * 0.34);
      const layer = i % 2 === 0 ? 0 : 1; // 0 = far, 1 = near
      const windows = [];
      const cols = Math.max(2, Math.floor(bw / 14));
      const rows = Math.max(4, Math.floor(bh / 18));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (Math.random() < 0.22) {
            windows.push({
              rx: (c + 0.35) / cols,
              ry: (r + 0.3) / rows,
              warm: Math.random() < 0.35
            });
          }
        }
      }
      buildings.push({ x: bx, w: bw, h: bh, layer, antenna: Math.random() < 0.35, windows });
    }

    // Floating embers & ash particles
    embers = [];
    const emberCount = Math.min(110, Math.floor((w * h) / 14000));
    for (let i = 0; i < emberCount; i++) {
      embers.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.8 + Math.random() * 2.2,
        vx: (Math.random() - 0.35) * 0.6,
        vy: -(0.35 + Math.random() * 1.1),
        alpha: 0.2 + Math.random() * 0.65,
        crimson: Math.random() < 0.65
      });
    }

    // Volumetric maroon fog blobs
    fogBlobs = [];
    for (let i = 0; i < 12; i++) {
      fogBlobs.push({
        x: (i / 11) * w * 1.2 - w * 0.1,
        y: h * (0.64 + Math.random() * 0.28),
        rx: w * (0.22 + Math.random() * 0.2),
        ry: h * (0.1 + Math.random() * 0.08),
        speed: (i % 2 === 0 ? 1 : -1) * (8 + Math.random() * 14),
        alpha: 0.12 + Math.random() * 0.14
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

  function drawSkyAndAura(w, h, elapsedSec) {
    const auraStrength = clamp((elapsedSec - 0.8) / 5.5, 0.05, 1);
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#040404');
    skyGrad.addColorStop(0.55, `rgba(38, 4, 12, ${0.45 * auraStrength})`);
    skyGrad.addColorStop(0.88, `rgba(110, 4, 24, ${0.55 * auraStrength})`);
    skyGrad.addColorStop(1, '#080808');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Distant red atmospheric bloom behind the monster
    const cx = w * 0.48;
    const cy = h * 0.56;
    const rad = Math.max(w, h) * 0.55;
    const bloom = ctx.createRadialGradient(cx, cy, 10, cx, cy, rad);
    bloom.addColorStop(0, `rgba(193, 18, 47, ${0.28 * auraStrength})`);
    bloom.addColorStop(0.45, `rgba(90, 0, 16, ${0.22 * auraStrength})`);
    bloom.addColorStop(1, 'rgba(8, 8, 8, 0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, w, h);
  }

  function drawSearchlights(w, h, elapsedSec) {
    const vis = clamp((elapsedSec - 1.5) / 1.5, 0, 1) * (1 - clamp((elapsedSec - 7.5) / 1.2, 0, 0.7));
    if (vis <= 0.01) return;

    for (let i = 0; i < 2; i++) {
      ctx.save();
      const originX = i === 0 ? w * 0.22 : w * 0.78;
      const originY = h * 0.92;
      const angle = (i === 0 ? -0.45 : 0.45) + Math.sin(elapsedSec * (0.9 + i * 0.35)) * 0.22;
      ctx.translate(originX, originY);
      ctx.rotate(angle);
      const beamGrad = ctx.createLinearGradient(0, 0, 0, -h * 0.95);
      beamGrad.addColorStop(0, `rgba(220, 120, 135, ${0.13 * vis})`);
      beamGrad.addColorStop(1, 'rgba(193, 18, 47, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(-w * 0.08, -h * 0.95);
      ctx.lineTo(w * 0.08, -h * 0.95);
      ctx.lineTo(6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawSkyline(w, h, layerFilter, elapsedSec) {
    const cityReveal = clamp((elapsedSec - 1.2) / 1.8, 0.15, 1);
    const blastFlash = elapsedSec > 6.6 && elapsedSec < 8.1 ? Math.sin(((elapsedSec - 6.6) / 1.5) * Math.PI) : 0;

    buildings.forEach((b) => {
      if (b.layer !== layerFilter) return;
      const topY = h - b.h;
      ctx.fillStyle = b.layer === 0 ? '#0d0709' : '#060506';
      ctx.fillRect(b.x, topY, b.w + 1, b.h + 4);

      if (b.antenna) {
        ctx.fillRect(b.x + b.w * 0.48, topY - 22, 2, 22);
        // Blinking red aviation beacon
        if (Math.sin(elapsedSec * 4 + b.x) > 0.2) {
          ctx.fillStyle = 'rgba(255, 40, 70, 0.85)';
          ctx.beginPath();
          ctx.arc(b.x + b.w * 0.48 + 1, topY - 23, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Building rim light during atomic breath
      if (blastFlash > 0.05) {
        ctx.strokeStyle = `rgba(255, 110, 130, ${0.45 * blastFlash})`;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(b.x, topY, b.w, b.h);
      }

      // Faint city windows
      b.windows.forEach((win) => {
        const flickerOut = elapsedSec > 6.7 && Math.sin(b.x + win.rx * 20) > 0.3;
        if (flickerOut) return;
        ctx.fillStyle = win.warm
          ? `rgba(235, 130, 110, ${0.22 * cityReveal})`
          : `rgba(193, 18, 47, ${0.26 * cityReveal})`;
        ctx.fillRect(b.x + win.rx * b.w, topY + win.ry * b.h, 3, 4);
      });
    });
  }

  function drawGodzilla(w, h, elapsedSec) {
    // Godzilla emerges between 1.6s and 5.2s, looms massive
    const emerge = easeOutCubic((elapsedSec - 1.5) / 3.2);
    const scaleFactor = Math.min(w / 1280, h / 720);
    const kaijuScale = Math.max(0.58, scaleFactor) * 1.18;

    const baseX = w * 0.44;
    const baseY = lerp(h * 1.08, h * 0.96, emerge);

    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.scale(kaijuScale, kaijuScale);

    // Godzilla body silhouette path (centered roughly around x=0, y=-540..0)
    const bodyGrad = ctx.createLinearGradient(-120, -560, 120, 0);
    bodyGrad.addColorStop(0, '#070506');
    bodyGrad.addColorStop(0.7, '#0b0507');
    bodyGrad.addColorStop(1, '#14060a');

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    // Tail sweeping left into fog
    ctx.moveTo(-460, 20);
    ctx.quadraticCurveTo(-310, -45, -210, -140);
    // Back & huge torso
    ctx.bezierCurveTo(-185, -260, -125, -390, -55, -475);
    // Neck & head facing slightly right
    ctx.lineTo(-10, -525);
    ctx.lineTo(35, -545);
    ctx.lineTo(95, -532);
    // Upper snout
    ctx.lineTo(148, -504);
    ctx.lineTo(140, -486);
    // Jaw opens slightly during atomic breath!
    const jawOpen = elapsedSec > 6.3 && elapsedSec < 8.2 ? 16 * Math.sin(clamp((elapsedSec - 6.3) / 1.9, 0, 1) * Math.PI) : 0;
    ctx.lineTo(95, -482);
    ctx.lineTo(138, -468 + jawOpen);
    ctx.lineTo(124, -452 + jawOpen);
    ctx.lineTo(72, -456 + jawOpen * 0.4);
    // Chest, massive arm & leg
    ctx.bezierCurveTo(96, -395, 130, -320, 118, -230);
    ctx.lineTo(165, -205);
    ctx.lineTo(150, -182);
    ctx.lineTo(104, -188);
    ctx.bezierCurveTo(135, -110, 145, -35, 165, 30);
    ctx.lineTo(-460, 30);
    ctx.closePath();
    ctx.fill();

    // Subtle crimson rim light along chest/face when charging or firing
    const chargeIntensity = clamp((elapsedSec - 5.2) / 1.3, 0, 1) * (1 - clamp((elapsedSec - 8.1) / 0.8, 0, 1));
    if (chargeIntensity > 0.02) {
      ctx.strokeStyle = `rgba(193, 18, 47, ${0.5 * chargeIntensity})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Jagged Dorsal Spines (9 plates from lower back up to neck)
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
      // Sequential ignition from tail (idx 0) to head (idx 7)
      const triggerAt = 5.2 + idx * 0.14;
      const spineGlow = clamp((elapsedSec - triggerAt) / 0.35, 0, 1) * (1 - clamp((elapsedSec - 8.0) / 0.7, 0, 0.85));

      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.a);
      ctx.scale(sp.s, sp.s);

      if (spineGlow > 0.05) {
        ctx.shadowColor = '#c1122f';
        ctx.shadowBlur = 24 * spineGlow;
        ctx.fillStyle = `rgba(${Math.round(lerp(18, 255, spineGlow))}, ${Math.round(lerp(8, 70, spineGlow))}, ${Math.round(lerp(10, 95, spineGlow))}, 1)`;
      } else {
        ctx.fillStyle = '#090506';
      }

      ctx.beginPath();
      ctx.moveTo(-18, 12);
      ctx.lineTo(-8, -32);
      ctx.lineTo(0, -18);
      ctx.lineTo(10, -48);
      ctx.lineTo(18, -14);
      ctx.lineTo(28, -26);
      ctx.lineTo(22, 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    // Glowing Crimson Eye (ignites around 1.6s!)
    const eyeGlow = clamp((elapsedSec - 1.55) / 0.65, 0, 1);
    if (eyeGlow > 0.01) {
      const eyeX = 82;
      const eyeY = -512;
      const eyeRadius = 26 * eyeGlow;
      const eGrad = ctx.createRadialGradient(eyeX, eyeY, 1, eyeX, eyeY, eyeRadius);
      eGrad.addColorStop(0, `rgba(255, 220, 225, ${eyeGlow})`);
      eGrad.addColorStop(0.28, `rgba(255, 35, 70, ${0.95 * eyeGlow})`);
      eGrad.addColorStop(0.65, `rgba(128, 0, 32, ${0.5 * eyeGlow})`);
      eGrad.addColorStop(1, 'rgba(128, 0, 32, 0)');
      ctx.fillStyle = eGrad;
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, eyeRadius, 0, Math.PI * 2);
      ctx.fill();

      // Sharp reptilian eye slit
      ctx.fillStyle = `rgba(255, 235, 240, ${eyeGlow})`;
      ctx.beginPath();
      ctx.ellipse(eyeX, eyeY, 6.5, 2.3, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Atomic Breath Beam from mouth (6.6s - 8.0s)
    if (elapsedSec >= 6.55 && elapsedSec <= 8.2) {
      const beamLife = clamp((elapsedSec - 6.55) / 0.25, 0, 1) * (1 - clamp((elapsedSec - 7.75) / 0.45, 0, 1));
      const mouthX = 128;
      const mouthY = -480;
      const targetX = mouthX + 950;
      const targetY = mouthY - 260;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // Outer maroon plasma sheath
      ctx.strokeStyle = `rgba(128, 0, 32, ${0.75 * beamLife})`;
      ctx.lineWidth = (58 + Math.sin(elapsedSec * 45) * 8) * beamLife;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mouthX, mouthY);
      ctx.lineTo(targetX, targetY);
      ctx.stroke();

      // Mid crimson beam
      ctx.strokeStyle = `rgba(193, 18, 47, ${0.95 * beamLife})`;
      ctx.lineWidth = (28 + Math.sin(elapsedSec * 60) * 4) * beamLife;
      ctx.beginPath();
      ctx.moveTo(mouthX, mouthY);
      ctx.lineTo(targetX, targetY);
      ctx.stroke();

      // White-hot core
      ctx.strokeStyle = `rgba(255, 230, 235, ${beamLife})`;
      ctx.lineWidth = 10 * beamLife;
      ctx.beginPath();
      ctx.moveTo(mouthX, mouthY);
      ctx.lineTo(targetX, targetY);
      ctx.stroke();

      // Mouth energy flare
      const flare = ctx.createRadialGradient(mouthX, mouthY, 2, mouthX, mouthY, 85 * beamLife);
      flare.addColorStop(0, `rgba(255, 240, 245, ${beamLife})`);
      flare.addColorStop(0.35, `rgba(193, 18, 47, ${0.9 * beamLife})`);
      flare.addColorStop(1, 'rgba(128, 0, 32, 0)');
      ctx.fillStyle = flare;
      ctx.beginPath();
      ctx.arc(mouthX, mouthY, 85 * beamLife, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    ctx.restore();
  }

  function drawFog(w, h, dtSec, elapsedSec) {
    const fogVis = clamp(elapsedSec / 1.8, 0.25, 1);
    fogBlobs.forEach((f) => {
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

  function drawEmbers(w, h, dtSec, elapsedSec) {
    const boost = elapsedSec > 6.5 && elapsedSec < 8.1 ? 2.8 : 1;
    embers.forEach((p) => {
      p.x += p.vx * boost * dtSec * 60;
      p.y += p.vy * boost * dtSec * 60;
      if (p.y < -10) {
        p.y = h + 10;
        p.x = Math.random() * w;
      }
      if (p.x > w + 10) p.x = -10;
      if (p.x < -10) p.x = w + 10;

      ctx.fillStyle = p.crimson
        ? `rgba(220, 30, 65, ${p.alpha})`
        : `rgba(180, 150, 155, ${p.alpha * 0.55})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function triggerTimelineCues(elapsedMs) {
    const sec = elapsedMs / 1000;

    if (sec >= 0.4 && !audioCuesFired.rumble) {
      audioCuesFired.rumble = true;
      window.KaijuAudio?.playDistantRumble();
    }

    if (sec >= 5.2 && !audioCuesFired.charge) {
      audioCuesFired.charge = true;
      window.KaijuAudio?.playChargeHum();
    }

    if (sec >= 6.55 && !audioCuesFired.blast) {
      audioCuesFired.blast = true;
      window.KaijuAudio?.playAtomicBlast();
    }

    // Flash intensity around atomic breath climax
    if (flashEl) {
      if (sec >= 6.6 && sec <= 7.85) {
        const pulse = Math.sin(((sec - 6.6) / 1.25) * Math.PI);
        flashEl.style.opacity = String(clamp(pulse * 0.72, 0, 0.72));
      } else {
        flashEl.style.opacity = '0';
      }
    }

    // Typography reveals
    if (sec >= 7.35 && pretitleEl && !pretitleEl.classList.contains('is-visible')) {
      pretitleEl.classList.add('is-visible');
    }

    if (sec >= 7.9 && titleEl && !titleEl.classList.contains('is-visible')) {
      titleEl.classList.add('is-visible', 'is-glitching');
      setTimeout(() => titleEl.classList.remove('is-glitching'), 700);
    }

    if (sec >= 8.35 && subtitleEl && !subtitleEl.classList.contains('is-visible')) {
      subtitleEl.classList.add('is-visible');
    }

    if (sec >= 8.55 && ctaWrapEl && !ctaWrapEl.classList.contains('is-visible')) {
      ctaWrapEl.classList.add('is-visible');
    }
  }

  let lastFrameTime = 0;

  function renderLoop(now) {
    if (!isPlaying || !ctx) return;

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
    const camZoom = lerp(1.0, 1.11, easeOutCubic(elapsedSec / 7.5));
    let shakeX = 0;
    let shakeY = 0;

    if (elapsedSec >= 6.55 && elapsedSec <= 8.0) {
      const shakePower = 11 * (1 - clamp((elapsedSec - 6.55) / 1.45, 0, 1));
      shakeX = (Math.random() - 0.5) * 2 * shakePower;
      shakeY = (Math.random() - 0.5) * 2 * shakePower;
    } else if (elapsedSec >= 5.2 && elapsedSec < 6.55) {
      // Subtle seismic tremor during dorsal charge
      shakeX = (Math.random() - 0.5) * 2.2;
      shakeY = (Math.random() - 0.5) * 2.2;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2 + shakeX, h / 2 + shakeY);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-w / 2, -h / 2);

    drawSkyAndAura(w, h, elapsedSec);
    drawSearchlights(w, h, elapsedSec);
    drawSkyline(w, h, 0, elapsedSec); // Distant city layer
    drawGodzilla(w, h, elapsedSec);
    drawSkyline(w, h, 1, elapsedSec); // Foreground city layer
    drawFog(w, h, dtSec, elapsedSec);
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
  }

  function revealMainProfile(withImpact) {
    isPlaying = false;
    if (rafId) cancelAnimationFrame(rafId);

    try {
      sessionStorage.setItem(SESSION_KEY, 'true');
    } catch (_) {
      // Ignore storage errors in restricted environments
    }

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
    // Render one atmospheric still frame at 4.5s state
    drawSkyAndAura(window.innerWidth, window.innerHeight, 4.5);
    drawSkyline(window.innerWidth, window.innerHeight, 0, 4.5);
    drawGodzilla(window.innerWidth, window.innerHeight, 4.5);
    drawSkyline(window.innerWidth, window.innerHeight, 1, 4.5);
    drawFog(window.innerWidth, window.innerHeight, 0, 4.5);

    pretitleEl?.classList.add('is-visible');
    titleEl?.classList.add('is-visible');
    subtitleEl?.classList.add('is-visible');
    ctaWrapEl?.classList.add('is-visible');
    if (progressBar) progressBar.style.width = '100%';
  }

  function startIntro(forceReplay = false) {
    if (!stage || !canvas || !ctx) return;

    const params = new URLSearchParams(window.location.search);
    const urlForcesIntro = params.get('intro') === '1';
    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(SESSION_KEY) === 'true';
    } catch (_) {
      alreadySeen = false;
    }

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
      if (soundLabel) soundLabel.textContent = next ? 'SOUND: ON' : 'SOUND: OFF';
      if (next && isPlaying) {
        window.KaijuAudio?.playDistantRumble();
      }
    });

    skipBtn?.addEventListener('click', () => {
      revealMainProfile(false);
    });

    enterBtn?.addEventListener('click', () => {
      revealMainProfile(true);
    });

    // Keyboard shortcut: Enter when CTA is visible, Escape to skip
    window.addEventListener('keydown', (e) => {
      if (stage?.classList.contains('is-hidden')) return;
      if (e.key === 'Escape') {
        revealMainProfile(false);
      } else if (e.key === 'Enter' && ctaWrapEl?.classList.contains('is-visible')) {
        revealMainProfile(true);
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

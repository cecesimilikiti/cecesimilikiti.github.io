/**
 * CESARANI — Main Profile Interactions & Effects
 * Handles ambient particles, parallax hero, cursor-glow cards,
 * scroll reveals, animated skill bars, gallery lightbox, and navigation.
 */
(() => {
  const header = document.getElementById('site-header');
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const replayBtns = [
    document.getElementById('replay-intro-btn'),
    document.getElementById('mobile-replay-btn'),
    document.getElementById('footer-replay-btn')
  ].filter(Boolean);

  let ambientInitialized = false;
  let profileEffectsInitialized = false;

  /* ------------------------------------------------------------------------
     1. Ambient Background Particles
     ------------------------------------------------------------------------ */
  function initAmbientParticles() {
    if (ambientInitialized) return;
    ambientInitialized = true;

    const canvas = document.getElementById('ambient-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let w = 0;
    let h = 0;
    let particles = [];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(55, Math.floor((w * h) / 26000));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.7 + Math.random() * 1.8,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -(0.15 + Math.random() * 0.45),
        alpha: 0.15 + Math.random() * 0.45
      }));
    }

    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        if (p.x > w + 10) p.x = -10;
        if (p.x < -10) p.x = w + 10;

        ctx.fillStyle = `rgba(193, 18, 47, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }

    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     2. Scroll Reveal & Skill Progress Bars
     ------------------------------------------------------------------------ */
  function initObservers() {
    const revealEls = document.querySelectorAll('.reveal-item');
    const skillCards = document.querySelectorAll('.skill-card');

    if (!('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-revealed'));
      skillCards.forEach((card) => {
        const fill = card.querySelector('.skill-fill');
        if (fill) fill.style.width = `${card.dataset.skillLevel || 80}%`;
      });
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    revealEls.forEach((el) => revealObserver.observe(el));

    const skillObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const card = entry.target;
            const fill = card.querySelector('.skill-fill');
            if (fill) {
              fill.style.width = `${card.dataset.skillLevel || 80}%`;
            }
            skillObserver.unobserve(card);
          }
        });
      },
      { threshold: 0.3 }
    );

    skillCards.forEach((card) => skillObserver.observe(card));
  }

  /* ------------------------------------------------------------------------
     3. Cursor Spotlight on Glow Cards & Subtle Hero Parallax
     ------------------------------------------------------------------------ */
  function initInteractiveEffects() {
    document.querySelectorAll('.glow-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mouse-x', `${x}%`);
        card.style.setProperty('--mouse-y', `${y}%`);
      });
    });

    const parallaxEls = document.querySelectorAll('[data-parallax]');
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.addEventListener(
      'scroll',
      () => {
        const scrollY = window.scrollY;
        if (header) {
          header.classList.toggle('is-scrolled', scrollY > 36);
        }

        if (!prefersReduced) {
          parallaxEls.forEach((el) => {
            const speed = parseFloat(el.dataset.parallax || '0.2');
            el.style.transform = `translate3d(0, ${scrollY * speed}px, 0)`;
          });
        }
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     4. Gallery Lightbox Modal
     ------------------------------------------------------------------------ */
  function initLightbox() {
    const lightbox = document.getElementById('gallery-lightbox');
    const preview = document.getElementById('lightbox-preview');
    const catEl = document.getElementById('lightbox-cat');
    const titleEl = document.getElementById('lightbox-title');
    const closeBtn = document.getElementById('lightbox-close');
    const backdrop = lightbox?.querySelector('.lightbox-backdrop');

    if (!lightbox || !preview) return;

    function openLightbox(item) {
      const media = item.querySelector('.gallery-media');
      preview.innerHTML = '';
      if (media) {
        const clone = media.cloneNode(true);
        preview.appendChild(clone);
      }
      if (catEl) catEl.textContent = item.dataset.category || '';
      if (titleEl) titleEl.textContent = item.dataset.title || '';
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      closeBtn?.focus();
    }

    function closeLightbox() {
      lightbox.hidden = true;
      document.body.style.overflow = '';
    }

    document.querySelectorAll('.gallery-item').forEach((item) => {
      item.addEventListener('click', () => openLightbox(item));
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(item);
        }
      });
    });

    closeBtn?.addEventListener('click', closeLightbox);
    backdrop?.addEventListener('click', closeLightbox);
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !lightbox.hidden) {
        closeLightbox();
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. Navigation, Mobile Drawer & Replay Intro
     ------------------------------------------------------------------------ */
  function initNavigation() {
    function closeDrawer() {
      if (!mobileDrawer || !mobileMenuBtn) return;
      mobileDrawer.hidden = true;
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
    }

    mobileMenuBtn?.addEventListener('click', () => {
      const nextOpen = mobileDrawer.hidden;
      mobileDrawer.hidden = !nextOpen;
      mobileMenuBtn.setAttribute('aria-expanded', String(nextOpen));
    });

    document.querySelectorAll('.mobile-nav-link').forEach((link) => {
      link.addEventListener('click', closeDrawer);
    });

    replayBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        closeDrawer();
        window.scrollTo({ top: 0, behavior: 'auto' });
        window.CesaraniIntro?.replay();
      });
    });
  }

  function activateProfileEffects() {
    initAmbientParticles();
    if (profileEffectsInitialized) return;
    profileEffectsInitialized = true;

    initObservers();
    initInteractiveEffects();
    initLightbox();
    initNavigation();
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.CesaraniIntro?.init(activateProfileEffects);
  });
})();

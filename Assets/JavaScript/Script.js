    (() => {
      'use strict';

      const CLIP_URL = new URL('Assets/Video/Morello-House-Hero-Video.mp4', window.location.href).href;
      const STILL_URL = 'Assets/Image/morello-still.webp';

      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      window.scrollTo(0, 0);

      /* Math helpers */
      const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
      const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
      const lerp = (a, b, t) => a + (b - a) * t;
      const ss = t => t * t * (3 - 2 * t);
      const eo3 = t => 1 - Math.pow(1 - t, 3);
      const eio = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

      /* Reduced motion */
      const rmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      let reducedMotion = rmQuery.matches;
      rmQuery.addEventListener('change', e => { reducedMotion = e.matches; });

      /* DOM refs */
      const root = document.documentElement;
      const spacer = document.getElementById('spacer');
      const nav = document.getElementById('nav');
      const shadow = document.getElementById('shadow');
      const canvas = document.getElementById('gl');

      const bg1 = document.querySelector('.bg1');
      const bg2 = document.querySelector('.bg2');
      const bg3 = document.querySelector('.bg3');
      const bg4 = document.querySelector('.bg4');

      const t1 = document.getElementById('t1');
      const t2 = document.getElementById('t2');
      const t3 = document.getElementById('t3');
      const t4 = document.getElementById('t4');

      const g4 = document.getElementById('g4');
      const g5 = document.getElementById('g5');
      const h5a = document.getElementById('h5a');
      const h5b = document.getElementById('h5b');

      /* Prevent default on in-page # links */
      document.addEventListener('click', e => {
        const a = e.target.closest('a[href="#"]');
        if (a) e.preventDefault();
      });

      /* Section 1 text reveal */
      const reveals = t1.querySelectorAll('.reveal');
      if (!reducedMotion) {
        const triggerReveal = () => reveals.forEach(el => el.classList.add('go'));
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(triggerReveal);
        } else {
          triggerReveal();
        }
        setTimeout(() => {
          reveals.forEach(el => {
            if (parseFloat(getComputedStyle(el).opacity) < 0.99) el.classList.add('force');
          });
        }, 2500);
      }

      /* Viewport & layout geometry */
      let W = window.innerWidth;
      let H = window.innerHeight;
      let DPR = Math.min(window.devicePixelRatio || 1, 2);
      let u = 1;
      let isMobile = false;
      let NAVH = 74;
      let H2 = Math.round(H * 0.65);
      let MAXA = H + H2;

      /* Target & frame anchor cache */
      let bCx = 0, bCy = 0, bTw = 0;
      let bFx = 0, bFy = 0, bFw = 0;
      let pFx = 0, pFy = 0, pFw = 0;

      function layout() {
        W = window.innerWidth;
        H = window.innerHeight;
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        u = Math.min(W / 1440, H / 900);
        isMobile = W <= 820 || (H >= W && W <= 1100);

        NAVH = isMobile ? 64 : Math.round(74 * u);
        H2 = isMobile ? H : Math.round(H * 0.65);
        MAXA = H + H2;

        root.style.setProperty('--u', u + 'px');
        spacer.style.height = (MAXA + H) + 'px';

        bg1.style.height = t1.style.height = H + 'px';
        bg2.style.height = t2.style.height = H2 + 'px';
        bg3.style.height = t3.style.height = H + 'px';
        bg4.style.height = t4.style.height = H + 'px';

        if (isMobile) {
          const hy = Math.round(Math.max(84, 0.115 * H)) + 'px';
          const cb = Math.round(0.095 * H) + 'px';
          const db = Math.round(0.045 * H) + 'px';
          const chb = Math.round(0.03 * H) + 'px';
          const cy = Math.round(0.5 * H - 24) + 'px';
          root.style.setProperty('--hy', hy);
          root.style.setProperty('--cb', cb);
          root.style.setProperty('--db', db);
          root.style.setProperty('--chb', chb);
          root.style.setProperty('--cy', cy);

          t2.style.removeProperty('--hy');
          t2.style.removeProperty('--cb');
          t2.style.removeProperty('--db');
          t2.style.removeProperty('--chb');
          t2.style.removeProperty('--cy');
        } else {
          root.style.setProperty('--hy', Math.round(H * 0.165) + 'px');
          root.style.setProperty('--cb', Math.round(53 * u + H * 0.02) + 'px');
          root.style.setProperty('--db', Math.round(42 * u) + 'px');
          root.style.setProperty('--chb', Math.round(26 * u + H * 0.02) + 'px');
          root.style.setProperty('--cy', Math.round(H * 0.165 + 160 * u - 24 * u) + 'px');

          t2.style.setProperty('--hy', Math.round(H2 * 0.2 + NAVH * 0.2) + 'px');
          t2.style.setProperty('--cb', Math.round(H2 * 0.085) + 'px');
          t2.style.setProperty('--cy', Math.round(H2 * 0.2 + NAVH * 0.2 + 136 * u) + 'px');
          t2.style.setProperty('--db', Math.round(H2 * 0.045) + 'px');
          t2.style.setProperty('--chb', Math.round(H2 * 0.045) + 'px');
        }

        /* Bar & plate screen targets (§9.3) */
        let pCx, pCy, pTw;
        if (isMobile) {
          bCx = 0.5 * W; bCy = 0.47 * H; bTw = Math.min(0.78 * W, 0.34 * H);
          pCx = 0.5 * W; pCy = 0.55 * H; pTw = Math.min(0.96 * W, 0.50 * H);
        } else {
          bCx = 0.40 * W; bCy = 0.53 * H; bTw = Math.min(0.39 * W, 0.65 * H);
          pCx = 0.37 * W; pCy = 0.585 * H; pTw = Math.min(0.60 * W, 0.99 * H);
        }

        bFw = bTw / 0.37;
        bFx = bCx - 0.395 * bFw;
        bFy = bCy - 0.40 * (bFw * 9 / 16);

        pFw = pTw / 0.65;
        pFx = pCx - 0.455 * pFw;
        pFy = pCy - 0.57 * (pFw * 9 / 16);

        /* Floor shadow (§9.4) */
        const sw = bTw * 1.05;
        const sh = bTw * 0.13;
        shadow.style.width = sw + 'px';
        shadow.style.height = sh + 'px';
        shadow.style.left = (bCx - sw / 2 + bTw * 0.04) + 'px';
        shadow.style.top = (bCy + bTw * 0.36) + 'px';

        /* WebGL canvas size */
        const cw = Math.round(W * DPR);
        const ch = Math.round(H * DPR);
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }
      }

      layout();

      /* Lenis smooth scrolling (§6) */
      const lenis = new Lenis({
        duration: 1.25,
        easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 1,
        autoRaf: false,
      });
      lenis.stop();

      function onResize() {
        const wasInPhaseB = state > 3;
        layout();
        lenis.resize();
        if (wasInPhaseB) {
          lenis.scrollTo(MAXA, { immediate: true });
          lenis.stop();
        }
      }
      window.addEventListener('resize', onResize);
      window.addEventListener('orientationchange', () => setTimeout(onResize, 120));
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', onResize);
      }

      /* Story state (§7) */
      let state = 3;
      let Q1 = 0;
      let Q2 = 0;
      let P3 = 0;
      let P4 = 0;

      let introStarted = false;
      let introDone = false;
      let introT = 0;
      let introCT = 0;

      let anim = null; // { prop: 'P3'|'P4', from, to, start, end }
      let lastStep = -1e9;
      let pending = 0;
      let pendingTimer = 0;
      let atBottomSince = 0;

      if (reducedMotion) {
        introStarted = true;
        introDone = true;
        introCT = 2.04;
        lenis.start();
      }

      function startIntro() {
        if (introStarted) return;
        introStarted = true;
        introT = 0;
        if (reducedMotion || decodedCount === 0) {
          introDone = true;
          introCT = 2.04;
          lenis.start();
        }
      }

      /* 12s guarantee & 20s failsafe (§7.5) */
      setTimeout(() => {
        if (!introStarted) startIntro();
      }, 12000);

      setTimeout(() => {
        if (!introStarted) startIntro();
        if (!introDone) {
          introDone = true;
          introCT = 2.04;
          lenis.start();
        }
      }, 20000);

      function isAtBottom() {
        return !anim && lenis.scroll >= MAXA - 2 && Math.abs(lenis.velocity) < 0.5;
      }

      function startAnim(prop, target, baseDur) {
        const cur = prop === 'P3' ? P3 : P4;
        const dist = Math.abs(target - cur);
        if (dist < 1e-5) {
          if (prop === 'P3') P3 = target; else P4 = target;
          onAnimComplete(prop, target);
          return;
        }
        const durSec = reducedMotion
          ? 0.5
          : baseDur * dist * (target < cur ? 0.7 : 1);
        const now = performance.now();
        anim = {
          prop,
          from: cur,
          to: target,
          start: now,
          end: now + durSec * 1000,
        };
      }

      function onAnimComplete(prop, target) {
        if (prop === 'P3' && target === 0) {
          state = 3;
          lenis.start();
        } else if (prop === 'P4' && target === 0) {
          state = 4;
        }
      }

      function finishAnim() {
        if (!anim) return;
        const { prop, to } = anim;
        if (prop === 'P3') P3 = to;
        else P4 = to;
        anim = null;
        onAnimComplete(prop, to);
      }

      function step(dir) {
        const now = performance.now();
        if (anim && now >= anim.end) finishAnim();

        if (state === 3) {
          if (dir < 0) return;
          if (!isAtBottom()) {
            pending = 0;
            return;
          }
          if (!atBottomSince) atBottomSince = now;
        }
        if (state === 5 && dir > 0 && (!anim || anim.to === 1)) {
          pending = 0;
          return;
        }

        const animLeft = anim ? Math.max(0, anim.end - now) : 0;
        const wait = Math.max(lastStep + 1100 - now, animLeft);
        const canStep3 = state !== 3 || (
          introDone &&
          Q2 >= 1 &&
          atBottomSince > 0 &&
          (now - atBottomSince > 250)
        );

        if (wait > 0 || !canStep3) {
          if (pending === dir && pendingTimer) return;
          pending = dir;
          clearTimeout(pendingTimer);
          pendingTimer = setTimeout(() => {
            pendingTimer = 0;
            const d = pending;
            pending = 0;
            if (d) step(d);
          }, Math.max(wait, 120));
          return;
        }

        pending = 0;
        clearTimeout(pendingTimer);
        pendingTimer = 0;
        lastStep = now;

        if (state === 3 && dir > 0) {
          state = 4;
          lenis.scrollTo(MAXA, { immediate: true });
          lenis.stop();
          startAnim('P3', 1, 1.75);
        } else if (state === 4 && dir > 0) {
          state = 5;
          lenis.stop();
          startAnim('P4', 1, 3.2);
        } else if (state === 4 && dir < 0) {
          startAnim('P3', 0, 1.75);
        } else if (state === 5 && dir < 0) {
          startAnim('P4', 0, 3.2);
        }
      }

      /* Chevron navigation (§7.4) */
      function nextSection() {
        if (!introDone) return;
        if (state === 4 || state === 5) {
          step(1);
          return;
        }
        const sc = lenis.scroll;
        if (sc < H - NAVH - 4) {
          lenis.scrollTo(isMobile ? H : H - Math.round(0.28 * H), { duration: 1.3 });
        } else if (sc < MAXA - 4) {
          lenis.scrollTo(MAXA, { duration: 1.1 });
        } else {
          if (sc < MAXA) lenis.scrollTo(MAXA, { immediate: true });
          step(1);
        }
      }

      document.querySelectorAll('.chev').forEach(btn => {
        btn.addEventListener('click', e => {
          e.preventDefault();
          nextSection();
        });
      });

      /* Wheel detector: impulse + sustained (§7.4) */
      let lastEvt = -1e9;
      let armed = true;
      const hist = [];

      window.addEventListener('wheel', e => {
        if (activeOverlay) return;
        if (state > 3 || !introDone) e.preventDefault();
        if (!introDone) return;

        let d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        if (e.deltaMode === 1) d *= 33;
        else if (e.deltaMode === 2) d *= H;

        const now = performance.now();
        const gap = now - lastEvt;
        lastEvt = now;

        const mag = Math.abs(d);
        if (mag < 1) return;

        if (gap > 180) {
          hist.length = 0;
          armed = true;
        }

        const prevSlice = hist.slice(-4);
        const prevCount = prevSlice.length;
        const avg = prevCount ? prevSlice.reduce((a, b) => a + b, 0) / prevCount : 0;
        const previous = hist.length ? hist[hist.length - 1] : 0;

        hist.push(mag);
        if (hist.length > 8) hist.shift();

        if (prevCount > 0 && mag < previous * 0.97) armed = true;

        const impulse = armed && (prevCount === 0 || mag > avg * 1.35 + 2);
        if (impulse) armed = false;

        const sustained = prevCount >= 2 && mag >= avg * 0.98 && mag >= 8 && (now - lastStep >= 1100);

        if (state === 3) {
          if (d > 0 && impulse && isAtBottom()) step(1);
        } else {
          if (impulse || sustained) step(d > 0 ? 1 : -1);
        }
      }, { passive: false });

      /* Touch gestures (§7.4) */
      let touchX = 0, touchY = 0, touchActive = false, touchStepped = false;

      window.addEventListener('touchstart', e => {
        if (activeOverlay) return;
        if (!e.touches.length) return;
        touchX = e.touches[0].clientX;
        touchY = e.touches[0].clientY;
        touchActive = true;
        touchStepped = false;
      }, { passive: true });

      window.addEventListener('touchmove', e => {
        if (activeOverlay) return;
        if (state > 3 || !introDone) e.preventDefault();
        if (!introDone || !touchActive || touchStepped || !e.touches.length) return;
        const dx = e.touches[0].clientX - touchX;
        const dy = touchY - e.touches[0].clientY;
        if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx)) {
          const dir = dy > 0 ? 1 : -1;
          if (state >= 4 || (state === 3 && dir > 0 && isAtBottom())) {
            touchStepped = true;
            step(dir);
          }
        }
      }, { passive: false });

      window.addEventListener('touchend', e => {
        if (activeOverlay) { touchActive = false; return; }
        if (!introDone || !touchActive || touchStepped || !e.changedTouches.length) {
          touchActive = false;
          return;
        }
        const dx = e.changedTouches[0].clientX - touchX;
        const dy = touchY - e.changedTouches[0].clientY;
        touchActive = false;
        if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx)) {
          const dir = dy > 0 ? 1 : -1;
          if (state >= 4 || (state === 3 && dir > 0 && isAtBottom())) {
            step(dir);
          }
        }
      }, { passive: true });

      /* Keyboard gestures (§7.4) */
      window.addEventListener('keydown', e => {
        if (e.key === 'Escape' && activeOverlay) {
          e.preventDefault();
          closeOverlay();
          return;
        }
        if (activeOverlay) return;
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const tag = e.target && e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

        let dir = 0;
        if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ' || e.code === 'Space') dir = 1;
        else if (e.key === 'ArrowUp' || e.key === 'PageUp') dir = -1;
        if (!dir) return;

        if (!introDone) {
          e.preventDefault();
          return;
        }
        if (state >= 4 || (state === 3 && dir > 0 && isAtBottom())) {
          e.preventDefault();
          step(dir);
        }
      });

      window.addEventListener('keyup', e => {
        if (activeOverlay) return;
        if ((e.key === ' ' || e.code === 'Space') && (state >= 4 || !introDone)) {
          e.preventDefault();
        }
      });

      /* Interactive Frontend Overlays: Search, Cart, Mobile Menu */
      const CATALOG = [
        { id: 'kirsch-bar', type: 'product', name: 'Signature Kirsch Cherry Bar', sub: '8-Square Hollow Milk Chocolate · 120 g', price: 18, keywords: 'cherry kirsch bar milk chocolate shell signature' },
        { id: 'dark-curls', type: 'product', name: 'Dark Curls Reserve Bar', sub: '70% Dark Shavings & Morello · 120 g', price: 22, keywords: 'dark curls shavings chocolate bar reserve' },
        { id: 'cellar-truffles', type: 'product', name: 'Cellar Aged Kirsch Truffles', sub: 'Hand-Dipped Box of 12 · 180 g', price: 34, keywords: 'cellar truffles kirsch box gift' },
        { id: 'tasting-trio', type: 'product', name: 'Morello Tasting Trio', sub: 'Three Signature Bars · Gift Tin', price: 54, keywords: 'gifts tasting trio set tin collection' },
        { id: 'chap-1', type: 'chapter', chapter: 1, name: '01 — Break the Ordinary', sub: 'Story · Hollow Chocolate Shell', keywords: 'story break ordinary shell' },
        { id: 'chap-2', type: 'chapter', chapter: 2, name: '02 — Red at Heart', sub: 'Story · Kirsch Cherry Pour', keywords: 'story red heart cherry syrup pour' },
        { id: 'chap-3', type: 'chapter', chapter: 3, name: '03 — Curls Within', sub: 'Story · Dark Chocolate Curls', keywords: 'story curls within dark chocolate' },
        { id: 'chap-4', type: 'chapter', chapter: 4, name: '04 — Sealed in Chocolate', sub: 'Story · Pure Chocolate Lid', keywords: 'story sealed chocolate lid' },
        { id: 'chap-5', type: 'chapter', chapter: 5, name: '05 — Cherry Inside', sub: 'Story · Made to Crack', keywords: 'story made crack cherry inside plate' },
      ];

      const ovBackdrop = document.getElementById('ov-backdrop');
      const searchDrawer = document.getElementById('search-drawer');
      const cartDrawer = document.getElementById('cart-drawer');
      const menuDrawer = document.getElementById('menu-drawer');
      const btnBurger = document.getElementById('btn-burger');
      const btnSearch = document.getElementById('btn-search');
      const btnBag = document.getElementById('btn-bag');
      const bagBadge = document.getElementById('bag-badge');
      const mnBagCount = document.getElementById('mn-bag-count');
      const searchInput = document.getElementById('search-input');
      const searchClear = document.getElementById('search-clear');
      const searchResults = document.getElementById('search-results');
      const cartBody = document.getElementById('cart-body');
      const cartFoot = document.getElementById('cart-foot');

      let activeOverlay = null;
      let lastTriggerEl = null;
      let cartCheckedOut = false;
      const cart = [
        { id: 'kirsch-bar', qty: 1 },
      ];

      const drawers = { search: searchDrawer, cart: cartDrawer, menu: menuDrawer };
      const triggers = { search: btnSearch, cart: btnBag, menu: btnBurger };

      function openOverlay(name, triggerEl) {
        if (activeOverlay === name) {
          closeOverlay();
          return;
        }
        if (activeOverlay) {
          const prev = drawers[activeOverlay];
          if (prev) {
            prev.classList.remove('open');
            prev.setAttribute('aria-hidden', 'true');
          }
          if (triggers[activeOverlay]) triggers[activeOverlay].setAttribute('aria-expanded', 'false');
        }
        activeOverlay = name;
        lastTriggerEl = triggerEl || triggers[name] || null;
        ovBackdrop.classList.add('open');
        ovBackdrop.setAttribute('aria-hidden', 'false');
        const el = drawers[name];
        if (el) {
          el.classList.add('open');
          el.setAttribute('aria-hidden', 'false');
        }
        if (triggers[name]) triggers[name].setAttribute('aria-expanded', 'true');
        lenis.stop();
        if (name === 'search') {
          renderSearch(searchInput ? searchInput.value : '');
          setTimeout(() => searchInput && searchInput.focus(), 60);
        } else if (name === 'cart') {
          cartCheckedOut = false;
          renderCart();
        }
      }

      function closeOverlay() {
        if (!activeOverlay) return;
        const el = drawers[activeOverlay];
        if (el) {
          el.classList.remove('open');
          el.setAttribute('aria-hidden', 'true');
        }
        if (triggers[activeOverlay]) triggers[activeOverlay].setAttribute('aria-expanded', 'false');
        ovBackdrop.classList.remove('open');
        ovBackdrop.setAttribute('aria-hidden', 'true');
        activeOverlay = null;
        if (introDone && state === 3) lenis.start();
        if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') lastTriggerEl.focus();
      }

      function jumpToChapter(chap) {
        closeOverlay();
        if (!introDone) return;
        if (chap <= 3) {
          anim = null;
          P3 = 0;
          P4 = 0;
          state = 3;
          lenis.start();
          const targetY = chap === 1 ? 0 : (chap === 2 ? (isMobile ? H : H - Math.round(0.28 * H)) : MAXA);
          lenis.scrollTo(targetY, { duration: reducedMotion ? 0 : 1.0 });
        } else if (chap === 4) {
          anim = null;
          Q1 = 1; Q2 = 1; P4 = 0;
          lenis.scrollTo(MAXA, { immediate: true });
          lenis.stop();
          state = 4;
          startAnim('P3', 1, 1.75);
        } else if (chap === 5) {
          anim = null;
          Q1 = 1; Q2 = 1; P3 = 1;
          lenis.scrollTo(MAXA, { immediate: true });
          lenis.stop();
          state = 5;
          startAnim('P4', 1, 3.2);
        }
      }

      function updateBagBadges() {
        const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
        if (bagBadge) {
          bagBadge.textContent = String(totalQty);
          if (totalQty > 0) bagBadge.classList.add('show');
          else bagBadge.classList.remove('show');
        }
        if (mnBagCount) mnBagCount.textContent = String(totalQty);
      }

      function addToCart(productId) {
        const existing = cart.find(c => c.id === productId);
        if (existing) existing.qty += 1;
        else cart.push({ id: productId, qty: 1 });
        cartCheckedOut = false;
        updateBagBadges();
        if (activeOverlay === 'cart') renderCart();
      }

      function changeCartQty(productId, delta) {
        const idx = cart.findIndex(c => c.id === productId);
        if (idx === -1) return;
        cart[idx].qty += delta;
        if (cart[idx].qty <= 0) cart.splice(idx, 1);
        updateBagBadges();
        renderCart();
      }

      function renderSearch(query) {
        if (!searchResults) return;
        const q = (query || '').trim().toLowerCase();
        const matches = CATALOG.filter(item =>
          !q ||
          item.name.toLowerCase().includes(q) ||
          item.sub.toLowerCase().includes(q) ||
          item.keywords.includes(q)
        );
        if (!matches.length) {
          searchResults.innerHTML = '<div class="sr-empty">No matching chocolates or chapters found.</div>';
          return;
        }
        searchResults.innerHTML = matches.map(item => {
          if (item.type === 'product') {
            return `<div class="sr-item">
          <div><p class="sr-item-name">${item.name}</p><p class="sr-item-meta">${item.sub} · CHF ${item.price}</p></div>
          <button type="button" class="sr-act" data-add-id="${item.id}">Add</button>
        </div>`;
          }
          return `<div class="sr-item">
        <div><p class="sr-item-name">${item.name}</p><p class="sr-item-meta">${item.sub}</p></div>
        <button type="button" class="sr-act" data-jump="${item.chapter}">View</button>
      </div>`;
        }).join('');
      }

      function renderCart() {
        if (!cartBody || !cartFoot) return;
        if (cartCheckedOut) {
          cartBody.innerHTML = `<div class="cart-empty">
        <p style="font-family:'Prata',Georgia,serif;font-size:20px;color:#2A0F0D;margin-bottom:10px;">Order Reserved</p>
        <p>Thank you for choosing Morello House. Your chilled kirsch chocolate selection is being prepared.</p>
        <button type="button" class="dr-cta" id="cart-continue">Continue Exploring</button>
      </div>`;
          cartFoot.innerHTML = '';
          return;
        }
        if (!cart.length) {
          cartBody.innerHTML = `<div class="cart-empty">
        <p>Your tasting bag is currently empty.</p>
        <button type="button" class="dr-cta" data-add-id="kirsch-bar">Add Signature Kirsch Bar</button>
      </div>`;
          cartFoot.innerHTML = '';
          return;
        }
        let subtotal = 0;
        cartBody.innerHTML = cart.map(entry => {
          const p = CATALOG.find(x => x.id === entry.id);
          if (!p) return '';
          const lineTotal = p.price * entry.qty;
          subtotal += lineTotal;
          return `<div class="cart-item">
        <div>
          <p class="cart-item-name">${p.name}</p>
          <p class="cart-item-sub">${p.sub}</p>
          <div>
            <span class="qty-row">
              <button type="button" class="qty-btn" data-qty-id="${p.id}" data-qty-delta="-1" aria-label="Decrease quantity">&minus;</button>
              <span class="qty-val">${entry.qty}</span>
              <button type="button" class="qty-btn" data-qty-id="${p.id}" data-qty-delta="1" aria-label="Increase quantity">+</button>
            </span>
            <button type="button" class="cart-rm" data-rm-id="${p.id}">Remove</button>
          </div>
        </div>
        <div class="cart-price">CHF ${lineTotal}</div>
      </div>`;
        }).join('');
        cartFoot.innerHTML = `
      <div class="sub-row"><span>Subtotal</span><span>CHF ${subtotal}</span></div>
      <p class="ship-note">Complimentary temperature-controlled delivery on orders over CHF 50.</p>
      <button type="button" class="dr-cta" id="cart-checkout">Checkout</button>
    `;
      }

      if (btnBurger) btnBurger.addEventListener('click', e => { e.preventDefault(); openOverlay('menu', btnBurger); });
      if (btnSearch) btnSearch.addEventListener('click', e => { e.preventDefault(); openOverlay('search', btnSearch); });
      if (btnBag) btnBag.addEventListener('click', e => { e.preventDefault(); openOverlay('cart', btnBag); });
      if (ovBackdrop) ovBackdrop.addEventListener('click', closeOverlay);
      document.querySelectorAll('[data-close-overlay]').forEach(b => b.addEventListener('click', closeOverlay));

      const shopNowBtn = document.getElementById('shop-now-btn');
      if (shopNowBtn) {
        shopNowBtn.addEventListener('click', e => {
          e.preventDefault();
          if (!cart.length) addToCart('kirsch-bar');
          openOverlay('cart', shopNowBtn);
        });
      }

      const mnOpenSearch = document.getElementById('mn-open-search');
      const mnOpenCart = document.getElementById('mn-open-cart');
      if (mnOpenSearch) mnOpenSearch.addEventListener('click', () => openOverlay('search', btnSearch));
      if (mnOpenCart) mnOpenCart.addEventListener('click', () => openOverlay('cart', btnBag));

      if (searchInput) searchInput.addEventListener('input', () => renderSearch(searchInput.value));
      if (searchClear) searchClear.addEventListener('click', () => {
        if (searchInput) { searchInput.value = ''; searchInput.focus(); }
        renderSearch('');
      });

      document.addEventListener('click', e => {
        const addBtn = e.target.closest && e.target.closest('[data-add-id]');
        if (addBtn) {
          addToCart(addBtn.getAttribute('data-add-id'));
          openOverlay('cart', btnBag);
          return;
        }
        const jumpBtn = e.target.closest && e.target.closest('[data-jump]');
        if (jumpBtn) {
          jumpToChapter(parseInt(jumpBtn.getAttribute('data-jump'), 10));
          return;
        }
        const qtyBtn = e.target.closest && e.target.closest('[data-qty-id]');
        if (qtyBtn) {
          changeCartQty(qtyBtn.getAttribute('data-qty-id'), parseInt(qtyBtn.getAttribute('data-qty-delta'), 10));
          return;
        }
        const rmBtn = e.target.closest && e.target.closest('[data-rm-id]');
        if (rmBtn) {
          const id = rmBtn.getAttribute('data-rm-id');
          const idx = cart.findIndex(c => c.id === id);
          if (idx !== -1) cart.splice(idx, 1);
          updateBagBadges();
          renderCart();
          return;
        }
        if (e.target && e.target.id === 'cart-checkout') {
          cart.length = 0;
          cartCheckedOut = true;
          updateBagBadges();
          renderCart();
          return;
        }
        if (e.target && e.target.id === 'cart-continue') {
          cartCheckedOut = false;
          closeOverlay();
        }
      });

      updateBagBadges();
      renderSearch('');
      renderCart();

      /* Load still (§1.2) */
      let stillReady = false;
      const stillImg = new Image();
      stillImg.crossOrigin = 'anonymous';
      stillImg.onload = () => { stillReady = true; };
      stillImg.src = STILL_URL;

      /* Frame storage & 48-entry LRU ImageBitmap cache (§9.1) */
      const frames = [];
      let decodedCount = 0;
      let maxDecoded = -1;
      const bmpCache = new Map();
      const bmpPending = new Set();
      let texASrc = null;
      let texBSrc = null;

      function putCache(i, bmp) {
        if (bmpCache.has(i)) bmpCache.delete(i);
        bmpCache.set(i, bmp);
        while (bmpCache.size > 48) {
          let evicted = false;
          for (const [k, oldBmp] of bmpCache) {
            if (oldBmp !== texASrc && oldBmp !== texBSrc) {
              bmpCache.delete(k);
              oldBmp.close();
              evicted = true;
              break;
            }
          }
          if (!evicted) break;
        }
      }

      function requestBmp(i) {
        if (i < 0 || !frames[i]) return;
        if (bmpCache.has(i)) {
          const b = bmpCache.get(i);
          bmpCache.delete(i);
          bmpCache.set(i, b);
          return;
        }
        if (bmpPending.has(i)) return;
        bmpPending.add(i);
        createImageBitmap(frames[i]).then(bmp => {
          bmpPending.delete(i);
          putCache(i, bmp);
        }).catch(() => {
          bmpPending.delete(i);
        });
      }

      function getFrameSource(idx) {
        const target = clamp(idx, 0, 305);
        if (bmpCache.has(target)) {
          const b = bmpCache.get(target);
          bmpCache.delete(target);
          bmpCache.set(target, b);
          return b;
        }
        if (frames[target]) requestBmp(target);
        const startSearch = Math.min(target, maxDecoded);
        for (let k = startSearch; k >= 0; k--) {
          if (bmpCache.has(k)) return bmpCache.get(k);
        }
        if (maxDecoded >= 0) requestBmp(Math.min(target, maxDecoded));
        return stillReady ? stillImg : null;
      }

      /* Web Worker + mp4box + WebCodecs (§9.1) */
      const workerCode = `
    importScripts('https://unpkg.com/mp4box@0.5.2/dist/mp4box.all.min.js');

    self.onmessage = async (e) => {
      const url = e.data;
      try {
        if (typeof VideoDecoder === 'undefined') {
          throw new Error('WebCodecs VideoDecoder not supported');
        }
        const res = await fetch(url, { mode: 'cors' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const buf = await res.arrayBuffer();
        buf.fileStart = 0;

        const mp4boxfile = MP4Box.createFile();
        let videoTrack = null;
        const allSamples = [];

        mp4boxfile.onError = (err) => {
          self.postMessage({ err: String(err) });
        };

        mp4boxfile.onReady = (info) => {
          videoTrack = info.videoTracks[0];
          if (!videoTrack) {
            self.postMessage({ err: 'No video track found' });
            return;
          }
          mp4boxfile.setExtractionOptions(videoTrack.id, null, { nbSamples: 100000 });
          mp4boxfile.start();
        };

        mp4boxfile.onSamples = (id, user, samples) => {
          for (let s = 0; s < samples.length; s++) allSamples.push(samples[s]);
        };

        mp4boxfile.appendBuffer(buf);
        mp4boxfile.flush();

        if (!videoTrack || !allSamples.length) {
          throw new Error('Demux produced no samples');
        }

        const trak = mp4boxfile.getTrackById(videoTrack.id);
        const entry = trak.mdia.minf.stbl.stsd.entries[0];
        const box = entry.avcC || entry.hvcC || entry.vpcC || entry.av1C;
        const stream = new DataStream(undefined, 0, DataStream.BIG_ENDIAN);
        box.write(stream);
        const description = new Uint8Array(stream.buffer, 8);

        const codedWidth = (videoTrack.video && videoTrack.video.width) || videoTrack.track_width || 1920;
        const codedHeight = (videoTrack.video && videoTrack.video.height) || videoTrack.track_height || 1080;

        const off = new OffscreenCanvas(1280, 720);
        const ctx = off.getContext('2d');
        const blobTasks = [];
        let inFlightBlobs = 0;

        const decoder = new VideoDecoder({
          output(frame) {
            const i = Math.round((frame.timestamp / 1e6) * 25);
            ctx.drawImage(frame, 0, 0, 1280, 720);
            frame.close();
            inFlightBlobs++;
            const p = off.convertToBlob({ type: 'image/jpeg', quality: 0.9 }).then(blob => {
              inFlightBlobs--;
              self.postMessage({ i, blob });
            }, err => {
              inFlightBlobs--;
              throw err;
            });
            blobTasks.push(p);
          },
          error(err) {
            self.postMessage({ err: String(err) });
          }
        });

        decoder.configure({
          codec: videoTrack.codec,
          codedWidth,
          codedHeight,
          description,
        });

        for (let k = 0; k < allSamples.length; k++) {
          const s = allSamples[k];
          while (decoder.decodeQueueSize > 12 || inFlightBlobs > 12) {
            await new Promise(r => setTimeout(r, 4));
          }
          decoder.decode(new EncodedVideoChunk({
            type: s.is_sync ? 'key' : 'delta',
            timestamp: (s.cts * 1e6) / s.timescale,
            duration: (s.duration * 1e6) / s.timescale,
            data: s.data,
          }));
        }

        await decoder.flush();
        await Promise.all(blobTasks);
        decoder.close();
        self.postMessage({ done: true });
      } catch (err) {
        self.postMessage({ err: String(err && err.message ? err.message : err) });
      }
    };
  `;

      try {
        const wBlob = new Blob([workerCode], { type: 'application/javascript' });
        const wUrl = URL.createObjectURL(wBlob);
        const worker = new Worker(wUrl);
        worker.onmessage = e => {
          const msg = e.data;
          if (msg.blob) {
            const idx = msg.i;
            if (!frames[idx]) decodedCount++;
            frames[idx] = msg.blob;
            if (idx > maxDecoded) maxDecoded = idx;
            if (idx <= 12 || idx === 49 || idx === 51) requestBmp(idx);
            if (frames[0] && decodedCount >= 56 && !introStarted) startIntro();
          } else if (msg.done) {
            if (!introStarted) startIntro();
            URL.revokeObjectURL(wUrl);
          } else if (msg.err) {
            if (!introStarted) startIntro();
          }
        };
        worker.onerror = () => {
          if (!introStarted) startIntro();
        };
        worker.postMessage(CLIP_URL);
      } catch (_) {
        if (!introStarted) startIntro();
      }

      /* WebGL2 Chroma Key Setup (§9.2) */
      const gl = canvas.getContext('webgl2', {
        premultipliedAlpha: true,
        alpha: true,
        antialias: false,
      });

      let prog = null;
      let uALoc, uBLoc, uMixLoc, uExtLoc, uDarkLoc, uCutLoc, uRectLoc;
      let texA = null, texB = null;
      let vao = null;

      if (gl) {
        const vsSrc = `#version 300 es
precision highp float;
in vec2 aPos;
out vec2 vUv;
uniform vec4 uRect;
uniform float uExt;
void main(){
  vUv = vec2(aPos.x, mix(-uExt, 1.0, aPos.y));
  float sx = uRect.x + aPos.x * uRect.z;
  float sy = uRect.y + vUv.y * uRect.w;
  gl_Position = vec4(sx * 2.0 - 1.0, 1.0 - sy * 2.0, 0.0, 1.0);
}`;

        const fsSrc = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uA, uB; uniform float uMix, uExt, uDark, uCut;
vec4 key(vec3 c){ float d=c.g-max(c.r,c.b); float a=1.-smoothstep(.07,.24,d);
  c.g=min(c.g,(c.r*.62+c.b*.38)*1.02); return vec4(c,a); }
void main(){
  vec2 uv=vec2(vUv.x, max(vUv.y,0.));
  vec4 k=mix(key(texture(uA,uv).rgb), key(texture(uB,uv).rgb), uMix);
  float edge=smoothstep(0.,.012,vUv.x)*smoothstep(1.,.988,vUv.x)*smoothstep(1.,.95,vUv.y);
  vec3 c=k.rgb*vec3(1.05,.96,.92);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.12);
  c*=mix(1.,.9,uDark);
  float al=k.a*edge*(uCut>0. ? smoothstep(uCut-.015,uCut,vUv.y) : 1.);
  o=vec4(c*al,al);
}`;

        const compile = (type, src) => {
          const sh = gl.createShader(type);
          gl.shaderSource(sh, src);
          gl.compileShader(sh);
          return sh;
        };

        prog = gl.createProgram();
        gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
        gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
        gl.linkProgram(prog);
        gl.useProgram(prog);

        vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        const vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
        const aPosLoc = gl.getAttribLocation(prog, 'aPos');
        gl.enableVertexAttribArray(aPosLoc);
        gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);

        const makeTex = unit => {
          gl.activeTexture(gl.TEXTURE0 + unit);
          const t = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, t);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          return t;
        };

        texA = makeTex(0);
        texB = makeTex(1);

        uALoc = gl.getUniformLocation(prog, 'uA');
        uBLoc = gl.getUniformLocation(prog, 'uB');
        uMixLoc = gl.getUniformLocation(prog, 'uMix');
        uExtLoc = gl.getUniformLocation(prog, 'uExt');
        uDarkLoc = gl.getUniformLocation(prog, 'uDark');
        uCutLoc = gl.getUniformLocation(prog, 'uCut');
        uRectLoc = gl.getUniformLocation(prog, 'uRect');

        gl.uniform1i(uALoc, 0);
        gl.uniform1i(uBLoc, 1);

        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }

      /* Panel helper to minimize style churn */
      function placePanel(bgEl, txtEl, y, vis) {
        if (vis) {
          if (bgEl.style.visibility === 'hidden') bgEl.style.visibility = '';
          if (txtEl.style.visibility === 'hidden') txtEl.style.visibility = '';
          const tr = `translate3d(0, ${y}px, 0)`;
          bgEl.style.transform = tr;
          txtEl.style.transform = tr;
        } else {
          if (bgEl.style.visibility !== 'hidden') bgEl.style.visibility = 'hidden';
          if (txtEl.style.visibility !== 'hidden') txtEl.style.visibility = 'hidden';
        }
      }

      /* Nav colour cache */
      let lastNavBg = '';
      let lastNavCol = '';

      /* Main animation loop */
      let lastNow = performance.now();

      function tick(now) {
        lenis.raf(now);

        const dt = Math.min(Math.max((now - lastNow) / 1000, 0), 0.1);
        lastNow = now;

        /* Intro clock (§7.5) */
        if (introStarted && !introDone) {
          introT += dt;
          const s = seg(introT, 0.35, 2.10);
          introCT = lerp(0, 2.04, eio(s) * 0.25 + s * 0.75);
          if (introT >= 2.10) {
            introCT = 2.04;
            introDone = true;
            lenis.start();
          }
        }

        /* Phase B step tween (§7.2) */
        if (anim) {
          if (now >= anim.end) {
            finishAnim();
          } else {
            const t = clamp((now - anim.start) / (anim.end - anim.start), 0, 1);
            const val = lerp(anim.from, anim.to, t);
            if (anim.prop === 'P3') P3 = val;
            else P4 = val;
          }
        }

        /* Scroll positions (§6) */
        const sc = lenis.scroll;
        const top2 = H - sc;
        const top3 = H + H2 - sc;
        const c = eio(seg(P3, 0, 0.38));

        /* Bottom dwell tracking (§7.4) */
        if (isAtBottom()) {
          if (!atBottomSince) atBottomSince = now;
        } else {
          atBottomSince = 0;
        }

        /* Phase A time-based beats Q1, Q2 (§7.1 & §11) */
        const want1 = top2 < 0.5 * H;
        const want2 = top3 < 0.45 * H;
        if (reducedMotion) {
          if (P3 <= 0) {
            Q1 = want1 ? 1 : 0;
            Q2 = (want1 && want2) ? 1 : 0;
          }
        } else {
          if (want1 && Q1 < 1 && Q2 <= 0) Q1 += dt / 1.9;
          if (!want1 && Q2 <= 0 && Q1 > 0) Q1 -= dt / (1.9 * 0.6);
          if (want2 && Q1 >= 1 && Q2 < 1) Q2 += dt / 1.0;
          if (!want2 && Q2 > 0 && P3 <= 0) Q2 -= dt / (1.0 * 0.6);
          Q1 = clamp(Q1, 0, 1);
          Q2 = clamp(Q2, 0, 1);
        }

        /* Move panels (§6) */
        placePanel(bg1, t1, -sc, sc < H);
        placePanel(bg2, t2, top2, top2 < H && top2 > -H2);
        placePanel(bg3, t3, top3 + c * H, top3 < H && c < 1);
        placePanel(bg4, t4, -H + c * H, c > 0);

        /* Section 4 -> 5 text choreography (§7.2) */
        if (c > 0) {
          const xo = seg(P4, 0, 0.15);
          if (xo >= 1) {
            g4.style.visibility = 'hidden';
          } else {
            g4.style.visibility = '';
            g4.style.opacity = (1 - ss(xo)).toFixed(4);
            g4.style.transform = `translate3d(0, ${-xo * xo * H * 0.3}px, 0)`;
          }

          const xi = seg(P4, 0.09, 0.2);
          if (xi <= 0) {
            g5.style.visibility = 'hidden';
          } else {
            g5.style.visibility = '';
            g5.style.opacity = ss(xi).toFixed(4);
            g5.style.transform = `translate3d(0, ${(1 - eo3(xi)) * H * 0.06}px, 0)`;
          }

          const y = ss(seg(P4, 0.92, 1));
          h5a.style.opacity = (1 - y).toFixed(4);
          h5b.style.opacity = y.toFixed(4);
        }

        /* Nav colour instant switch (§8) */
        const navDark = c * H > NAVH * 0.5;
        const navBg = navDark ? '#1A0807' : (top3 < NAVH ? '#F8F1E7' : '#F2E8DA');
        const navCol = navDark ? '#F6EADB' : '#2A0F0D';
        if (navBg !== lastNavBg) {
          nav.style.background = navBg;
          lastNavBg = navBg;
        }
        if (navCol !== lastNavCol) {
          nav.style.color = navCol;
          lastNavCol = navCol;
        }

        /* Floor shadow opacity (§9.4) */
        const onRed = clamp(1 - Math.abs(top2 + H2 / 2 - 0.55 * H) / (0.6 * H), 0, 1);
        const shOp = (1 - seg(P4, 0.2, 0.45)) * (introStarted ? 1 : 0) * lerp(1, 0.25, c) * lerp(1, 0.8, onRed);
        shadow.style.opacity = shOp.toFixed(4);
        shadow.style.visibility = shOp <= 0.001 ? 'hidden' : 'visible';

        /* Clip time from state (§7.3) */
        let ct;
        if (P4 > 0) {
          ct = P4 < 0.62
            ? lerp(7.6, 9.85, seg(P4, 0.2, 0.6))
            : lerp(9.85, 11.8, seg(P4, 0.63, 0.9));
        } else if (P3 > 0) {
          ct = lerp(5.9, 7.6, seg(P3, 0.38, 1));
        } else if (Q2 > 0) {
          ct = lerp(4.4, 5.9, Q2);
        } else if (Q1 > 0) {
          ct = lerp(2.04, 4.4, Q1);
        } else {
          ct = introCT;
        }

        /* Draw WebGL2 bar (§9.1, §9.2, §9.3) */
        if (gl && prog) {
          let iA, iB, mix;
          if (ct > 1.7 && ct < 2.04) {
            iA = Math.round(Math.min(ct, 1.96) * 25);
            iB = 51;
            mix = ss(seg(ct, 1.7, 2.04));
          } else {
            const f = ct * 25;
            iA = Math.floor(f);
            iB = iA + 1;
            mix = f - iA;
          }

          /* Look-ahead i - 3 ... i + 8 */
          const baseI = Math.round(ct * 25);
          for (let k = baseI - 3; k <= baseI + 8; k++) requestBmp(k);
          if (ct < 2.1) requestBmp(51);

          const srcA = getFrameSource(iA);
          let srcB = getFrameSource(iB);
          if (!srcB || srcB === srcA) {
            srcB = srcA;
            mix = 0;
          }

          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);

          if (srcA) {
            if (srcA !== texASrc) {
              gl.activeTexture(gl.TEXTURE0);
              gl.bindTexture(gl.TEXTURE_2D, texA);
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, srcA);
              texASrc = srcA;
            }
            if (srcB !== texBSrc) {
              gl.activeTexture(gl.TEXTURE1);
              gl.bindTexture(gl.TEXTURE_2D, texB);
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, srcB);
              texBSrc = srcB;
            }

            const m = eio(seg(P4, 0.2, 0.58));
            const fw = lerp(bFw, pFw, m);
            const fx = lerp(bFx, pFx, m);
            const fy = lerp(bFy, pFy, m);
            const fh = fw * 9 / 16;

            const uCut = ct < 2.07 ? 0.13 : 0.0;
            const uExt = (ct > 2.07 && ct < 4.45) ? Math.max(0, (fy - NAVH) / fh) : 0.0;

            gl.useProgram(prog);
            gl.bindVertexArray(vao);
            gl.uniform1f(uMixLoc, mix);
            gl.uniform1f(uExtLoc, uExt);
            gl.uniform1f(uDarkLoc, c);
            gl.uniform1f(uCutLoc, uCut);
            gl.uniform4f(uRectLoc, fx / W, fy / H, fw / W, fh / H);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          }
        }

        requestAnimationFrame(tick);
      }

      requestAnimationFrame(tick);
    })();

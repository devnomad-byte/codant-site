/**
 * Codant website navigation and viewport-aware animation.
 */
(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const text = global.CodantText;
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let splashOpen = true;
    let currentPage = 'overview';

    const splashCurtain = document.getElementById('splash-curtain');
    const splashEnterBtn = document.getElementById('splash-enter-btn');
    const toggleSplashBtn = document.getElementById('btn-toggle-splash');
    const pagesRoot = document.querySelector('.pages-root');
    const navItems = Array.from(document.querySelectorAll('.main-nav [data-page]'));
    const pageSections = Array.from(document.querySelectorAll('.page-section'));
    const knownPages = new Set(pageSections.map((section) => section.dataset.pageView));
    const docsLink = document.getElementById('docs-nav-link');
    const cliModal = document.getElementById('cli-modal');
    const cliTrigger = document.getElementById('btn-header-cli');
    const installLink = cliModal.querySelector('a');
    const languageLink = document.querySelector('[data-language-switch]');
    const otherLanguage = new URL(languageLink.href);

    // 1. Header Brand Pixel Mascot
    const brandCanvas = document.getElementById('brand-mascot-canvas');
    const brandCtx = brandCanvas ? brandCanvas.getContext('2d') : null;
    if (brandCtx) brandCtx.imageSmoothingEnabled = false;

    // 2. Opening Giant Restrained Luminous Ant Colony Stage
    const heroFactory = new global.SplashSwarmStage(document.getElementById('hero-factory-canvas'));
    heroFactory.paused = prefersReduced;

    const splashMode = document.getElementById('splash-mode');
    const huntModeLabels = {
      'HUNT ACTIVE': text('围猎进行中'),
      'HUNT CLEARED': text('目标已击破'),
    };
    const splashTier = document.getElementById('splash-tier');
    const splashAnts = document.getElementById('splash-ants');
    const splashMerged = document.getElementById('splash-merged');
    const casteCntEls = {
      queen: document.getElementById('cnt-queen'),
      scout: document.getElementById('cnt-scout'),
      worker: document.getElementById('cnt-worker'),
      soldier: document.getElementById('cnt-soldier'),
      nurse: document.getElementById('cnt-nurse'),
      army: document.getElementById('cnt-army'),
    };

    // Hover previews a role. Clicking keeps it selected until the next selection.
    let lockedCaste = 'all';
    const casteChips = Array.from(document.querySelectorAll('#splash-caste-bar .caste-chip'));
    function syncCasteUI(activeKey) {
      heroFactory.setHighlightCaste(activeKey);
      casteChips.forEach((chip) => {
        const selected = chip.dataset.caste === activeKey;
        chip.classList.toggle('is-active', selected);
        chip.setAttribute('aria-pressed', String(selected));
      });
    }
    casteChips.forEach((chip) => {
      chip.addEventListener('mouseenter', () => {
        heroFactory.setHighlightCaste(chip.dataset.caste);
      });
      chip.addEventListener('mouseleave', () => {
        heroFactory.setHighlightCaste(lockedCaste);
      });
      chip.addEventListener('click', () => {
        const key = chip.dataset.caste;
        lockedCaste = (lockedCaste === key && key !== 'all') ? 'all' : key;
        syncCasteUI(lockedCaste);
      });
    });
    syncCasteUI(lockedCaste);

    document.getElementById('btn-splash-replay').addEventListener('click', () => {
      splashCurtain.classList.add('is-cold-boot');
      heroFactory.replayBuild();
    });
    function revealHunt() {
      if (lockedCaste !== 'army') lockedCaste = 'all';
      syncCasteUI(lockedCaste);
    }
    document.getElementById('btn-splash-bug').addEventListener('click', () => {
      revealHunt();
      heroFactory.dropBugBoss();
    });
    document.getElementById('btn-splash-hunt').addEventListener('click', () => {
      revealHunt();
      heroFactory.triggerHunt(340);
    });
    const splashXrayBtn = document.getElementById('btn-splash-xray');
    splashXrayBtn.addEventListener('click', () => {
      const on = heroFactory.toggleXray();
      splashXrayBtn.classList.toggle('is-on', on);
      splashXrayBtn.textContent = on ? text('轨迹 ON') : text('轨迹视图');
    });

    // 3. Embedded Interactive Labs inside "设计构想" (Design Philosophy)
    const cStateEl = document.getElementById('central-state');
    const cDoneEl = document.getElementById('central-done');
    const cLatEl = document.getElementById('central-latency');
    const sStateEl = document.getElementById('swarm-state');
    const sDoneEl = document.getElementById('swarm-done');
    const sEntEl = document.getElementById('swarm-entropy');

    const contrastArena = new global.ContrastArena(
      document.getElementById('canvas-central'),
      document.getElementById('canvas-swarm'),
      {
        onMetrics: (m) => {
          cStateEl.textContent = m.centralState;
          cDoneEl.textContent = m.centralDone;
          cLatEl.textContent = m.centralLatency;
          sStateEl.textContent = m.swarmState;
          sDoneEl.textContent = m.swarmDone;
          sEntEl.textContent = m.swarmEntropy;
        },
      }
    );

    const sliderDecay = document.getElementById('slider-decay');
    const valDecay = document.getElementById('val-decay');
    sliderDecay.addEventListener('input', () => {
      const v = parseFloat(sliderDecay.value);
      valDecay.textContent = v.toFixed(3);
      contrastArena.setDecay(v);
    });

    const sliderAgents = document.getElementById('slider-agents');
    const valAgents = document.getElementById('val-agents');
    sliderAgents.addEventListener('input', () => {
      const v = parseInt(sliderAgents.value, 10);
      valAgents.textContent = String(v);
      contrastArena.setAgentCount(v);
    });

    document.getElementById('btn-kill-nodes').addEventListener('click', () => contrastArena.killRandomNodes());

    const casteFoundry = new global.CasteFoundry(document.getElementById('caste-inspector-canvas'), {
      tabsContainer: document.getElementById('caste-tabs'),
      code: document.getElementById('spec-code'),
      badge: document.getElementById('spec-badge'),
      name: document.getElementById('spec-name'),
      summary: document.getElementById('spec-summary'),
      pheromone: document.getElementById('spec-pheromone'),
      authority: document.getElementById('spec-authority'),
      specs: document.getElementById('spec-bars'),
      logs: document.getElementById('spec-logs'),
    });

    document.querySelectorAll('.caste-bar [data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        casteFoundry.setViewMode(btn.dataset.view);
        document.querySelectorAll('.caste-bar [data-view]').forEach((b) => b.classList.toggle('is-live-active', b === btn));
      });
    });

    const gridBtn = document.getElementById('btn-pixel-grid');
    gridBtn.addEventListener('click', () => {
      const on = casteFoundry.togglePixelGrid();
      gridBtn.classList.toggle('is-live-active', on);
      gridBtn.textContent = on ? 'GRID ON' : 'GRID OFF';
    });

    const huntSteps = Array.from(document.querySelectorAll('#hunt-steps .hunt-step'));
    const huntTitle = document.getElementById('hunt-caption-title');
    const huntDesc = document.getElementById('hunt-caption-desc');
    const huntBadge = document.getElementById('hunt-phase-badge');
    const huntAutoBtn = document.getElementById('btn-hunt-autoplay');

    const huntStage = new global.HuntStage(document.getElementById('hunt-stage-canvas'), {
      onPhaseChange: (phaseObj, auto) => {
        huntSteps.forEach((btn, idx) => {
          btn.classList.toggle('is-active', idx === phaseObj.idx);
          const line = btn.querySelector('.hs-line');
          if (line && idx !== phaseObj.idx) line.style.width = idx < phaseObj.idx ? '100%' : '0%';
        });
        huntTitle.textContent = phaseObj.title;
        huntDesc.textContent = phaseObj.desc;
        huntBadge.textContent = phaseObj.badge;
        huntAutoBtn.textContent = auto ? 'AUTO ON' : 'AUTO OFF';
        huntAutoBtn.classList.toggle('is-live-active', auto);
      },
      onProgress: (ratio) => {
        const activeBtn = huntSteps[huntStage.phase];
        if (activeBtn) {
          const line = activeBtn.querySelector('.hs-line');
          if (line) line.style.width = `${Math.round(ratio * 100)}%`;
        }
      },
    });

    huntSteps.forEach((btn) => {
      btn.addEventListener('click', () => huntStage.setPhase(parseInt(btn.dataset.phase, 10), true));
    });
    huntAutoBtn.addEventListener('click', () => huntStage.toggleAutoPlay());

    // 4. Splash Curtain Dismissal & Page Switching
    function setSplash(open) {
      const focusPortal = open && pagesRoot.contains(document.activeElement);
      splashOpen = open;
      otherLanguage.hash = open ? '' : currentPage;
      languageLink.href = otherLanguage.href;
      splashCurtain.classList.toggle('is-dismissed', !open);
      splashCurtain.inert = !open;
      pagesRoot.inert = open;
      document.body.classList.toggle('is-splash-open', open);
      toggleSplashBtn.classList.toggle('is-live-active', open);
      toggleSplashBtn.setAttribute('aria-pressed', String(open));
      heroFactory.visible = open;
      if (focusPortal) splashEnterBtn.focus({ preventScroll: true });

      if (open) {
        requestAnimationFrame(() => {
          heroFactory.refreshSize();
          heroFactory.render();
        });
      }
      syncDesignLabs();
    }

    function syncDesignLabs() {
      const active = !splashOpen && currentPage === 'design';
      contrastArena.visible = active;
      casteFoundry.visible = active;
      huntStage.visible = active;
      if (active) {
        requestAnimationFrame(() => {
          contrastArena.refreshSize(); contrastArena.render();
          casteFoundry.refreshSize(); casteFoundry.render();
          huntStage.refreshSize(); huntStage.render();
        });
      }
    }

    function showPage(pageId) {
      currentPage = pageId;
      pageSections.forEach((s) => s.classList.toggle('is-active', s.dataset.pageView === pageId));
      navItems.forEach((n) => {
        const active = n.dataset.page === pageId;
        n.classList.toggle('is-active', active);
        if (active) n.setAttribute('aria-current', 'page');
        else n.removeAttribute('aria-current');
      });
      setSplash(false);
      setInstallPanel(false);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    function openPage(pageId) {
      const hash = `#${pageId}`;
      if (window.location.hash !== hash) window.history.pushState(null, '', hash);
      showPage(pageId);
      pagesRoot.querySelector('.page-section.is-active h1').focus({ preventScroll: true });
    }

    function applyPageRoute() {
      const linkedPage = window.location.hash.slice(1);
      if (knownPages.has(linkedPage)) {
        showPage(linkedPage);
      } else {
        setInstallPanel(false);
        setSplash(true);
      }
    }

    function setInstallPanel(open, restoreFocus = false) {
      cliModal.hidden = !open;
      cliTrigger.setAttribute('aria-expanded', String(open));
      if (open) installLink.focus({ preventScroll: true });
      else if (restoreFocus) cliTrigger.focus({ preventScroll: true });
    }

    // Core interaction requested by user:
    // Clicking project name "ant" (either in topbar or centered on splash) dismisses the giant ant stage -> shows Overview
    document.getElementById('header-brand-btn').addEventListener('click', () => openPage('overview'));
    splashEnterBtn.addEventListener('click', () => openPage('overview'));

    // Live replay toggles
    toggleSplashBtn.addEventListener('click', () => setSplash(!splashOpen));
    document.getElementById('footer-replay-splash').addEventListener('click', () => setSplash(true));
    const commLive = document.getElementById('btn-community-live');
    if (commLive) commLive.addEventListener('click', () => setSplash(true));

    // All page navigation buttons
    document.querySelectorAll('[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => openPage(btn.dataset.page));
    });

    // CLI modal, navigation shortcuts and command copy
    cliTrigger.addEventListener('click', () => setInstallPanel(cliModal.hidden));
    document.getElementById('btn-close-cli').addEventListener('click', () => setInstallPanel(false, true));
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target?.matches?.('input, textarea, [contenteditable]')) return;
      const k = e.key.toLowerCase();
      if (k === 'escape' && !cliModal.hidden) setInstallPanel(false, true);
      else if (k === 'g') openPage('design');
      else if (k === 'd') window.location.assign(docsLink.href);
      else if (k === 'c') openPage('community');
    });

    document.querySelectorAll('.copy-btn').forEach((btn) => {
      const label = btn.textContent;
      let feedbackTimer;
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(btn.dataset.copy);
          btn.textContent = text('已复制');
        } catch {
          btn.textContent = text('复制失败');
        }
        clearTimeout(feedbackTimer);
        feedbackTimer = setTimeout(() => { btn.textContent = label; }, 1400);
      });
    });

    // 7. Master Fixed-60Hz Simulation Loop (consistent physical pace on 60Hz/120Hz/144Hz monitors)
    let tick = 0;
    let lastTime = performance.now();
    let accMs = 0;
    const STEP_MS = 1000 / 60;

    function loop(now) {
      const dt = Math.min(80, Math.max(0, (now || performance.now()) - lastTime));
      lastTime = now || performance.now();
      accMs += dt;

      let stepped = false;
      while (accMs >= STEP_MS) {
        accMs -= STEP_MS;
        tick++;
        stepped = true;

        if (brandCtx && tick % 10 === 0) {
          brandCtx.clearRect(0, 0, 56, 40);
          const frame = Math.floor(tick / 28) % 2;
          global.AntSprites.drawSpecimen(brandCtx, 'worker', frame, 28, 20, 1.65, false, false);
        }

        if (splashOpen) {
          heroFactory.update();
          if (tick % 8 === 0) {
            const st = heroFactory.stats;
            splashCurtain.classList.toggle('is-cold-boot', !!st.coldBoot);
            const modeLabel = huntModeLabels[st.mode] ?? st.mode;
            if (splashMode.textContent !== modeLabel) splashMode.textContent = modeLabel;
            splashMode.classList.toggle('is-hunt', st.mode === 'HUNT ACTIVE');
            splashMode.classList.toggle('is-complete', st.mode === 'HUNT CLEARED');
            if (splashTier) {
              splashTier.textContent = st.tier;
              splashTier.classList.toggle('is-mk3', st.tier === 'MK-III');
            }
            splashAnts.textContent = String(st.activeAnts);
            splashMerged.textContent = String(st.merged);
            if (st.counts) {
              for (const k of Object.keys(casteCntEls)) {
                if (casteCntEls[k]) casteCntEls[k].textContent = String(st.counts[k] || 0);
              }
            }
          }
        } else if (currentPage === 'design') {
          contrastArena.update();
          casteFoundry.update();
          huntStage.update();
        }
      }

      if (stepped) {
        if (splashOpen) {
          heroFactory.render();
        } else if (currentPage === 'design') {
          contrastArena.render();
          casteFoundry.render();
          huntStage.render();
        }
      }

      requestAnimationFrame(loop);
    }

    // Direct section links, including links from the other language, skip the intro.
    window.addEventListener('popstate', applyPageRoute);
    applyPageRoute();
    requestAnimationFrame(loop);
  });
})(window);

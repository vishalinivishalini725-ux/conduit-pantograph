"use strict";

/**
 * G1436: Conduit Pantograph
 * Application foundation & futuristic sci-fi main menu controller
 * using vanilla HTML5 Canvas, CSS, and JavaScript.
 */
(function () {
  /* =========================================================================
   * 1. Configuration & Constants
   * ========================================================================= */
  const CONFIG = Object.freeze({
    title: "G1436: CONDUIT PANTOGRAPH",
    subtitle: "CANVAS ENGINE FOUNDATION",
    logicalWidth: 1280,
    logicalHeight: 720,
    maxDeltaSeconds: 0.05,
    gridSpacing: 40,
    majorGridEvery: 4,
    particleCount: 64,
    assetPaths: Object.freeze({
      images: "./assets/images/",
      audio: "./assets/audio/",
      sprites: "./assets/sprites/",
      fonts: "./assets/fonts/",
    }),
    colors: Object.freeze({
      backgroundInner: "#0b1a33",
      backgroundOuter: "#050a14",
      gridMinor: "rgba(45, 125, 255, 0.12)",
      gridMajor: "rgba(0, 240, 255, 0.22)",
      registration: "rgba(0, 240, 255, 0.5)",
      amber: "#b565ff",
      cyan: "#00f0ff",
      cyanSoft: "rgba(0, 240, 255, 0.14)",
      textPrimary: "#edf4ff",
      textSecondary: "#98b2d6",
      panelBg: "rgba(8, 17, 34, 0.82)",
      panelBorder: "rgba(47, 82, 136, 0.7)",
    }),
    sectors: Object.freeze([
      {
        id: 1,
        code: "LEVEL 01",
        name: "Power Initiation",
        difficulty: "Easy",
        theme: "cyan",
        timerSeconds: 150,
        requiredPairs: 3,
        hasSurges: false,
        hint: "Select a blue (+) or orange (-) block on the left, then click its matching cell on the right wall.",
        description: "Calibrate the pantograph and connect three pairs of opposite-polarity blocks.",
        pattern: [
          { col: 0, row: 1, polarity: "pos" },
          { col: 1, row: 1, polarity: "neg" },
          { col: 2, row: 1, polarity: "pos" },
          { col: 3, row: 1, polarity: "neg" },
        ],
      },
      {
        id: 2,
        code: "LEVEL 02",
        name: "Voltage Crossing",
        difficulty: "Easy–Medium",
        theme: "blue",
        timerSeconds: 110,
        requiredPairs: 5,
        hasSurges: true,
        hint: "Watch the moving voltage surge! Avoid placing blocks when a surge sweeps across that row.",
        description: "Copy a larger crossing blueprint and connect five opposite-polarity pairs while dodging voltage surges.",
        pattern: [
          { col: 1, row: 0, polarity: "pos" },
          { col: 1, row: 1, polarity: "neg" },
          { col: 1, row: 2, polarity: "pos" },
          { col: 1, row: 3, polarity: "neg" },
          { col: 0, row: 1, polarity: "pos" },
          { col: 2, row: 1, polarity: "pos" },
        ],
      },
      {
        id: 3,
        code: "LEVEL 03",
        name: "The Plasma Maze",
        difficulty: "Medium",
        theme: "violet",
        timerSeconds: 100,
        requiredPairs: 5,
        energyBudget: 7,
        hasSurges: false,
        blockedCells: [
          { col: 0, row: 1 },
          { col: 3, row: 0 },
          { col: 1, row: 3 },
        ],
        hint: "Navigate around blocked cells and route the maze path within your energy budget.",
        description: "Navigate an underground plasma maze with blocked cells and limited energy.",
        pattern: [
          { col: 0, row: 0, polarity: "pos" },
          { col: 1, row: 0, polarity: "neg" },
          { col: 1, row: 1, polarity: "pos" },
          { col: 2, row: 1, polarity: "neg" },
          { col: 2, row: 2, polarity: "pos" },
          { col: 3, row: 2, polarity: "neg" },
        ],
      },
      {
        id: 4,
        code: "LEVEL 04",
        name: "Reactor Overload",
        difficulty: "Hard",
        theme: "amber",
        timerSeconds: 95,
        requiredPairs: 6,
        initialStability: 75,
        hasSurges: true,
        surgeSpeed: 0.72,
        hint: "Reactor unstable! Time placements between fast voltage surges to restore stability.",
        description: "Stabilize a high-output reactor with fast voltage surges and limited initial stability.",
        pattern: [
          { col: 0, row: 0, polarity: "pos" },
          { col: 1, row: 0, polarity: "neg" },
          { col: 2, row: 0, polarity: "pos" },
          { col: 2, row: 1, polarity: "neg" },
          { col: 2, row: 2, polarity: "pos" },
          { col: 1, row: 2, polarity: "neg" },
          { col: 0, row: 2, polarity: "pos" },
        ],
      },
      {
        id: 5,
        code: "LEVEL 05",
        name: "The Final Conduit",
        difficulty: "Expert",
        theme: "magenta",
        timerSeconds: 90,
        requiredPairs: 7,
        initialStability: 70,
        hasSurges: true,
        surgeSpeed: 0.85,
        hint: "Final Core! Route all 8 nodes and 7 polarity pairs before time expires.",
        description: "Restore the central city reactor under expert surge speed and strict timer pressure.",
        pattern: [
          { col: 0, row: 0, polarity: "pos" },
          { col: 1, row: 0, polarity: "neg" },
          { col: 2, row: 0, polarity: "pos" },
          { col: 2, row: 1, polarity: "neg" },
          { col: 2, row: 2, polarity: "pos" },
          { col: 3, row: 2, polarity: "neg" },
          { col: 3, row: 3, polarity: "pos" },
          { col: 2, row: 3, polarity: "neg" },
        ],
      },
    ]),
    storageKey: "g1436_conduit_progress_v1",
  });

  const GAME_PHASE = Object.freeze({
    READY: "ready",
    RUNNING: "running",
    PAUSED: "paused",
  });

  /* =========================================================================
   * 2. State & Asset Registry Helpers
   * ========================================================================= */
  function createInitialState() {
    return {
      phase: GAME_PHASE.READY,
      menuOpen: true,
      introOpen: false,
      howtoOpen: false,
      levelsOpen: false,
      pauseOpen: false,
      modalOpen: false,
      musicVolume: 0.5,
      animationQuality: "high",
      progress: loadProgress(),
      activeSector: CONFIG.sectors[0],
      elapsedSeconds: 0,
      missionTimer: 120,
      energyRemaining: null,
      score: 0,
      stability: 100,
      gridCols: 4,
      gridRows: 4,
      cursor: { col: 1, row: 1 },
      selectedMiniNode: null,
      feedback: null,
      connectionBursts: [],
      surges: [],
      incorrectCount: 0,
      achievementToast: null,
      levelCompleted: false,
      gameOver: false,
      miniNodes: CONFIG.sectors[0].pattern.map((n) => ({ ...n })),
      wallNodes: [],
      showGrid: true,
      particlesEnabled: true,
      muted: false,
      volume: 0.7,
      audioUnlocked: false,
      dpr: 1,
      canvasScale: 1,
      fps: 0,
      fpsAccumulator: 0,
      fpsFrames: 0,
      assetsLoaded: false,
      lastHudSignature: "",
      lastPlacementAt: 0,
      sparks: [],
      screenFlash: null,
      levelIntroTimer: 2.2,
      input: createInputState(),
    };
  }

  function loadProgress() {
    const fallback = { unlockedMax: 1, completed: {}, stars: {}, achievements: {}, highScore: 0 };
    try {
      const raw = window.localStorage.getItem(CONFIG.storageKey);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        unlockedMax: Math.max(1, Number(parsed.unlockedMax) || 1),
        completed: parsed.completed && typeof parsed.completed === "object" ? parsed.completed : {},
        stars: parsed.stars && typeof parsed.stars === "object" ? parsed.stars : {},
        achievements:
          parsed.achievements && typeof parsed.achievements === "object" ? parsed.achievements : {},
        highScore: Number(parsed.highScore) || 0,
      };
    } catch {
      return fallback;
    }
  }

  function saveProgress(progress) {
    try {
      window.localStorage.setItem(CONFIG.storageKey, JSON.stringify(progress));
    } catch {
      // Ignore storage quota / privacy mode errors cleanly.
    }
  }

  function createInputState() {
    return {
      pointerX: CONFIG.logicalWidth * 0.5,
      pointerY: CONFIG.logicalHeight * 0.5,
      pointerInside: false,
      pointerDown: false,
      pressedKeys: new Set(),
    };
  }

  function createAssetManifest() {
    return {
      images: [],
      sprites: [],
      audio: [],
      fonts: [],
    };
  }

  function preloadAssets(manifest) {
    const totalCount =
      manifest.images.length +
      manifest.sprites.length +
      manifest.audio.length +
      manifest.fonts.length;

    return Promise.resolve({
      total: totalCount,
      loaded: totalCount,
      images: new Map(),
      sprites: new Map(),
      audio: new Map(),
    });
  }

  /* =========================================================================
   * 3. DOM & Canvas Setup
   * ========================================================================= */
  function queryElements() {
    return {
      canvasFrame: document.getElementById("canvas-frame"),
      canvas: document.getElementById("game-canvas"),
      hudSector: document.getElementById("hud-sector"),
      hudLevel: document.getElementById("hud-level"),
      hudScore: document.getElementById("hud-score"),
      hudTimer: document.getElementById("hud-timer"),
      hudStability: document.getElementById("hud-stability"),
      hudStabilityChip: document.getElementById("hud-stability-chip"),
      hudStabilityFill: document.getElementById("hud-stability-fill"),
      hudConnections: document.getElementById("hud-connections"),
      hudObjective: document.getElementById("hud-objective"),
      hudPhase: document.getElementById("hud-phase"),
      hudFps: document.getElementById("hud-fps"),
      hudPointer: document.getElementById("hud-pointer"),
      btnToggleRun: document.getElementById("btn-toggle-run"),
      btnReset: document.getElementById("btn-reset"),
      btnMute: document.getElementById("btn-mute"),
      btnGrid: document.getElementById("btn-grid"),
      btnOpenMenu: document.getElementById("btn-open-menu"),
      mainMenu: document.getElementById("main-menu"),
      menuParticles: document.getElementById("menu-particles"),
      menuButtons: document.querySelectorAll("[data-menu-action]"),
      modalBackdrop: document.getElementById("menu-modal-backdrop"),
      modalEyebrow: document.getElementById("modal-eyebrow"),
      modalTitle: document.getElementById("modal-title"),
      modalBody: document.getElementById("modal-body"),
      btnModalClose: document.getElementById("btn-modal-close"),
      introScreen: document.getElementById("intro-screen"),
      btnStartMission: document.getElementById("btn-start-mission"),
      btnSkipIntro: document.getElementById("btn-skip-intro"),
      howtoScreen: document.getElementById("howto-screen"),
      btnHowtoBack: document.getElementById("btn-howto-back"),
      btnHowtoBackBottom: document.getElementById("btn-howto-back-bottom"),
      levelsScreen: document.getElementById("levels-screen"),
      levelsGrid: document.getElementById("levels-grid"),
      levelsProgressText: document.getElementById("levels-progress-text"),
      levelsStarsText: document.getElementById("levels-stars-text"),
      levelsProgressFill: document.getElementById("levels-progress-fill"),
      btnLevelsBack: document.getElementById("btn-levels-back"),
      completeBackdrop: document.getElementById("complete-modal-backdrop"),
      completeEyebrow: document.getElementById("complete-eyebrow"),
      completeTitle: document.getElementById("complete-title"),
      completeStars: document.getElementById("complete-stars"),
      completeStats: document.getElementById("complete-stats"),
      btnReplayLevel: document.getElementById("btn-replay-level"),
      btnCompleteLevels: document.getElementById("btn-complete-levels"),
      btnNextLevel: document.getElementById("btn-next-level"),
      gameoverBackdrop: document.getElementById("gameover-modal-backdrop"),
      gameoverReason: document.getElementById("gameover-reason"),
      gameoverStats: document.getElementById("gameover-stats"),
      btnGameoverRetry: document.getElementById("btn-gameover-retry"),
      btnGameoverMenu: document.getElementById("btn-gameover-menu"),
      pauseScreen: document.getElementById("pause-screen"),
      btnPauseResume: document.getElementById("btn-pause-resume"),
      btnPauseRestart: document.getElementById("btn-pause-restart"),
      btnPauseSettings: document.getElementById("btn-pause-settings"),
      btnPauseMenu: document.getElementById("btn-pause-menu"),
    };
  }

  function createCanvasContext(canvas) {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) {
      throw new Error("Could not acquire 2D rendering context.");
    }
    return ctx;
  }

  function resizeCanvas(elements, ctx, state) {
    const frame = elements.canvasFrame;
    const canvas = elements.canvas;
    const availableWidth = Math.max(320, frame.clientWidth);
    const availableHeight = Math.max(180, frame.clientHeight);

    const aspectRatio = CONFIG.logicalWidth / CONFIG.logicalHeight;
    let cssWidth = availableWidth;
    let cssHeight = cssWidth / aspectRatio;

    if (cssHeight > availableHeight) {
      cssHeight = availableHeight;
      cssWidth = cssHeight * aspectRatio;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(cssWidth * dpr);
    const pixelHeight = Math.round(cssHeight * dpr);

    canvas.style.width = Math.floor(cssWidth) + "px";
    canvas.style.height = Math.floor(cssHeight) + "px";

    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }

    const scaleX = pixelWidth / CONFIG.logicalWidth;
    const scaleY = pixelHeight / CONFIG.logicalHeight;
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

    state.dpr = dpr;
    state.canvasScale = cssWidth / CONFIG.logicalWidth;
  }

  function toLogicalCoordinates(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return { x: 0, y: 0 };
    }
    const x = ((clientX - rect.left) / rect.width) * CONFIG.logicalWidth;
    const y = ((clientY - rect.top) / rect.height) * CONFIG.logicalHeight;
    return {
      x: Math.max(0, Math.min(CONFIG.logicalWidth, x)),
      y: Math.max(0, Math.min(CONFIG.logicalHeight, y)),
    };
  }

  /* =========================================================================
   * 4. Menu Particle System
   * ========================================================================= */
  function createParticleSystem(canvas, state) {
    const ctx = canvas.getContext("2d");
    const particles = [];
    const palette = ["#00f0ff", "#2d7dff", "#b565ff"];
    let width = 0;
    let height = 0;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    }

    function spawnParticle() {
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 26,
        vy: -10 - Math.random() * 24,
        radius: 1 + Math.random() * 2.2,
        alpha: 0.25 + Math.random() * 0.65,
        color: palette[Math.floor(Math.random() * palette.length)],
      };
    }

    function initParticles() {
      resize();
      particles.length = 0;
      for (let i = 0; i < CONFIG.particleCount; i += 1) {
        particles.push(spawnParticle());
      }
    }

    function updateAndDraw(dt) {
      if (!ctx || !state.menuOpen) return;
      ctx.clearRect(0, 0, width, height);
      if (!state.particlesEnabled) return;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        if (state.animationQuality === "high") {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    }

    initParticles();
    return { resize, updateAndDraw };
  }

  /* =========================================================================
   * 5. Main Menu & Modal Controllers
   * ========================================================================= */
  function setMenuVisibility(elements, state, visible) {
    state.menuOpen = visible;
    elements.mainMenu.classList.toggle("is-visible", visible);
    elements.mainMenu.setAttribute("aria-hidden", String(!visible));
    if (!visible) {
      closeModal(elements, state);
      if (!state.introOpen) {
        elements.canvas.focus();
      }
    }
  }

  function setIntroVisibility(elements, state, visible) {
    state.introOpen = visible;
    elements.introScreen.classList.toggle("is-visible", visible);
    elements.introScreen.setAttribute("aria-hidden", String(!visible));
    if (visible) {
      elements.btnStartMission.focus();
    } else {
      elements.canvas.focus();
    }
  }

  function setPauseVisibility(elements, state, visible) {
    state.pauseOpen = visible;
    elements.pauseScreen.classList.toggle("is-visible", visible);
    elements.pauseScreen.setAttribute("aria-hidden", String(!visible));
    if (visible) {
      setGamePhase(state, GAME_PHASE.PAUSED);
      elements.btnPauseResume.focus();
    } else if (!state.menuOpen && !state.levelCompleted) {
      setGamePhase(state, GAME_PHASE.RUNNING);
      elements.canvas.focus();
    }
    updateHUD(elements, state);
  }

  function setHowtoVisibility(elements, state, visible) {
    state.howtoOpen = visible;
    elements.howtoScreen.classList.toggle("is-visible", visible);
    elements.howtoScreen.setAttribute("aria-hidden", String(!visible));
    if (visible) {
      elements.btnHowtoBack.focus();
    }
  }

  function renderLevelsScreen(elements, state) {
    const completedCount = CONFIG.sectors.filter((s) => Boolean(state.progress.completed[s.id])).length;
    const totalStars = CONFIG.sectors.reduce((sum, s) => sum + (Number(state.progress.stars[s.id]) || 0), 0);
    const pct = Math.round((completedCount / CONFIG.sectors.length) * 100);

    elements.levelsProgressText.textContent =
      "CAMPAIGN PROGRESS: " + completedCount + " / " + CONFIG.sectors.length + " SECTORS";
    elements.levelsStarsText.textContent = totalStars + " / " + CONFIG.sectors.length * 3 + " \u2605";
    elements.levelsProgressFill.style.width = pct + "%";

    elements.levelsGrid.innerHTML = CONFIG.sectors
      .map((sector) => {
        const isUnlocked = sector.id <= state.progress.unlockedMax;
        const isCompleted = Boolean(state.progress.completed[sector.id]);
        const earnedStars = Number(state.progress.stars[sector.id]) || 0;
        const starsHtml = [1, 2, 3]
          .map((n) => '<span class="' + (n <= earnedStars ? "star-earned" : "") + '">\u2605</span>')
          .join("");
        const statusText = !isUnlocked
          ? "\uD83D\uDD12 LOCKED"
          : isCompleted
            ? "\u2713 COMPLETED"
            : "UNLOCKED";

        return (
          '<button type="button" class="mission-card' +
          (isUnlocked ? "" : " is-locked") +
          '" data-theme="' +
          sector.theme +
          '" data-level-id="' +
          sector.id +
          '"' +
          (isUnlocked ? "" : " disabled") +
          ">" +
          '<div class="mission-top">' +
          '<span class="mission-num">' +
          sector.code +
          "</span>" +
          '<span class="mission-diff">' +
          sector.difficulty +
          "</span>" +
          "</div>" +
          '<h3 class="mission-name">' +
          sector.name +
          "</h3>" +
          '<p class="mission-desc">' +
          sector.description +
          "</p>" +
          '<div class="mission-footer">' +
          '<span class="mission-status">' +
          statusText +
          "</span>" +
          '<span class="mission-stars" aria-label="' +
          earnedStars +
          ' of 3 stars">' +
          starsHtml +
          "</span>" +
          "</div>" +
          "</button>"
        );
      })
      .join("");

    elements.levelsGrid.querySelectorAll("[data-level-id]:not([disabled])").forEach((card) => {
      card.addEventListener("click", () => {
        const id = Number(card.getAttribute("data-level-id"));
        const chosen = CONFIG.sectors.find((s) => s.id === id) || CONFIG.sectors[0];
        state.activeSector = chosen;
        resetSession(state);
        setLevelsVisibility(elements, state, false);
        setMenuVisibility(elements, state, false);
        setGamePhase(state, GAME_PHASE.RUNNING);
        updateHUD(elements, state);
      });
    });
  }

  function setLevelsVisibility(elements, state, visible) {
    state.levelsOpen = visible;
    if (visible) {
      renderLevelsScreen(elements, state);
    }
    elements.levelsScreen.classList.toggle("is-visible", visible);
    elements.levelsScreen.setAttribute("aria-hidden", String(!visible));
    if (visible) {
      elements.btnLevelsBack.focus();
    }
  }

  function launchLevelOne(elements, state) {
    state.activeSector = CONFIG.sectors[0];
    resetSession(state);
    setIntroVisibility(elements, state, false);
    setMenuVisibility(elements, state, false);
    setGamePhase(state, GAME_PHASE.RUNNING);
    updateHUD(elements, state);
  }

  function openModal(elements, state, eyebrow, title, htmlContent) {
    state.modalOpen = true;
    elements.modalEyebrow.textContent = eyebrow;
    elements.modalTitle.textContent = title;
    elements.modalBody.innerHTML = htmlContent;
    elements.modalBackdrop.classList.add("is-open");
    elements.modalBackdrop.setAttribute("aria-hidden", "false");
  }

  function closeModal(elements, state) {
    state.modalOpen = false;
    elements.modalBackdrop.classList.remove("is-open");
    elements.modalBackdrop.setAttribute("aria-hidden", "true");
  }

  function showLevelSelectModal(elements, state, onSelectSector) {
    const cardsHtml = CONFIG.sectors
      .map(
        (sector) =>
          '<button type="button" class="level-card" data-sector-id="' +
          sector.id +
          '">' +
          '<span class="level-code">' +
          sector.code +
          "</span>" +
          '<span class="level-name">' +
          sector.name +
          "</span>" +
          '<span class="level-meta">' +
          sector.meta +
          "</span>" +
          "</button>"
      )
      .join("");

    openModal(
      elements,
      state,
      "SECTOR DIRECTORY",
      "LEVEL SELECT",
      '<div class="level-grid">' + cardsHtml + "</div>"
    );

    const cards = elements.modalBody.querySelectorAll("[data-sector-id]");
    cards.forEach((card) => {
      card.addEventListener("click", () => {
        const id = Number(card.getAttribute("data-sector-id"));
        const chosen = CONFIG.sectors.find((s) => s.id === id) || CONFIG.sectors[0];
        onSelectSector(chosen);
      });
    });
  }

  function showHowToPlayModal(elements, state) {
    const html =
      '<ol class="guide-list">' +
      "<li><strong>Route the Plasma:</strong> Align and link conduit segments between energy sources and pantograph receivers.</li>" +
      "<li><strong>Pantograph Sync:</strong> Linked pantograph arms mirror movements across coupled nodes.</li>" +
      "<li><strong>Controls:</strong> Use <kbd>Space</kbd> to Start/Pause, <kbd>R</kbd> to Reset, <kbd>G</kbd> to toggle the grid, and <kbd>Esc</kbd> to return to this menu.</li>" +
      "</ol>";

    openModal(elements, state, "OPERATOR BRIEFING", "HOW TO PLAY", html);
  }

  function showSettingsModal(elements, state, dispatch) {
    const html =
      '<div class="settings-list">' +
      '<div class="setting-row">' +
      '<div><span class="setting-label">Audio Output</span><span class="setting-desc">Toggle game sound effects and cues</span></div>' +
      '<button type="button" class="btn" id="modal-toggle-mute">' +
      (state.muted ? "Off" : "On") +
      "</button>" +
      "</div>" +
      '<div class="setting-row">' +
      '<div><span class="setting-label">Music Volume</span><span class="setting-desc">Ambient synth level</span></div>' +
      '<input type="range" id="modal-music-slider" min="0" max="100" value="' +
      Math.round(state.musicVolume * 100) +
      '">' +
      "</div>" +
      '<div class="setting-row">' +
      '<div><span class="setting-label">SFX Volume</span><span class="setting-desc">Sound effects level</span></div>' +
      '<input type="range" id="modal-volume-slider" min="0" max="100" value="' +
      Math.round(state.volume * 100) +
      '">' +
      "</div>" +
      '<div class="setting-row">' +
      '<div><span class="setting-label">Fullscreen Mode</span><span class="setting-desc">Toggle browser fullscreen</span></div>' +
      '<button type="button" class="btn" id="modal-toggle-fullscreen">' +
      (document.fullscreenElement ? "Exit" : "Enter") +
      "</button>" +
      "</div>" +
      '<div class="setting-row">' +
      '<div><span class="setting-label">Animation Quality</span><span class="setting-desc">Particle &amp; glow density</span></div>' +
      '<button type="button" class="btn" id="modal-toggle-quality">' +
      (state.animationQuality === "high" ? "High" : "Low") +
      "</button>" +
      "</div>" +
      '<div class="setting-row">' +
      '<div><span class="setting-label">Keyboard Controls</span><span class="setting-desc">Arrows/WASD Move &middot; Space Place &middot; R Reset &middot; ESC Pause</span></div>' +
      "</div>" +
      '<div class="setting-row">' +
      '<div><span class="setting-label">Drafting Grid</span><span class="setting-desc">Show blueprint alignment grid on canvas</span></div>' +
      '<button type="button" class="btn" id="modal-toggle-grid">' +
      (state.showGrid ? "On" : "Off") +
      "</button>" +
      "</div>" +
      '<div class="setting-row">' +
      '<div><span class="setting-label">Menu Particles</span><span class="setting-desc">Animated plasma motes in main menu</span></div>' +
      '<button type="button" class="btn" id="modal-toggle-particles">' +
      (state.particlesEnabled ? "On" : "Off") +
      "</button>" +
      "</div>" +
      "</div>";

    openModal(elements, state, "SYSTEM PREFERENCES", "SETTINGS", html);

    const btnMute = document.getElementById("modal-toggle-mute");
    const musicSlider = document.getElementById("modal-music-slider");
    const volumeSlider = document.getElementById("modal-volume-slider");
    const btnFullscreen = document.getElementById("modal-toggle-fullscreen");
    const btnQuality = document.getElementById("modal-toggle-quality");
    const btnGrid = document.getElementById("modal-toggle-grid");
    const btnParticles = document.getElementById("modal-toggle-particles");

    btnMute.addEventListener("click", () => {
      dispatch("toggleMute");
      btnMute.textContent = state.muted ? "Off" : "On";
    });
    musicSlider.addEventListener("input", () => {
      unlockAudio(state);
      state.musicVolume = Number(musicSlider.value) / 100;
    });
    volumeSlider.addEventListener("input", () => {
      unlockAudio(state);
      state.volume = Number(volumeSlider.value) / 100;
    });
    btnFullscreen.addEventListener("click", () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
        btnFullscreen.textContent = "Exit";
      } else {
        document.exitFullscreen().catch(() => {});
        btnFullscreen.textContent = "Enter";
      }
    });
    btnQuality.addEventListener("click", () => {
      state.animationQuality = state.animationQuality === "high" ? "low" : "high";
      state.particlesEnabled = state.animationQuality === "high";
      btnQuality.textContent = state.animationQuality === "high" ? "High" : "Low";
    });
    btnGrid.addEventListener("click", () => {
      dispatch("toggleGrid");
      btnGrid.textContent = state.showGrid ? "On" : "Off";
    });
    btnParticles.addEventListener("click", () => {
      state.particlesEnabled = !state.particlesEnabled;
      btnParticles.textContent = state.particlesEnabled ? "On" : "Off";
    });
  }

  function showCreditsModal(elements, state) {
    const html =
      '<div class="credits-block">' +
      '<div class="credits-card"><span class="credits-role">Project</span><strong>G1436: Conduit Pantograph</strong></div>' +
      '<div class="credits-card"><span class="credits-role">Architecture</span>Vanilla HTML5 Canvas, CSS3 Animations &amp; JavaScript</div>' +
      '<div class="credits-card"><span class="credits-role">Interface</span>Futuristic Plasma Core &amp; Circuit HUD</div>' +
      "</div>";

    openModal(elements, state, "TRANSMISSION LOG", "CREDITS", html);
  }

  /* =========================================================================
   * 6. State Transitions
   * ========================================================================= */
  function setGamePhase(state, nextPhase) {
    state.phase = nextPhase;
  }

  function toggleRunPause(state) {
    if (state.phase === GAME_PHASE.RUNNING) {
      setGamePhase(state, GAME_PHASE.PAUSED);
    } else {
      setGamePhase(state, GAME_PHASE.RUNNING);
    }
  }

  function resetSession(state) {
    state.elapsedSeconds = 0;
    state.missionTimer = state.activeSector.timerSeconds || 120;
    state.energyRemaining =
      typeof state.activeSector.energyBudget === "number" ? state.activeSector.energyBudget : null;
    state.score = 0;
    state.stability =
      typeof state.activeSector.initialStability === "number" ? state.activeSector.initialStability : 100;
    state.cursor = { col: 0, row: 0 };
    state.selectedMiniNode = null;
    state.feedback = null;
    state.connectionBursts = [];
    state.incorrectCount = 0;
    state.levelCompleted = false;
    state.gameOver = false;
    state.levelIntroTimer = 2.2;
    const surgeSpeed = state.activeSector.surgeSpeed || 0.45;
    state.surges = state.activeSector.hasSurges
      ? [
          { axis: "row", index: 1, pos: 0, speed: surgeSpeed },
          { axis: "col", index: 2, pos: 0.5, speed: surgeSpeed * 0.85 },
        ]
      : [];
    state.miniNodes = state.activeSector.pattern.map((n) => ({ ...n }));
    state.wallNodes = [];
    state.fpsAccumulator = 0;
    state.fpsFrames = 0;
    setGamePhase(state, GAME_PHASE.READY);
  }

  function toggleMute(state) {
    state.muted = !state.muted;
  }

  function toggleGrid(state) {
    state.showGrid = !state.showGrid;
  }

  function moveCursor(state, dCol, dRow) {
    state.cursor.col = Math.max(0, Math.min(state.gridCols - 1, state.cursor.col + dCol));
    state.cursor.row = Math.max(0, Math.min(state.gridRows - 1, state.cursor.row + dRow));
  }

  let audioCtx = null;

  function unlockAudio(state) {
    state.audioUnlocked = true;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx && !audioCtx) audioCtx = new Ctx();
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    } catch {
      // Ignore audio restrictions cleanly.
    }
  }

  function playTone(state, freq, duration, type) {
    if (state.muted || !state.audioUnlocked || state.volume <= 0) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.1 * state.volume, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // Ignore audio autoplay restrictions cleanly.
    }
  }

  function triggerScreenFlash(state, color, duration) {
    state.screenFlash = { color, age: 0, duration: duration || 0.25 };
  }

  function spawnSparks(state, col, row, color) {
    const wall = getWallPanelRect();
    const center = getCellCenter(wall, state.gridCols, state.gridRows, col, row);
    for (let i = 0; i < 10; i += 1) {
      const angle = (Math.PI * 2 * i) / 10 + Math.random() * 0.4;
      const speed = 60 + Math.random() * 110;
      state.sparks.push({
        x: center.x,
        y: center.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        duration: 0.35 + Math.random() * 0.2,
        color: color || "#00f0ff",
      });
    }
  }

  function isCellBlocked(state, col, row) {
    const blocked = state.activeSector.blockedCells;
    if (!blocked) return false;
    return blocked.some((b) => b.col === col && b.row === row);
  }

  function setActionFeedback(state, type, text, col, row) {
    state.feedback = {
      type,
      text,
      col,
      row,
      timer: 1.1,
    };
  }

  function selectMiniatureBlock(state, col, row) {
    if (isCellBlocked(state, col, row)) {
      playTone(state, 180, 0.14, "sawtooth");
      setActionFeedback(state, "error", "CELL BLOCKED", col, row);
      return;
    }
    const miniMatch = state.miniNodes.find((n) => n.col === col && n.row === row);
    if (!miniMatch) {
      playTone(state, 200, 0.1, "triangle");
      setActionFeedback(state, "error", "NO BLUEPRINT BLOCK", col, row);
      return;
    }
    const alreadyPlaced = state.wallNodes.some((n) => n.col === col && n.row === row);
    if (alreadyPlaced) {
      setActionFeedback(state, "error", "ALREADY SYNCHRONIZED", col, row);
      return;
    }
    state.selectedMiniNode = { ...miniMatch };
    playTone(state, 520, 0.09, "sine");
    setActionFeedback(state, "info", "PANTOGRAPH LOCKED", col, row);
  }

  function arePolaritiesCompatible(polarityA, polarityB) {
    return Boolean(polarityA && polarityB && polarityA !== polarityB);
  }

  function spawnConnectionBurst(state, colA, rowA, colB, rowB) {
    state.connectionBursts.push({
      colA,
      rowA,
      colB,
      rowB,
      age: 0,
      duration: 0.65,
    });
  }

  function evaluateWallConnections(state, placedNode) {
    let validLinks = 0;
    let invalidLinks = 0;

    for (let i = 0; i < state.wallNodes.length; i += 1) {
      const other = state.wallNodes[i];
      if (other.col === placedNode.col && other.row === placedNode.row) continue;

      const sameRow = other.row === placedNode.row;
      const sameCol = other.col === placedNode.col;
      if (!sameRow && !sameCol) continue;

      if (arePolaritiesCompatible(placedNode.polarity, other.polarity)) {
        validLinks += 1;
        spawnConnectionBurst(state, placedNode.col, placedNode.row, other.col, other.row);
      } else {
        invalidLinks += 1;
      }
    }

    if (validLinks > 0) {
      state.stability = Math.min(100, state.stability + validLinks * 6);
      state.score += validLinks * 100;
      unlockAchievement(state, "first_connection", "First Connection");
      setActionFeedback(
        state,
        "success",
        "BRIDGE ACTIVE +" + (250 + validLinks * 100),
        placedNode.col,
        placedNode.row
      );
    } else if (invalidLinks > 0) {
      state.stability = Math.max(0, state.stability - 5);
      state.score = Math.max(0, state.score - 50);
      state.incorrectCount += 1;
      setActionFeedback(state, "error", "SAME POLARITY -50", placedNode.col, placedNode.row);
    } else {
      setActionFeedback(state, "success", "CONDUIT LOCKED +250", placedNode.col, placedNode.row);
    }
  }

  function countOppositePolarityPairs(state) {
    const nodes = state.wallNodes;
    let pairs = 0;
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        if (!arePolaritiesCompatible(nodes[i].polarity, nodes[j].polarity)) continue;
        if (nodes[i].row === nodes[j].row || nodes[i].col === nodes[j].col) {
          pairs += 1;
        }
      }
    }
    return pairs;
  }

  function isCellHitBySurge(state, col, row) {
    for (let i = 0; i < state.surges.length; i += 1) {
      const s = state.surges[i];
      if (s.axis === "row" && s.index === row) {
        const surgeCol = s.pos * state.gridCols;
        if (Math.abs(surgeCol - (col + 0.5)) < 0.6) return true;
      }
      if (s.axis === "col" && s.index === col) {
        const surgeRow = s.pos * state.gridRows;
        if (Math.abs(surgeRow - (row + 0.5)) < 0.6) return true;
      }
    }
    return false;
  }

  function calculateStars(state) {
    if (state.stability >= 85 && state.missionTimer >= 45) return 3;
    if (state.stability >= 60) return 2;
    return 1;
  }

  function unlockAchievement(state, id, title) {
    if (state.progress.achievements[id]) return;
    state.progress.achievements[id] = true;
    saveProgress(state.progress);
    state.achievementToast = { title, timer: 3.0 };
    playTone(state, 960, 0.2, "triangle");
  }

  function completeCurrentLevel(elements, state) {
    if (state.levelCompleted) return;
    state.levelCompleted = true;
    setGamePhase(state, GAME_PHASE.PAUSED);

    const timeBonus = Math.round(state.missionTimer) * 5;
    state.score += 500 + timeBonus;

    const stars = calculateStars(state);
    const id = state.activeSector.id;
    state.progress.completed[id] = true;
    state.progress.stars[id] = Math.max(Number(state.progress.stars[id]) || 0, stars);
    state.progress.highScore = Math.max(state.progress.highScore || 0, state.score);
    if (id < CONFIG.sectors.length) {
      state.progress.unlockedMax = Math.max(state.progress.unlockedMax, id + 1);
    }

    if (id === 1) unlockAchievement(state, "energy_engineer", "Energy Engineer");
    if (state.incorrectCount === 0) unlockAchievement(state, "perfect_alignment", "Perfect Alignment");
    if (id === 4) unlockAchievement(state, "voltage_survivor", "Voltage Survivor");
    const allDone = CONFIG.sectors.every((s) => Boolean(state.progress.completed[s.id]));
    if (allDone) unlockAchievement(state, "master_conduit", "Master Conduit");

    saveProgress(state.progress);

    elements.completeEyebrow.textContent = state.activeSector.code + " · SUBSTATION RESTORED";
    elements.completeTitle.textContent = state.activeSector.name.toUpperCase() + " COMPLETE";
    elements.completeStars.innerHTML = [1, 2, 3]
      .map((n) => '<span class="' + (n <= stars ? "star-earned" : "") + '">\u2605</span>')
      .join("");

    const mins = Math.floor(state.missionTimer / 60);
    const secs = Math.floor(state.missionTimer % 60);
    const timeStr = String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");

    elements.completeStats.innerHTML =
      '<div class="complete-stat"><span class="complete-stat-label">Score</span><span class="complete-stat-value">' +
      state.score +
      '</span></div>' +
      '<div class="complete-stat"><span class="complete-stat-label">Time Left</span><span class="complete-stat-value">' +
      timeStr +
      '</span></div>' +
      '<div class="complete-stat"><span class="complete-stat-label">Stability</span><span class="complete-stat-value">' +
      Math.round(state.stability) +
      '%</span></div>';

    const hasNext = id < CONFIG.sectors.length;
    if (!hasNext) {
      elements.completeEyebrow.textContent = "CENTRAL REACTOR ACTIVATED";
      elements.completeTitle.textContent = "GAME COMPLETED — VICTORY!";
      playTone(state, 880, 0.28, "triangle");
    }
    elements.btnNextLevel.style.display = hasNext ? "" : "none";
    elements.completeBackdrop.classList.add("is-open");
    elements.completeBackdrop.setAttribute("aria-hidden", "false");
  }

  function closeCompleteModal(elements) {
    elements.completeBackdrop.classList.remove("is-open");
    elements.completeBackdrop.setAttribute("aria-hidden", "true");
  }

  function triggerGameOver(elements, state, reason) {
    if (state.gameOver || state.levelCompleted) return;
    state.gameOver = true;
    setGamePhase(state, GAME_PHASE.PAUSED);
    playTone(state, 130, 0.35, "sawtooth");

    elements.gameoverReason.textContent = reason;
    elements.gameoverStats.innerHTML =
      '<div class="complete-stat"><span class="complete-stat-label">Level</span><span class="complete-stat-value">' +
      state.activeSector.code +
      '</span></div>' +
      '<div class="complete-stat"><span class="complete-stat-label">Final Score</span><span class="complete-stat-value">' +
      state.score +
      '</span></div>' +
      '<div class="complete-stat"><span class="complete-stat-label">High Score</span><span class="complete-stat-value">' +
      (state.progress.highScore || 0) +
      '</span></div>';

    elements.gameoverBackdrop.classList.add("is-open");
    elements.gameoverBackdrop.setAttribute("aria-hidden", "false");
  }

  function closeGameOverModal(elements) {
    elements.gameoverBackdrop.classList.remove("is-open");
    elements.gameoverBackdrop.setAttribute("aria-hidden", "true");
  }

  function placeOnLargeWall(state, col, row) {
    if (!state.selectedMiniNode) {
      setActionFeedback(state, "error", "SELECT MINI BLOCK FIRST", col, row);
      return;
    }

    if (isCellHitBySurge(state, col, row)) {
      state.stability = Math.max(0, state.stability - 12);
      playTone(state, 140, 0.22, "sawtooth");
      spawnSparks(state, col, row, "#ff4d6d");
      triggerScreenFlash(state, "rgba(255, 77, 109, 0.28)", 0.25);
      setActionFeedback(state, "error", "VOLTAGE SURGE! WAIT", col, row);
      return;
    }

    if (isCellBlocked(state, col, row)) {
      playTone(state, 160, 0.16, "sawtooth");
      setActionFeedback(state, "error", "CELL BLOCKED", col, row);
      return;
    }

    if (state.energyRemaining !== null && state.energyRemaining <= 0) {
      playTone(state, 150, 0.18, "sawtooth");
      setActionFeedback(state, "error", "OUT OF ENERGY", col, row);
      return;
    }

    const targetMatches =
      state.selectedMiniNode.col === col && state.selectedMiniNode.row === row;
    const alreadyPlaced = state.wallNodes.some((n) => n.col === col && n.row === row);

    if (!targetMatches || alreadyPlaced) {
      state.stability = Math.max(0, state.stability - 8);
      state.score = Math.max(0, state.score - 50);
      state.incorrectCount += 1;
      playTone(state, 190, 0.14, "sawtooth");
      setActionFeedback(state, "error", "ALIGNMENT MISMATCH -50", col, row);
      return;
    }

    if (state.energyRemaining !== null) {
      state.energyRemaining = Math.max(0, state.energyRemaining - 1);
    }
    const placedNode = { ...state.selectedMiniNode };
    state.wallNodes.push(placedNode);
    state.score += 250;
    state.selectedMiniNode = null;
    playTone(state, 680, 0.12, "triangle");
    spawnSparks(state, col, row, "#00f0ff");
    evaluateWallConnections(state, placedNode);
  }

  function placeNodeAtCursor(state) {
    const now = performance.now();
    if (now - state.lastPlacementAt < 120) return;
    state.lastPlacementAt = now;

    const { col, row } = state.cursor;
    if (!state.selectedMiniNode) {
      selectMiniatureBlock(state, col, row);
    } else {
      placeOnLargeWall(state, col, row);
    }
  }

  /* =========================================================================
   * 7. Input & UI Binding
   * ========================================================================= */
  function bindInputListeners(canvas, state, elements, dispatch) {
    function updatePointer(event) {
      const point = toLogicalCoordinates(canvas, event.clientX, event.clientY);
      state.input.pointerX = point.x;
      state.input.pointerY = point.y;
    }

    canvas.addEventListener("pointerenter", (event) => {
      state.input.pointerInside = true;
      updatePointer(event);
    });

    canvas.addEventListener("pointermove", (event) => {
      state.input.pointerInside = true;
      updatePointer(event);
      const mini = getMiniPanelRect();
      const wall = getWallPanelRect();
      const px = state.input.pointerX;
      const py = state.input.pointerY;

      if (px >= mini.x && px <= mini.x + mini.w && py >= mini.y && py <= mini.y + mini.h) {
        state.cursor.col = Math.min(state.gridCols - 1, Math.floor((px - mini.x) / (mini.w / state.gridCols)));
        state.cursor.row = Math.min(state.gridRows - 1, Math.floor((py - mini.y) / (mini.h / state.gridRows)));
      } else if (px >= wall.x && px <= wall.x + wall.w && py >= wall.y && py <= wall.y + wall.h) {
        state.cursor.col = Math.min(state.gridCols - 1, Math.floor((px - wall.x) / (wall.w / state.gridCols)));
        state.cursor.row = Math.min(state.gridRows - 1, Math.floor((py - wall.y) / (wall.h / state.gridRows)));
      }
    });

    canvas.addEventListener("pointerdown", (event) => {
      canvas.focus();
      state.input.pointerDown = true;
      state.input.pointerInside = true;
      updatePointer(event);
      if (!state.menuOpen && !state.introOpen && !state.howtoOpen && !state.levelsOpen && !state.pauseOpen) {
        if (state.phase !== GAME_PHASE.RUNNING) {
          setGamePhase(state, GAME_PHASE.RUNNING);
        }
        const mini = getMiniPanelRect();
        const wall = getWallPanelRect();
        const px = state.input.pointerX;
        const py = state.input.pointerY;

        if (px >= mini.x && px <= mini.x + mini.w && py >= mini.y && py <= mini.y + mini.h) {
          selectMiniatureBlock(state, state.cursor.col, state.cursor.row);
        } else if (px >= wall.x && px <= wall.x + wall.w && py >= wall.y && py <= wall.y + wall.h) {
          placeOnLargeWall(state, state.cursor.col, state.cursor.row);
        }
      }
    });

    window.addEventListener("pointerup", () => {
      state.input.pointerDown = false;
    });

    canvas.addEventListener("pointerleave", () => {
      state.input.pointerInside = false;
    });

    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      state.input.pressedKeys.add(key);

      if (key === "escape") {
        if (state.modalOpen) {
          closeModal(elements, state);
        } else if (state.levelsOpen) {
          setLevelsVisibility(elements, state, false);
        } else if (state.howtoOpen) {
          setHowtoVisibility(elements, state, false);
        } else if (state.introOpen) {
          launchLevelOne(elements, state);
        } else if (!state.menuOpen) {
          setPauseVisibility(elements, state, !state.pauseOpen);
        }
        return;
      }

      if (state.menuOpen || state.introOpen || state.howtoOpen || state.levelsOpen || state.pauseOpen) {
        return;
      }

      if (key === " " || key === "spacebar") {
        if (document.activeElement && document.activeElement.tagName === "BUTTON") {
          return;
        }
        event.preventDefault();
        if (state.phase === GAME_PHASE.RUNNING) {
          placeNodeAtCursor(state);
        } else {
          dispatch("toggleRun");
        }
      } else if (key === "arrowup" || key === "w") {
        event.preventDefault();
        moveCursor(state, 0, -1);
      } else if (key === "arrowdown" || key === "s") {
        event.preventDefault();
        moveCursor(state, 0, 1);
      } else if (key === "arrowleft" || key === "a") {
        event.preventDefault();
        moveCursor(state, -1, 0);
      } else if (key === "arrowright" || key === "d") {
        event.preventDefault();
        moveCursor(state, 1, 0);
      } else if (key === "r") {
        dispatch("reset");
      } else if (key === "m") {
        dispatch("toggleMute");
      } else if (key === "g") {
        dispatch("toggleGrid");
      }
    });

    window.addEventListener("keyup", (event) => {
      state.input.pressedKeys.delete(event.key.toLowerCase());
    });
  }

  function bindUIControls(elements, state, dispatch) {
    elements.btnToggleRun.addEventListener("click", () => dispatch("toggleRun"));
    elements.btnReset.addEventListener("click", () => dispatch("reset"));
    elements.btnMute.addEventListener("click", () => dispatch("toggleMute"));
    elements.btnGrid.addEventListener("click", () => dispatch("toggleGrid"));
    elements.btnOpenMenu.addEventListener("click", () => {
      setMenuVisibility(elements, state, true);
    });

    elements.btnModalClose.addEventListener("click", () => {
      closeModal(elements, state);
    });

    elements.modalBackdrop.addEventListener("click", (event) => {
      if (event.target === elements.modalBackdrop) {
        closeModal(elements, state);
      }
    });

    elements.menuButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const action = button.getAttribute("data-menu-action");
        if (action === "play") {
          setMenuVisibility(elements, state, false);
          setIntroVisibility(elements, state, true);
        } else if (action === "levels") {
          setLevelsVisibility(elements, state, true);
        } else if (action === "howto") {
          setHowtoVisibility(elements, state, true);
        } else if (action === "settings") {
          showSettingsModal(elements, state, dispatch);
        } else if (action === "credits") {
          showCreditsModal(elements, state);
        }
      });
    });

    elements.btnStartMission.addEventListener("click", () => {
      launchLevelOne(elements, state);
    });

    elements.btnSkipIntro.addEventListener("click", () => {
      launchLevelOne(elements, state);
    });

    elements.btnHowtoBack.addEventListener("click", () => {
      setHowtoVisibility(elements, state, false);
    });

    elements.btnHowtoBackBottom.addEventListener("click", () => {
      setHowtoVisibility(elements, state, false);
    });

    elements.btnLevelsBack.addEventListener("click", () => {
      setLevelsVisibility(elements, state, false);
    });

    elements.btnReplayLevel.addEventListener("click", () => {
      closeCompleteModal(elements);
      resetSession(state);
      setGamePhase(state, GAME_PHASE.RUNNING);
      updateHUD(elements, state);
    });

    elements.btnNextLevel.addEventListener("click", () => {
      closeCompleteModal(elements);
      const nextId = Math.min(CONFIG.sectors.length, state.activeSector.id + 1);
      state.activeSector = CONFIG.sectors.find((s) => s.id === nextId) || CONFIG.sectors[0];
      resetSession(state);
      setGamePhase(state, GAME_PHASE.RUNNING);
      updateHUD(elements, state);
    });

    elements.btnCompleteLevels.addEventListener("click", () => {
      closeCompleteModal(elements);
      setMenuVisibility(elements, state, true);
      setLevelsVisibility(elements, state, true);
    });
    elements.btnGameoverRetry.addEventListener("click", () => {
      closeGameOverModal(elements);
      resetSession(state);
      setGamePhase(state, GAME_PHASE.RUNNING);
      updateHUD(elements, state);
    });
    elements.btnGameoverMenu.addEventListener("click", () => {
      closeGameOverModal(elements);
      setMenuVisibility(elements, state, true);
    });
    elements.btnPauseResume.addEventListener("click", () => {
      setPauseVisibility(elements, state, false);
    });
    elements.btnPauseRestart.addEventListener("click", () => {
      setPauseVisibility(elements, state, false);
      resetSession(state);
      setGamePhase(state, GAME_PHASE.RUNNING);
      updateHUD(elements, state);
    });
    elements.btnPauseSettings.addEventListener("click", () => {
      showSettingsModal(elements, state, dispatch);
    });
    elements.btnPauseMenu.addEventListener("click", () => {
      setPauseVisibility(elements, state, false);
      setMenuVisibility(elements, state, true);
    });
  }

  function formatPhaseLabel(phase) {
    if (phase === GAME_PHASE.RUNNING) return "Running";
    if (phase === GAME_PHASE.PAUSED) return "Paused";
    return "Ready";
  }

  function updateHUD(elements, state) {
    const phaseLabel = formatPhaseLabel(state.phase);
    const fpsText = state.fps > 0 ? String(state.fps) : "--";
    const pointerText = state.input.pointerInside
      ? "Pointer: " + Math.round(state.input.pointerX) + ", " + Math.round(state.input.pointerY)
      : "Pointer: --, --";
    const toggleLabel = state.phase === GAME_PHASE.RUNNING ? "Pause" : "Start";
    const sectorText = state.activeSector.code + " · " + state.activeSector.name;
    const levelText = String(state.activeSector.id).padStart(2, "0");
    const scoreText = String(state.score).padStart(4, "0");
    const mins = Math.floor(state.missionTimer / 60);
    const secs = Math.floor(state.missionTimer % 60);
    const timerText = String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
    const stabilityPct = Math.round(state.stability);
    const stabilityText = stabilityPct + "%";
    const requiredPairs = state.activeSector.requiredPairs || 3;
    const completedPairs = Math.min(requiredPairs, countOppositePolarityPairs(state));
    const remainingPairs = Math.max(0, requiredPairs - completedPairs);
    const connectionsText = completedPairs + "/" + requiredPairs;
    const objectiveText =
      remainingPairs === 0
        ? "Grid Synchronized"
        : "Pair " + remainingPairs + " more conduit" + (remainingPairs > 1 ? "s" : "");

    const signature = [
      phaseLabel,
      fpsText,
      pointerText,
      sectorText,
      scoreText,
      timerText,
      stabilityText,
      connectionsText,
      objectiveText,
      state.muted ? "1" : "0",
      state.showGrid ? "1" : "0",
    ].join("|");

    if (signature === state.lastHudSignature) {
      return;
    }
    const prevScore = elements.hudScore.textContent;
    state.lastHudSignature = signature;

    elements.hudSector.textContent = sectorText;
    elements.hudLevel.textContent = levelText;
    elements.hudScore.textContent = scoreText;
    if (prevScore !== scoreText && elements.hudScore.parentElement) {
      elements.hudScore.parentElement.classList.add("is-pop");
      window.setTimeout(() => {
        elements.hudScore.parentElement.classList.remove("is-pop");
      }, 200);
    }
    elements.hudTimer.textContent = timerText;
    elements.hudStability.textContent = stabilityText;
    elements.hudStabilityFill.style.width = Math.max(0, Math.min(100, stabilityPct)) + "%";
    elements.hudStabilityChip.classList.toggle("is-low", stabilityPct <= 35);
    elements.hudConnections.textContent = connectionsText;
    elements.hudObjective.textContent = objectiveText;
    elements.hudPhase.textContent = phaseLabel;
    elements.hudFps.textContent = fpsText;
    elements.hudPointer.textContent = pointerText;
    elements.btnToggleRun.textContent = toggleLabel;
    elements.btnMute.textContent = state.muted ? "Audio: Off" : "Audio: On";
    elements.btnMute.setAttribute("aria-pressed", String(state.muted));
    elements.btnGrid.textContent = state.showGrid ? "Grid: On" : "Grid: Off";
    elements.btnGrid.setAttribute("aria-pressed", String(state.showGrid));
  }

  /* =========================================================================
   * 8. Simulation & Canvas Rendering
   * ========================================================================= */
  function updateFpsMetrics(state, rawDt) {
    state.fpsAccumulator += rawDt;
    state.fpsFrames += 1;

    if (state.fpsAccumulator >= 0.4) {
      state.fps = Math.round(state.fpsFrames / state.fpsAccumulator);
      state.fpsAccumulator = 0;
      state.fpsFrames = 0;
    }
  }

  function updateSimulation(state, dt) {
    if (!state.menuOpen && !state.introOpen && !state.howtoOpen && !state.levelsOpen && state.phase === GAME_PHASE.RUNNING) {
      state.elapsedSeconds += dt;
      state.missionTimer = Math.max(0, state.missionTimer - dt);
      if (state.feedback) {
        state.feedback.timer -= dt;
        if (state.feedback.timer <= 0) {
          state.feedback = null;
        }
      }
      for (let i = 0; i < state.surges.length; i += 1) {
        const s = state.surges[i];
        s.pos = (s.pos + s.speed * dt) % 1;
      }
      for (let i = state.connectionBursts.length - 1; i >= 0; i -= 1) {
        state.connectionBursts[i].age += dt;
        if (state.connectionBursts[i].age >= state.connectionBursts[i].duration) {
          state.connectionBursts.splice(i, 1);
        }
      }
      for (let i = state.sparks.length - 1; i >= 0; i -= 1) {
        const sp = state.sparks[i];
        sp.age += dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        if (sp.age >= sp.duration) state.sparks.splice(i, 1);
      }
      if (state.screenFlash) {
        state.screenFlash.age += dt;
        if (state.screenFlash.age >= state.screenFlash.duration) {
          state.screenFlash = null;
        }
      }
      if (state.levelIntroTimer > 0) {
      const alpha = Math.min(1, state.levelIntroTimer);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(5, 10, 20, 0.88)";
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(CONFIG.logicalWidth * 0.5 - 210, 68, 420, 56, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#00f0ff";
      ctx.font = "700 11px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(state.activeSector.code + " // " + state.activeSector.difficulty.toUpperCase(), CONFIG.logicalWidth * 0.5, 78);
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 17px 'Segoe UI', sans-serif";
      ctx.fillText(state.activeSector.name.toUpperCase(), CONFIG.logicalWidth * 0.5, 96);
      ctx.restore();
    }
    if (state.achievementToast) {
        state.achievementToast.timer -= dt;
        if (state.achievementToast.timer <= 0) {
          state.achievementToast = null;
        }
      }
      if (state.levelIntroTimer > 0) {
        state.levelIntroTimer = Math.max(0, state.levelIntroTimer - dt);
      }
    }
  }

  function getMiniPanelRect() {
    return { x: 84, y: 170, w: 300, h: 300 };
  }

  function getWallPanelRect() {
    return { x: 590, y: 110, w: 600, h: 500 };
  }

  function getCellCenter(rect, cols, rows, col, row) {
    const cw = rect.w / cols;
    const ch = rect.h / rows;
    return {
      x: rect.x + cw * (col + 0.5),
      y: rect.y + ch * (row + 0.5),
      cw,
      ch,
    };
  }

  function drawSubstationBackground(ctx, state) {
    const w = CONFIG.logicalWidth;
    const h = CONFIG.logicalHeight;

    // Distinct substation trench gradient per level (1..5)
    const id = state.activeSector.id;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    if (id === 1) {
      bg.addColorStop(0, "#04101f");
      bg.addColorStop(0.55, "#09213f");
      bg.addColorStop(1, "#030a14");
    } else if (id === 2) {
      bg.addColorStop(0, "#060e24");
      bg.addColorStop(0.55, "#0c1f4a");
      bg.addColorStop(1, "#040816");
    } else if (id === 3) {
      bg.addColorStop(0, "#0b0618");
      bg.addColorStop(0.55, "#170d33");
      bg.addColorStop(1, "#070411");
    } else if (id === 4) {
      bg.addColorStop(0, "#18050b");
      bg.addColorStop(0.55, "#2a0b1d");
      bg.addColorStop(1, "#0c040c");
    } else {
      bg.addColorStop(0, "#0c0720");
      bg.addColorStop(0.55, "#1b1042");
      bg.addColorStop(1, "#070414");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Final Reactor Activation Illumination when Level 5 is completed
    if (id === 5 && state.levelCompleted) {
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.7);
      glow.addColorStop(0, "rgba(0, 240, 255, 0.32)");
      glow.addColorStop(0.5, "rgba(181, 101, 255, 0.2)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }

    // Animated environmental lighting sweep
    const sweepX = ((state.elapsedSeconds * 90) % (w + 400)) - 200;
    const sweep = ctx.createLinearGradient(sweepX - 180, 0, sweepX + 180, 0);
    sweep.addColorStop(0, "rgba(0, 240, 255, 0)");
    sweep.addColorStop(0.5, "rgba(0, 240, 255, 0.055)");
    sweep.addColorStop(1, "rgba(0, 240, 255, 0)");
    ctx.fillStyle = sweep;
    ctx.fillRect(0, 0, w, h);

    // Relay trench perspective floor & ceiling structural ribs
    ctx.save();
    ctx.strokeStyle = "rgba(45, 125, 255, 0.14)";
    ctx.lineWidth = 1.5;
    for (let x = 80; x < w; x += 160) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x - 40, 72);
      ctx.moveTo(x, h);
      ctx.lineTo(x - 40, h - 56);
      ctx.stroke();
    }

    // Trench floor horizon line
    ctx.strokeStyle = "rgba(0, 240, 255, 0.22)";
    ctx.beginPath();
    ctx.moveTo(0, h - 56);
    ctx.lineTo(w, h - 56);
    ctx.stroke();
    ctx.restore();
  }

  function drawPanelFrame(ctx, rect, title, accentColor) {
    ctx.save();
    ctx.fillStyle = "rgba(8, 17, 34, 0.84)";
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(rect.x - 16, rect.y - 38, rect.w + 32, rect.h + 54, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.font = "700 12px ui-monospace, 'SFMono-Regular', Menlo, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(title, rect.x, rect.y - 19);
    ctx.restore();
  }

  function drawPolarityNode(ctx, cx, cy, radius, polarity, pulse, elapsed) {
    const isPos = polarity === "pos";
    const color = isPos ? "#2d7dff" : "#ff8c28";
    const glow = isPos ? "rgba(45, 125, 255, 0.72)" : "rgba(255, 140, 40, 0.72)";

    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14 + pulse * 6;
    ctx.fillStyle = isPos ? "rgba(45, 125, 255, 0.34)" : "rgba(255, 140, 40, 0.34)";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.roundRect(cx - radius, cy - radius, radius * 2, radius * 2, 6);
    ctx.fill();
    ctx.stroke();

    // Animated orbiting energy particles
    const orbitR = radius + 6;
    const baseAngle = (elapsed || 0) * (isPos ? 2.4 : -2.4);
    ctx.fillStyle = isPos ? "#70b5ff" : "#ffb566";
    for (let i = 0; i < 3; i += 1) {
      const a = baseAngle + (i * Math.PI * 2) / 3;
      const px = cx + Math.cos(a) * orbitR;
      const py = cy + Math.sin(a) * orbitR;
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 " + Math.round(radius * 1.15) + "px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isPos ? "+" : "-", cx, cy + 1);
    ctx.restore();
  }

  function drawMiniatureBlueprintPanel(ctx, state) {
    const rect = getMiniPanelRect();
    drawPanelFrame(ctx, rect, "MINIATURE BLUEPRINT", "#00f0ff");

    const cw = rect.w / state.gridCols;
    const ch = rect.h / state.gridRows;
    const pulse = Math.sin(state.elapsedSeconds * 3) * 0.5 + 0.5;

    ctx.save();
    for (let r = 0; r < state.gridRows; r += 1) {
      for (let c = 0; c < state.gridCols; c += 1) {
        const x = rect.x + c * cw;
        const y = rect.y + r * ch;
        const blocked = isCellBlocked(state, c, r);
        const isSelected = state.cursor.col === c && state.cursor.row === r;

        ctx.strokeStyle = blocked
          ? "rgba(255, 77, 109, 0.55)"
          : isSelected
            ? "#00f0ff"
            : "rgba(0, 240, 255, 0.2)";
        ctx.lineWidth = isSelected ? 2 : 1;
        ctx.fillStyle = blocked
          ? "rgba(60, 12, 24, 0.72)"
          : isSelected
            ? "rgba(0, 240, 255, 0.14)"
            : "rgba(12, 26, 52, 0.55)";
        ctx.fillRect(x + 3, y + 3, cw - 6, ch - 6);
        ctx.strokeRect(x + 3, y + 3, cw - 6, ch - 6);
        if (blocked) {
          ctx.fillStyle = "rgba(255, 77, 109, 0.75)";
          ctx.font = "700 14px ui-monospace, monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("X", x + cw * 0.5, y + ch * 0.5);
        }
      }
    }
    ctx.restore();

    for (let i = 0; i < state.miniNodes.length; i += 1) {
      const node = state.miniNodes[i];
      const center = getCellCenter(rect, state.gridCols, state.gridRows, node.col, node.row);
      drawPolarityNode(ctx, center.x, center.y, 18, node.polarity, pulse, state.elapsedSeconds);
    }
  }

  function drawLargeBlueprintWall(ctx, state) {
    const rect = getWallPanelRect();
    drawPanelFrame(ctx, rect, "LARGE ENERGY WALL // " + state.activeSector.code, "#b565ff");

    const cw = rect.w / state.gridCols;
    const ch = rect.h / state.gridRows;
    const pulse = Math.sin(state.elapsedSeconds * 3) * 0.5 + 0.5;

    ctx.save();
    for (let r = 0; r < state.gridRows; r += 1) {
      for (let c = 0; c < state.gridCols; c += 1) {
        const x = rect.x + c * cw;
        const y = rect.y + r * ch;
        const isTarget = state.cursor.col === c && state.cursor.row === r;

        ctx.strokeStyle = isTarget ? "#b565ff" : "rgba(181, 101, 255, 0.22)";
        ctx.lineWidth = isTarget ? 2.5 : 1;
        ctx.fillStyle = isTarget ? "rgba(181, 101, 255, 0.14)" : "rgba(10, 20, 42, 0.6)";
        ctx.fillRect(x + 5, y + 5, cw - 10, ch - 10);
        ctx.strokeRect(x + 5, y + 5, cw - 10, ch - 10);
      }
    }
    ctx.restore();

    // Draw plasma energy lines between opposite-polarity wall nodes
    drawPlasmaConnections(ctx, rect, state, pulse);
    drawConnectionBursts(ctx, rect, state);

    for (let i = 0; i < state.wallNodes.length; i += 1) {
      const node = state.wallNodes[i];
      const center = getCellCenter(rect, state.gridCols, state.gridRows, node.col, node.row);
      drawPolarityNode(ctx, center.x, center.y, 28, node.polarity, pulse, state.elapsedSeconds);
    }
  }

  function drawConnectionBursts(ctx, wallRect, state) {
    if (!state.connectionBursts.length) return;
    ctx.save();
    for (let i = 0; i < state.connectionBursts.length; i += 1) {
      const b = state.connectionBursts[i];
      const t = b.age / b.duration;
      const a = getCellCenter(wallRect, state.gridCols, state.gridRows, b.colA, b.rowA);
      const c = getCellCenter(wallRect, state.gridCols, state.gridRows, b.colB, b.rowB);
      const mx = (a.x + c.x) * 0.5;
      const my = (a.y + c.y) * 0.5;

      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(mx, my, 10 + t * 44, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlasmaConnections(ctx, wallRect, state, pulse) {
    const nodes = state.wallNodes;
    if (nodes.length < 2) return;

    ctx.save();
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        if (nodes[i].polarity === nodes[j].polarity) continue;
        const sameRow = nodes[i].row === nodes[j].row;
        const sameCol = nodes[i].col === nodes[j].col;
        if (!sameRow && !sameCol) continue;

        const a = getCellCenter(wallRect, state.gridCols, state.gridRows, nodes[i].col, nodes[i].row);
        const b = getCellCenter(wallRect, state.gridCols, state.gridRows, nodes[j].col, nodes[j].row);

        ctx.strokeStyle = "rgba(0, 240, 255, " + (0.55 + pulse * 0.4) + ")";
        ctx.shadowColor = "#00f0ff";
        ctx.shadowBlur = 14;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 4.5 + pulse * 2, 0, Math.PI * 2);
        ctx.fill();

        // Flowing energy pulse traveling along the completed bridge
        const flowT = (state.elapsedSeconds * 0.9 + (i + j) * 0.25) % 1;
        const fx = a.x + (b.x - a.x) * flowT;
        const fy = a.y + (b.y - a.y) * flowT;
        ctx.fillStyle = "#00f0ff";
        ctx.beginPath();
        ctx.arc(fx, fy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawPantographMachine(ctx, state) {
    const mini = getMiniPanelRect();
    const wall = getWallPanelRect();
    const activeCol = state.selectedMiniNode ? state.selectedMiniNode.col : state.cursor.col;
    const activeRow = state.selectedMiniNode ? state.selectedMiniNode.row : state.cursor.row;
    const src = getCellCenter(mini, state.gridCols, state.gridRows, activeCol, activeRow);
    const dst = getCellCenter(wall, state.gridCols, state.gridRows, activeCol, activeRow);

    const anchorX = 485;
    const anchorY = 120;
    const elbowX = (src.x + dst.x) * 0.5;
    const elbowY = Math.min(src.y, dst.y) - 55;
    const isLocked = Boolean(state.selectedMiniNode);

    ctx.save();
    // Glowing projection beam when miniature block is locked
    if (isLocked) {
      ctx.strokeStyle = "rgba(181, 101, 255, 0.75)";
      ctx.shadowColor = "#b565ff";
      ctx.shadowBlur = 16;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(src.x, src.y);
      ctx.lineTo(dst.x, dst.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Articulated pantograph arms
    ctx.strokeStyle = isLocked ? "#00f0ff" : "rgba(0, 240, 255, 0.65)";
    ctx.shadowColor = "#00f0ff";
    ctx.shadowBlur = isLocked ? 14 : 8;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(anchorX, anchorY);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(src.x, src.y);
    ctx.moveTo(elbowX, elbowY);
    ctx.lineTo(dst.x, dst.y);
    ctx.stroke();

    // Scale ratio badge
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(8, 17, 34, 0.85)";
    ctx.strokeStyle = "rgba(0, 240, 255, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(anchorX - 52, anchorY - 34, 104, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#00f0ff";
    ctx.font = "700 10px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SCALE 1 : 2.0", anchorX, anchorY - 23);

    const joints = [
      [anchorX, anchorY],
      [elbowX, elbowY],
      [src.x, src.y],
      [dst.x, dst.y],
    ];
    for (let i = 0; i < joints.length; i += 1) {
      ctx.fillStyle = "#081122";
      ctx.strokeStyle = i === 3 ? "#b565ff" : "#00f0ff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(joints[i][0], joints[i][1], 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawVoltageSurges(ctx, wallRect, state) {
    if (!state.surges.length) return;
    ctx.save();
    for (let i = 0; i < state.surges.length; i += 1) {
      const s = state.surges[i];
      ctx.strokeStyle = "rgba(255, 77, 109, 0.85)";
      ctx.shadowColor = "#ff4d6d";
      ctx.shadowBlur = 14;
      ctx.lineWidth = 4;

      if (s.axis === "row") {
        const cw = wallRect.w / state.gridCols;
        const ch = wallRect.h / state.gridRows;
        const y = wallRect.y + ch * (s.index + 0.5);
        const x = wallRect.x + s.pos * wallRect.w;
        // Pre-surge warning track
        ctx.save();
        ctx.strokeStyle = "rgba(255, 140, 40, 0.25)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(wallRect.x, y);
        ctx.lineTo(wallRect.x + wallRect.w, y);
        ctx.stroke();
        ctx.restore();

        ctx.beginPath();
        ctx.moveTo(Math.max(wallRect.x, x - cw * 0.45), y);
        ctx.lineTo(Math.min(wallRect.x + wallRect.w, x + cw * 0.45), y);
        ctx.stroke();
      } else {
        const ch = wallRect.h / state.gridRows;
        const cw = wallRect.w / state.gridCols;
        const x = wallRect.x + cw * (s.index + 0.5);
        const y = wallRect.y + s.pos * wallRect.h;
        // Pre-surge warning track
        ctx.save();
        ctx.strokeStyle = "rgba(255, 140, 40, 0.25)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(x, wallRect.y);
        ctx.lineTo(x, wallRect.y + wallRect.h);
        ctx.stroke();
        ctx.restore();

        ctx.beginPath();
        ctx.moveTo(x, Math.max(wallRect.y, y - ch * 0.45));
        ctx.lineTo(x, Math.min(wallRect.y + wallRect.h, y + ch * 0.45));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawObjectiveTracker(ctx, state) {
    const requiredPairs = state.activeSector.requiredPairs || 3;
    const currentPairs = Math.min(requiredPairs, countOppositePolarityPairs(state));
    const placed = state.wallNodes.length;
    const total = state.miniNodes.length;

    ctx.save();
    ctx.fillStyle = "rgba(8, 17, 34, 0.86)";
    ctx.strokeStyle = "rgba(0, 240, 255, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(68, 520, 332, 128, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#00f0ff";
    ctx.font = "700 11px ui-monospace, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("OBJECTIVE TRACKER", 84, 534);

    ctx.fillStyle = "#edf4ff";
    ctx.font = "600 12px ui-monospace, monospace";
    ctx.fillText("• Blueprint Nodes : " + placed + " / " + total, 84, 558);
    ctx.fillText("• Polarity Pairs  : " + currentPairs + " / " + requiredPairs, 84, 578);
    if (state.energyRemaining !== null) {
      ctx.fillStyle = state.energyRemaining <= 2 ? "#ff4d6d" : "#ffd166";
      ctx.fillText("• Energy Budget   : " + state.energyRemaining, 84, 596);
    }

    ctx.fillStyle = "#98b2d6";
    ctx.font = "500 11px 'Segoe UI', sans-serif";
    const hint = state.activeSector.hint || "";
    ctx.fillText(hint.slice(0, 48), 84, 606);
    if (hint.length > 48) {
      ctx.fillText(hint.slice(48), 84, 622);
    }
    ctx.restore();
  }

  function drawActionFeedback(ctx, state) {
    if (!state.feedback) return;
    const fb = state.feedback;
    const alpha = Math.min(1, fb.timer * 1.4);
    const color =
      fb.type === "success"
        ? "#00f0ff"
        : fb.type === "error"
          ? "#ff4d6d"
          : "#b565ff";

    const wall = getWallPanelRect();
    const cell = getCellCenter(wall, state.gridCols, state.gridRows, fb.col, fb.row);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cell.x - cell.cw * 0.42, cell.y - cell.ch * 0.42, cell.cw * 0.84, cell.ch * 0.84, 8);
    ctx.stroke();

    ctx.fillStyle = "rgba(5, 10, 20, 0.9)";
    ctx.beginPath();
    ctx.roundRect(CONFIG.logicalWidth * 0.5 - 150, 24, 300, 32, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = "700 12px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fb.text, CONFIG.logicalWidth * 0.5, 40);
    ctx.restore();
  }

  function drawBackground(ctx) {
    const cx = CONFIG.logicalWidth * 0.5;
    const cy = CONFIG.logicalHeight * 0.5;
    const gradient = ctx.createRadialGradient(cx, cy, 40, cx, cy, 780);
    gradient.addColorStop(0, CONFIG.colors.backgroundInner);
    gradient.addColorStop(1, CONFIG.colors.backgroundOuter);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CONFIG.logicalWidth, CONFIG.logicalHeight);
  }

  function drawDraftingGrid(ctx) {
    const step = CONFIG.gridSpacing;
    const majorStep = step * CONFIG.majorGridEvery;

    ctx.save();
    ctx.lineWidth = 1;

    ctx.strokeStyle = CONFIG.colors.gridMinor;
    ctx.beginPath();
    for (let x = step; x < CONFIG.logicalWidth; x += step) {
      if (x % majorStep === 0) continue;
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, CONFIG.logicalHeight);
    }
    for (let y = step; y < CONFIG.logicalHeight; y += step) {
      if (y % majorStep === 0) continue;
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(CONFIG.logicalWidth, y + 0.5);
    }
    ctx.stroke();

    ctx.strokeStyle = CONFIG.colors.gridMajor;
    ctx.beginPath();
    for (let x = majorStep; x < CONFIG.logicalWidth; x += majorStep) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, CONFIG.logicalHeight);
    }
    for (let y = majorStep; y < CONFIG.logicalHeight; y += majorStep) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(CONFIG.logicalWidth, y + 0.5);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawCornerMarks(ctx) {
    const margin = 28;
    const len = 18;
    const w = CONFIG.logicalWidth;
    const h = CONFIG.logicalHeight;

    ctx.save();
    ctx.strokeStyle = CONFIG.colors.registration;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(margin, margin + len);
    ctx.lineTo(margin, margin);
    ctx.lineTo(margin + len, margin);
    ctx.moveTo(w - margin - len, margin);
    ctx.lineTo(w - margin, margin);
    ctx.lineTo(w - margin, margin + len);
    ctx.moveTo(margin, h - margin - len);
    ctx.lineTo(margin, h - margin);
    ctx.lineTo(margin + len, h - margin);
    ctx.moveTo(w - margin - len, h - margin);
    ctx.lineTo(w - margin, h - margin);
    ctx.lineTo(w - margin, h - margin - len);
    ctx.stroke();
    ctx.restore();
  }

  function drawFoundationEmblem(ctx, state) {
    const cx = CONFIG.logicalWidth * 0.5;
    const cy = CONFIG.logicalHeight * 0.5 - 22;
    const pulse = state.phase === GAME_PHASE.RUNNING
      ? Math.sin(state.elapsedSeconds * 2.2) * 0.5 + 0.5
      : 0.25;

    ctx.save();
    ctx.translate(cx, cy);

    ctx.strokeStyle = CONFIG.colors.panelBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 128, 0, Math.PI * 2);
    ctx.stroke();

    const startAngle = -Math.PI * 0.5 + state.elapsedSeconds * 0.7;
    ctx.strokeStyle = state.phase === GAME_PHASE.RUNNING
      ? CONFIG.colors.cyan
      : CONFIG.colors.amber;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 128, startAngle, startAngle + Math.PI * 0.35);
    ctx.stroke();

    const arm = 72 + pulse * 6;
    ctx.strokeStyle = "rgba(181, 101, 255, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -arm);
    ctx.lineTo(arm, 0);
    ctx.lineTo(0, arm);
    ctx.lineTo(-arm, 0);
    ctx.closePath();
    ctx.stroke();

    const joints = [
      [0, -arm],
      [arm, 0],
      [0, arm],
      [-arm, 0],
    ];
    for (let i = 0; i < joints.length; i += 1) {
      const [jx, jy] = joints[i];
      ctx.fillStyle = CONFIG.colors.backgroundOuter;
      ctx.strokeStyle = CONFIG.colors.amber;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(jx, jy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = CONFIG.colors.cyanSoft;
    ctx.strokeStyle = CONFIG.colors.cyan;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawCenterCopy(ctx, state) {
    const cx = CONFIG.logicalWidth * 0.5;
    const baseY = CONFIG.logicalHeight * 0.5 + 150;

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = CONFIG.colors.textPrimary;
    ctx.font = "700 32px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(CONFIG.title, cx, baseY);

    ctx.fillStyle = CONFIG.colors.cyan;
    ctx.font = "600 13px ui-monospace, 'SFMono-Regular', Menlo, monospace";
    ctx.fillText(
      state.activeSector.code + " — " + state.activeSector.name.toUpperCase(),
      cx,
      baseY + 30
    );

    const statusLine =
      state.phase === GAME_PHASE.RUNNING
        ? "LOOP ACTIVE  •  ELAPSED " + state.elapsedSeconds.toFixed(1) + "s"
        : state.phase === GAME_PHASE.PAUSED
          ? "LOOP PAUSED  •  PRESS SPACE OR START TO RESUME"
          : "SYSTEM READY  •  PRESS SPACE OR START TO BEGIN";

    ctx.fillStyle = CONFIG.colors.textSecondary;
    ctx.font = "500 13px ui-monospace, 'SFMono-Regular', Menlo, monospace";
    ctx.fillText(statusLine, cx, baseY + 58);

    ctx.restore();
  }

  function drawDiagnosticsBadge(ctx, state) {
    const x = 44;
    const y = 44;
    const width = 264;
    const height = 82;

    ctx.save();
    ctx.fillStyle = CONFIG.colors.panelBg;
    ctx.strokeStyle = CONFIG.colors.panelBorder;
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = "600 11px ui-monospace, 'SFMono-Regular', Menlo, monospace";
    ctx.fillStyle = CONFIG.colors.amber;
    ctx.fillText("CANVAS DIAGNOSTICS", x + 14, y + 12);

    ctx.font = "500 12px ui-monospace, 'SFMono-Regular', Menlo, monospace";
    ctx.fillStyle = CONFIG.colors.textSecondary;
    ctx.fillText(
      "Logical : " + CONFIG.logicalWidth + " x " + CONFIG.logicalHeight,
      x + 14,
      y + 34
    );
    ctx.fillText(
      "DPR     : " + state.dpr.toFixed(2) + "x   Assets: " + (state.assetsLoaded ? "Ready" : "Loading"),
      x + 14,
      y + 54
    );

    ctx.restore();
  }

  function drawPointerReticle(ctx, input) {
    if (!input.pointerInside) {
      return;
    }

    const x = input.pointerX;
    const y = input.pointerY;
    const radius = input.pointerDown ? 11 : 15;

    ctx.save();
    ctx.strokeStyle = input.pointerDown ? CONFIG.colors.amber : CONFIG.colors.cyan;
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x - radius - 6, y);
    ctx.lineTo(x - 5, y);
    ctx.moveTo(x + 5, y);
    ctx.lineTo(x + radius + 6, y);
    ctx.moveTo(x, y - radius - 6);
    ctx.lineTo(x, y - 5);
    ctx.moveTo(x, y + 5);
    ctx.lineTo(x, y + radius + 6);
    ctx.stroke();

    ctx.restore();
  }

  function drawSparksAndFlash(ctx, state) {
    if (state.sparks.length) {
      ctx.save();
      for (let i = 0; i < state.sparks.length; i += 1) {
        const sp = state.sparks[i];
        ctx.globalAlpha = Math.max(0, 1 - sp.age / sp.duration);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (state.screenFlash) {
      const f = state.screenFlash;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - f.age / f.duration);
      ctx.fillStyle = f.color;
      ctx.fillRect(0, 0, CONFIG.logicalWidth, CONFIG.logicalHeight);
      ctx.restore();
    }
    if (state.levelIntroTimer > 0) {
      const alpha = Math.min(1, state.levelIntroTimer);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(5, 10, 20, 0.88)";
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(CONFIG.logicalWidth * 0.5 - 210, 68, 420, 56, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#00f0ff";
      ctx.font = "700 11px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(state.activeSector.code + " // " + state.activeSector.difficulty.toUpperCase(), CONFIG.logicalWidth * 0.5, 78);
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 17px 'Segoe UI', sans-serif";
      ctx.fillText(state.activeSector.name.toUpperCase(), CONFIG.logicalWidth * 0.5, 96);
      ctx.restore();
    }
    if (state.achievementToast) {
      const t = state.achievementToast;
      ctx.save();
      ctx.globalAlpha = Math.min(1, t.timer);
      ctx.fillStyle = "rgba(8, 17, 34, 0.94)";
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(CONFIG.logicalWidth - 320, 24, 290, 48, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffd166";
      ctx.font = "700 11px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("ACHIEVEMENT UNLOCKED", CONFIG.logicalWidth - 304, 33);
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 13px 'Segoe UI', sans-serif";
      ctx.fillText(t.title, CONFIG.logicalWidth - 304, 49);
      ctx.restore();
    }
  }

  function renderFrame(ctx, state) {
    drawSubstationBackground(ctx, state);

    if (state.showGrid) {
      drawDraftingGrid(ctx);
    }

    drawCornerMarks(ctx);
    drawMiniatureBlueprintPanel(ctx, state);
    drawLargeBlueprintWall(ctx, state);
    drawVoltageSurges(ctx, getWallPanelRect(), state);
    drawPantographMachine(ctx, state);
    drawObjectiveTracker(ctx, state);
    drawActionFeedback(ctx, state);
    drawSparksAndFlash(ctx, state);
    drawPointerReticle(ctx, state.input);
  }

  /* =========================================================================
   * 9. Game Loop & Initialization
   * ========================================================================= */
  function createGameLoop(ctx, elements, state, particleSystem) {
    let rafId = 0;
    let lastTimestamp = null;

    function tick(timestamp) {
      if (lastTimestamp === null) {
        lastTimestamp = timestamp;
      }

      const rawDt = Math.max(0, (timestamp - lastTimestamp) / 1000);
      lastTimestamp = timestamp;

      const clampedDt = Math.min(rawDt, CONFIG.maxDeltaSeconds);
      updateFpsMetrics(state, rawDt);
      updateSimulation(state, clampedDt);

      const requiredPairs = state.activeSector.requiredPairs || 3;
      if (
        !state.levelCompleted &&
        !state.gameOver &&
        !state.menuOpen &&
        state.phase === GAME_PHASE.RUNNING
      ) {
        if (state.missionTimer <= 0) {
          triggerGameOver(elements, state, "MISSION TIMER EXPIRED");
        } else if (state.stability <= 0) {
          triggerGameOver(elements, state, "ENERGY STABILITY DEPLETED");
        } else if (
          state.wallNodes.length >= state.miniNodes.length &&
          countOppositePolarityPairs(state) >= requiredPairs
        ) {
          completeCurrentLevel(elements, state);
        }
      }

      particleSystem.updateAndDraw(clampedDt);
      renderFrame(ctx, state);
      updateHUD(elements, state);

      rafId = window.requestAnimationFrame(tick);
    }

    return {
      start() {
        if (!rafId) {
          lastTimestamp = null;
          rafId = window.requestAnimationFrame(tick);
        }
      },
      stop() {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
    };
  }

  function handleAction(state, action) {
    if (action === "toggleRun") {
      toggleRunPause(state);
    } else if (action === "reset") {
      resetSession(state);
    } else if (action === "toggleMute") {
      toggleMute(state);
    } else if (action === "toggleGrid") {
      toggleGrid(state);
    }
  }

  function init() {
    const elements = queryElements();
    if (!elements.canvas) {
      throw new Error("Required #game-canvas element not found.");
    }

    const ctx = createCanvasContext(elements.canvas);
    const state = createInitialState();
    const manifest = createAssetManifest();
    const particleSystem = createParticleSystem(elements.menuParticles, state);

    const dispatch = (action) => {
      handleAction(state, action);
      updateHUD(elements, state);
    };

    resizeCanvas(elements, ctx, state);
    window.addEventListener("resize", () => {
      resizeCanvas(elements, ctx, state);
      particleSystem.resize();
    });

    bindInputListeners(elements.canvas, state, elements, dispatch);
    bindUIControls(elements, state, dispatch);

    // Unlock Web Audio only after first user interaction
    window.addEventListener("pointerdown", () => unlockAudio(state), { once: true });
    window.addEventListener("keydown", () => unlockAudio(state), { once: true });

    const loop = createGameLoop(ctx, elements, state, particleSystem);
    loop.start();

    preloadAssets(manifest)
      .then(() => {
        state.assetsLoaded = true;
      })
      .catch((error) => {
        console.error("Failed to preload assets:", error);
      });

    window.addEventListener("beforeunload", () => loop.stop(), { once: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();

"use strict";

/**
 * G1436: Conduit Pantograph
 * Application foundation using vanilla HTML5 Canvas, CSS, and JavaScript.
 *
 * Organized into modular, reusable functions ready for puzzle mechanics,
 * level data, sprite rendering, and audio assets.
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
    assetPaths: Object.freeze({
      images: "./assets/images/",
      audio: "./assets/audio/",
      sprites: "./assets/sprites/",
      fonts: "./assets/fonts/",
    }),
    colors: Object.freeze({
      backgroundInner: "#102033",
      backgroundOuter: "#09121d",
      gridMinor: "rgba(92, 134, 178, 0.11)",
      gridMajor: "rgba(92, 134, 178, 0.24)",
      registration: "rgba(56, 198, 217, 0.45)",
      amber: "#f0a83e",
      amberSoft: "rgba(240, 168, 62, 0.18)",
      cyan: "#38c6d9",
      cyanSoft: "rgba(56, 198, 217, 0.14)",
      textPrimary: "#e8eef5",
      textSecondary: "#8ea3bc",
      textMuted: "#5f7691",
      panelBg: "rgba(13, 24, 38, 0.78)",
      panelBorder: "rgba(57, 85, 117, 0.65)",
    }),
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
      elapsedSeconds: 0,
      showGrid: true,
      muted: false,
      dpr: 1,
      canvasScale: 1,
      fps: 0,
      fpsAccumulator: 0,
      fpsFrames: 0,
      assetsLoaded: false,
      lastHudSignature: "",
      input: createInputState(),
    };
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
    // Placeholder loader so future assets in ./assets/* slot in cleanly.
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
      hudPhase: document.getElementById("hud-phase"),
      hudFps: document.getElementById("hud-fps"),
      hudPointer: document.getElementById("hud-pointer"),
      btnToggleRun: document.getElementById("btn-toggle-run"),
      btnReset: document.getElementById("btn-reset"),
      btnMute: document.getElementById("btn-mute"),
      btnGrid: document.getElementById("btn-grid"),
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
   * 4. State Transitions & Audio Hook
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

  /* =========================================================================
   * 5. Input & UI Binding
   * ========================================================================= */
  function bindInputListeners(canvas, state, onAction) {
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
    });

    canvas.addEventListener("pointerdown", (event) => {
      canvas.focus();
      state.input.pointerDown = true;
      state.input.pointerInside = true;
      updatePointer(event);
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

      if (key === " " || key === "spacebar") {
        if (document.activeElement && document.activeElement.tagName === "BUTTON") {
          return;
        }
        event.preventDefault();
        onAction("toggleRun");
      } else if (key === "r") {
        onAction("reset");
      } else if (key === "m") {
        onAction("toggleMute");
      } else if (key === "g") {
        onAction("toggleGrid");
      }
    });

    window.addEventListener("keyup", (event) => {
      state.input.pressedKeys.delete(event.key.toLowerCase());
    });
  }

  function bindUIControls(elements, onAction) {
    elements.btnToggleRun.addEventListener("click", () => onAction("toggleRun"));
    elements.btnReset.addEventListener("click", () => onAction("reset"));
    elements.btnMute.addEventListener("click", () => onAction("toggleMute"));
    elements.btnGrid.addEventListener("click", () => onAction("toggleGrid"));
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

    const signature = [
      phaseLabel,
      fpsText,
      pointerText,
      state.muted ? "1" : "0",
      state.showGrid ? "1" : "0",
    ].join("|");

    if (signature === state.lastHudSignature) {
      return;
    }
    state.lastHudSignature = signature;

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
   * 6. Simulation Update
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
    if (state.phase === GAME_PHASE.RUNNING) {
      state.elapsedSeconds += dt;
    }
  }

  /* =========================================================================
   * 7. Reusable Canvas Rendering Helpers
   * ========================================================================= */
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

    // Minor lines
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

    // Major lines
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

    // Top-left
    ctx.moveTo(margin, margin + len);
    ctx.lineTo(margin, margin);
    ctx.lineTo(margin + len, margin);

    // Top-right
    ctx.moveTo(w - margin - len, margin);
    ctx.lineTo(w - margin, margin);
    ctx.lineTo(w - margin, margin + len);

    // Bottom-left
    ctx.moveTo(margin, h - margin - len);
    ctx.lineTo(margin, h - margin);
    ctx.lineTo(margin + len, h - margin);

    // Bottom-right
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

    // Outer calibration ring
    ctx.strokeStyle = CONFIG.colors.panelBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 128, 0, Math.PI * 2);
    ctx.stroke();

    // Animated conduit arc (placeholder heartbeat confirming active loop)
    const startAngle = -Math.PI * 0.5 + state.elapsedSeconds * 0.7;
    ctx.strokeStyle = state.phase === GAME_PHASE.RUNNING
      ? CONFIG.colors.cyan
      : CONFIG.colors.amber;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 128, startAngle, startAngle + Math.PI * 0.35);
    ctx.stroke();

    // Subtle pantograph-inspired geometric diamond placeholder
    const arm = 72 + pulse * 6;
    ctx.strokeStyle = "rgba(240, 168, 62, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -arm);
    ctx.lineTo(arm, 0);
    ctx.lineTo(0, arm);
    ctx.lineTo(-arm, 0);
    ctx.closePath();
    ctx.stroke();

    // Joint nodes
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

    // Center hub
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
    ctx.fillText(CONFIG.subtitle, cx, baseY + 30);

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

  function renderFrame(ctx, state) {
    drawBackground(ctx);

    if (state.showGrid) {
      drawDraftingGrid(ctx);
    }

    drawCornerMarks(ctx);
    drawFoundationEmblem(ctx, state);
    drawCenterCopy(ctx, state);
    drawDiagnosticsBadge(ctx, state);
    drawPointerReticle(ctx, state.input);
  }

  /* =========================================================================
   * 8. Game Loop & Initialization
   * ========================================================================= */
  function createGameLoop(ctx, elements, state) {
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

    const dispatch = (action) => {
      handleAction(state, action);
      updateHUD(elements, state);
    };

    resizeCanvas(elements, ctx, state);
    window.addEventListener("resize", () => resizeCanvas(elements, ctx, state));

    bindInputListeners(elements.canvas, state, dispatch);
    bindUIControls(elements, dispatch);

    const loop = createGameLoop(ctx, elements, state);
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

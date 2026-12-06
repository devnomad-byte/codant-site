/**
 * Codant — Native Pixel-Art 2.5D Workflow Simulation
 *
 * Architectural & Rendering Overhaul:
 *   1. Unified Native Pixel Framebuffer (PW = 512, nearest-neighbor integer upscale):
 *      Every rivet, chain link, pixel gear, 2.5D machine front-wall, spark & ant shares
 *      one cohesive pixel grid — ZERO thin high-DPI wireframe boxes or vector circles.
 *   2. Physically Aimed 2-Pass Dynamic Lighting (offscreen multiply lightmap + volumetric shafts):
 *      - Pitch-black room (#020306). Each high-bay reflector lamp projects an angled
 *        volumetric dust beam AND a matching perspective floor light-pool along its exact
 *        physical tilt + sway angle: hitX = lampX - tan(angle) * (floorY - lampY).
 *      - Unlit zones stay genuinely dark; broken lamps plunge their sector into shadow on
 *        brownout while emissive furnace cores, bouncing sparks & ant visors pierce the dark.
 *   3. Cohesive 3/4 Oblique Industrial Interior:
 *      - Subterranean Foundry Back Wall (concrete buttresses, rotating pixel exhaust fans,
 *        steam pipes, recessed 3D West/East Armored Tunnel Archways).
 *      - Layered shattered central breach crater + 2.5D heavy machines with 14px front
 *        elevation walls extruding upward out of hazard-striped subterranean silo pits.
 *      - Five Codant castes and a hunt formation with boids separation.
 */
(function (global) {
  'use strict';

  const text = global.CodantText;

  const PAL = {
    '.': null,
    K: '#05070C', // Cast-iron outline
    I: '#141C2B', // Deep gunmetal shadow
    G: '#2C3B52', // Machined steel mid
    S: '#5E7494', // Brushed steel highlight
    L: '#9BB0CC', // Specular metal rim
    W: '#EBF0F7', // Stencil white
    D: '#6E1B20', // Dark crimson shadow
    R: '#C83A3A', // Vermilion armor
    O: '#E58B1A', // Industrial amber
    Y: '#F2B705', // Safety machinery yellow
    T: '#4E9F8D', // Oxidized copper-teal
  };

  // =========================================================================
  // Native Pixel Sprites (Drawn 1:1 on the 512xH Pixel Framebuffer!)
  // =========================================================================

  // Products & Ingots (1:1 native pixel sprites)
  const PROD_T1 = [
    '.KKKKKK.',
    'KIGGGGIK',
    'KGGLLGGK',
    'KIIIIIIK',
    '.KKKKKK.',
  ];
  const PROD_T2 = [
    'KKKKKKKKK',
    'KGGGGGGGK',
    'KGWKWKWKG',
    'KWWKWKWWK',
    'KGSSSSSGK',
    'KIIIIIIIK',
    'KKKKKKKKK',
  ];
  const PROD_T3 = [
    'KKKKKKKKKKK',
    'KYYTTTTTYYK',
    'KYGWWWWWGYK',
    'KGGWKWKWGGK',
    'KYGSSSSSGYK',
    'KYYGGGGGYYK',
    'KKKKKKKKKKK',
  ];
  const RAW_INGOT = [
    '.KKKKKKK.',
    'KIIIIIIIK',
    'KIGRRGGIK',
    'KIRYOYRIK',
    'KIIIIIIIK',
    '.KKKKKKK.',
  ];
  const SPEC_CAPSULE = [
    '.KKKKK.',
    'KYYYYYK',
    'KYWWWYK',
    'KOOOOOK',
    '.KKKKK.',
  ];
  const GEAR_11_A = [
    '....KKK....',
    '..KKSSSKK..',
    '.KSSGGGSSK.',
    '.KSGKKKGSK.',
    'KSSGK.KGSSK',
    'KSGGK.KGGSK',
    'KSSGK.KGSSK',
    '.KSGKKKGSK.',
    '.KSSGGGSSK.',
    '..KKSSSKK..',
    '....KKK....',
  ];
  const GEAR_11_B = [
    '..KK...KK..',
    '.KSSKKKSSK.',
    'KSSGGGGGSK.',
    '.KGKKKKKGK.',
    '.KGK...KGK.',
    'KGGK...KGGK',
    '.KGK...KGK.',
    '.KGKKKKKGK.',
    '.KSGGGGSSK.',
    '.KSSKKKSSK.',
    '..KK...KK..',
  ];

  const CASTE_META = {
    queen:   { label: text('蚁后 · 注册、取消与回收'), color: '#FFD34D' },
    scout:   { label: text('侦察蚁 · 只读调查代码'),   color: '#37CBFF' },
    worker:  { label: text('工蚁 · 执行获准改动'),     color: '#FF8B36' },
    soldier: { label: text('兵蚁 · 独立审查差异'),     color: '#FF536B' },
    nurse:   { label: text('保育蚁 · 提取会话记忆'),   color: '#A4F452' },
    army:    { label: text('围猎队形 · 多角色协作'),   color: '#B684FF' },
  };
  const QUEEN_SCALE = 1.35;
  const ANT_FOOT_OFFSET = 8;
  const HUNT_TARGET_CLEARANCE = 25;
  const HUNT_FORMATION_DEPTH = 15;
  const HUNT_BRACE_TICKS = 22;
  const HUNT_STRIKE_TICKS = 26;
  const HUNT_IMPACT_TICK = 11;
  const HUNT_HITS = 4;
  const HUNT_CRACK_TICKS = 7;
  const HUNT_BLAST_TICKS = 30;
  const HUNT_DEBRIS_TICKS = 26;
  const HUNT_REPLACE_TICKS = 108;
  const HUNT_ASSEMBLE_TICKS = 22;
  const HUNT_SLOTS = Array.from({ length: 8 }, (_, i) => {
    const angle = (i + 0.5) * Math.PI / 4;
    return { x: Math.cos(angle), y: Math.sin(angle) };
  });
  const HUNT_SHARDS = [
    { x: -7, y: -2, dx: -31, dy: -5, lift: 16, w: 8, h: 5 },
    { x: 2, y: -3, dx: 23, dy: -10, lift: 22, w: 7, h: 4 },
    { x: 7, y: 0, dx: 30, dy: 4, lift: 12, w: 6, h: 5 },
    { x: -4, y: 2, dx: -16, dy: 10, lift: 10, w: 8, h: 5 },
    { x: 2, y: 2, dx: 9, dy: 13, lift: 14, w: 6, h: 4 },
    { x: -1, y: -4, dx: -9, dy: -13, lift: 23, w: 5, h: 4 },
  ];

  // Keep the contours legible in shadows without flattening the existing light pools.
  const antLight = document.createElement('canvas');
  antLight.width = antLight.height = 40;
  const antLightCtx = antLight.getContext('2d');
  const antGlow = antLightCtx.createRadialGradient(20, 20, 5, 20, 20, 20);
  antGlow.addColorStop(0, '#ABAAB5');
  antGlow.addColorStop(0.6, 'rgba(145, 146, 158, 0.84)');
  antGlow.addColorStop(1, 'rgba(145, 146, 158, 0)');
  antLightCtx.fillStyle = antGlow;
  antLightCtx.fillRect(0, 0, 40, 40);

  function bake(rows, flipX) {
    const h = rows.length, w = rows[0].length;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const col = PAL[rows[y][x]];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(flipX ? w - 1 - x : x, y, 1, 1);
      }
    }
    return c;
  }

  const SPR = {
    ingot: bake(RAW_INGOT, false),
    capsule: bake(SPEC_CAPSULE, false),
    gearA: bake(GEAR_11_A, false),
    gearB: bake(GEAR_11_B, false),
    prodT1: bake(PROD_T1, false),
    prodT2: bake(PROD_T2, false),
    prodT3: bake(PROD_T3, false),
  };

  // =========================================================================
  // Native-Resolution Pheromone Grid
  // =========================================================================
  class PixelTrailGrid {
    constructor(cols, rows, cell) {
      this.cols = cols; this.rows = rows; this.cell = cell;
      const n = cols * rows;
      this.work = new Float32Array(n);
      this.alert = new Float32Array(n);
      this._w = new Float32Array(n);
      this._a = new Float32Array(n);
    }
    resize(cols, rows, cell) {
      if (cols === this.cols && rows === this.rows && cell === this.cell) return;
      this.cols = cols; this.rows = rows; this.cell = cell;
      const n = cols * rows;
      this.work = new Float32Array(n); this.alert = new Float32Array(n);
      this._w = new Float32Array(n); this._a = new Float32Array(n);
    }
    clear() { this.work.fill(0); this.alert.fill(0); }
    deposit(wx, wy, ch, amt, r = 1) {
      const cx = Math.floor(wx / this.cell), cy = Math.floor(wy / this.cell);
      const arr = this[ch];
      if (!arr) return;
      for (let dy = -r; dy <= r; dy++) {
        const y = cy + dy; if (y < 0 || y >= this.rows) continue;
        for (let dx = -r; dx <= r; dx++) {
          const x = cx + dx; if (x < 0 || x >= this.cols) continue;
          const d = Math.hypot(dx, dy);
          if (d > r + 0.35) continue;
          const idx = y * this.cols + x;
          arr[idx] = Math.min(1, arr[idx] + amt * (1 - d / (r + 1)));
        }
      }
    }
    step(decay = 0.986) {
      const cols = this.cols, rows = this.rows, diff = 0.06;
      const run = (src, dst, d) => {
        for (let y = 0; y < rows; y++) {
          const r = y * cols;
          const u = y > 0 ? (y - 1) * cols : r;
          const dn = y < rows - 1 ? (y + 1) * cols : r;
          for (let x = 0; x < cols; x++) {
            const i = r + x;
            const c = src[i];
            const l = x > 0 ? src[i - 1] : c;
            const rt = x < cols - 1 ? src[i + 1] : c;
            const v = (c * (1 - diff) + (l + rt + src[u + x] + src[dn + x]) * 0.25 * diff) * d;
            dst[i] = v < 0.015 ? 0 : v;
          }
        }
      };
      run(this.work, this._w, decay);
      run(this.alert, this._a, decay * 0.99);
      let t = this.work; this.work = this._w; this._w = t;
      t = this.alert; this.alert = this._a; this._a = t;
    }
    render(ctx, xray) {
      const cs = this.cell, cols = this.cols, rows = this.rows;
      for (let y = 0; y < rows; y++) {
        const ro = y * cols, py = y * cs + 1;
        if (py < 66) continue;
        for (let x = 0; x < cols; x++) {
          const i = ro + x;
          const w = this.work[i], a = this.alert[i];
          if (w < 0.06 && a < 0.06) continue;
          const px = x * cs + 1;
          const isAlert = a > w && a > 0.06;
          const val = isAlert ? a : w;
          const rgb = isAlert ? '217, 68, 68' : '242, 183, 5';
          const alpha = Math.min(xray ? 0.78 : 0.42, val * (xray ? 0.85 : 0.48));
          ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(2)})`;
          ctx.fillRect(px, py, 1, 1);
        }
      }
    }
  }

  // =========================================================================
  // Native Pixel 2.5D Factory Stage & Dynamic Lightmap Engine
  // =========================================================================
  class SplashSwarmStage {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');

      // Screen CSS size
      this.viewW = 1440;
      this.viewH = 844;

      // Native pixel-art framebuffer (512 wide -> ~2.8x crisp integer-feel pixel scale)
      this.pw = 512;
      this.ph = 300;
      this.antPixelSize = 1;
      this.antScaleX = 1;
      this.antScaleY = 1;
      this.buf = document.createElement('canvas');
      this.bufCtx = this.buf.getContext('2d');
      this.lightBuf = document.createElement('canvas');
      this.lightCtx = this.lightBuf.getContext('2d');

      this.trails = new PixelTrailGrid(128, 75, 4);

      this.ants = [];
      this.workpieces = [];
      this.capsules = [];
      this.inBelt = [];
      this.outBelt = [];
      this.sparks = [];
      this.dust = [];
      this.motes = [];
      this.scanRings = [];
      this.healBeams = [];
      this.floatingTags = [];
      this.lamps = [];
      this.bays = [];
      this.inserters = [];
      this.spawnQueue = [];

      this.rollerOff = 0;
      this.gearStep = 0;
      this.fanStep = 0;
      this.pressAnim = 0;
      this.chutePulse = 0;
      this.shake = 0;
      this.xrayMode = false;
      this.huntActive = false;
      this.huntQueued = false;
      this.highlightCaste = 'all';

      // 5-Act Timeline State
      this.tick = 0;
      this.bootTick = 0;
      this.crackProg = 0;
      this.breachOpen = 0;
      this.westGateOpen = 0;
      this.eastGateOpen = 0;
      this.queenRise = 0;
      this.conduitRise = 0;
      this.factoryTier = 1;

      this.visible = true;
      this.paused = false;
      this.stats = {
        merged: 0,
        activeAnts: 0,
        mode: 'BLACKOUT',
        tier: 'OFFLINE',
        coldBoot: true,
        counts: { queen: 0, scout: 0, worker: 0, soldier: 0, nurse: 0, army: 0 },
      };
      this.pointer = { down: false, x: 0, y: 0, hover: false };

      this._initMotes();
      this._resize();
      this.replayBuild();
      this._bindEvents();
    }

    _initMotes() {
      this.motes = [];
      for (let i = 0; i < 42; i++) {
        this.motes.push({
          x: Math.random() * 512,
          y: 28 + Math.random() * 210,
          vx: (Math.random() - 0.5) * 0.14,
          vy: -0.06 - Math.random() * 0.08,
          ph: Math.random() * 6.28,
        });
      }
    }

    _resize() {
      if (!this.canvas.parentElement) return;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const previousHuntRadius = this._huntRadius();
      this.viewW = Math.floor(rect.width);
      this.viewH = Math.floor(rect.height);
      this.canvas.width = Math.floor(this.viewW * dpr);
      this.canvas.height = Math.floor(this.viewH * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = false;

      this.pw = 512;
      this.ph = Math.max(270, Math.min(340, Math.round(512 * (this.viewH / this.viewW))));
      const scaleX = this.viewW / this.pw;
      const scaleY = this.viewH / this.ph;
      this.antPixelSize = Math.max(1, Math.min(scaleX, scaleY));
      this.antScaleX = this.antPixelSize / scaleX;
      this.antScaleY = this.antPixelSize / scaleY;
      this.buf.width = this.pw;
      this.buf.height = this.ph;
      this.bufCtx.imageSmoothingEnabled = false;
      this.lightBuf.width = this.pw;
      this.lightBuf.height = this.ph;
      this.lightCtx.imageSmoothingEnabled = false;

      this.trails.resize(Math.ceil(this.pw / 4), Math.ceil(this.ph / 4), 4);

      // Wall horizon is at y = 64 in native pixel space
      this.wallY = 64;

      // Central Breach & 2.5D Queen Bio-Foundry Altar
      this.queenBay = {
        x: 256,
        y: Math.round(this.ph * 0.53),
        w: 88,
        d: 34,   // 3/4 top deck depth
        wallH: 14, // 2.5D front elevation wall height!
      };

      // West & East 3D Roller Conveyors
      const beltY = Math.round(this.ph * 0.56);
      this.inConveyor = { x: 18, y: beltY, w: 96, d: 14, wallH: 7 };
      this.outConveyor = { x: 368, y: beltY, w: 126, d: 14, wallH: 7 };
      this.pressX = 436;

      // 5 High-Bay Reflector Lamps hanging from ceiling truss (y = 0..10)
      // Notice: each lamp has a target floorY so its aimed beam hits the exact 3/4 floor plane!
      const prevLamps = this.lamps || [];
      const lampDefs = [
        { x: 66,  cord: 18, broken: false, tilt: 0.04,  floorY: beltY + 6,              onAt: 132 },
        { x: 158, cord: 24, broken: true,  tilt: -0.28, floorY: Math.round(this.ph*0.42),onAt: 76  },
        { x: 256, cord: 16, broken: false, tilt: 0.0,   floorY: this.queenBay.y + 4,    onAt: 46  },
        { x: 356, cord: 23, broken: true,  tilt: 0.24,  floorY: Math.round(this.ph*0.44),onAt: 104 },
        { x: 444, cord: 18, broken: false, tilt: -0.05, floorY: beltY + 6,              onAt: 148 },
      ];
      this.lamps = lampDefs.map((d, i) => ({
        ...d,
        lit: prevLamps[i] ? prevLamps[i].lit : 0,
        flicker: 1,
        swingPh: i * 1.9,
      }));

      // 4 Rising 2.5D Heavy Floor Stations (with real front elevation walls!)
      const prevBays = this.bays || [];
      const bayDefs = [
        { x: 144, y: Math.round(this.ph * 0.36), w: 68, d: 28, wallH: 13, tag: 'BAY-01', sub: text('代码调查'), kind: 'lathe', riseAt: 355 },
        { x: 368, y: Math.round(this.ph * 0.36), w: 68, d: 28, wallH: 13, tag: 'BAY-02', sub: text('改动执行'), kind: 'cnc', riseAt: 388 },
        { x: 174, y: Math.round(this.ph * 0.74), w: 66, d: 26, wallH: 13, tag: 'BAY-03', sub: text('记忆整理'), kind: 'kiln', riseAt: 420 },
        { x: 326, y: Math.round(this.ph * 0.74), w: 74, d: 28, wallH: 12, tag: 'BAY-04', sub: text('协同围猎'), kind: 'anvil', riseAt: 450 },
      ];
      this.bays = bayDefs.map((d, i) => ({
        ...d,
        hatch: prevBays[i] ? prevBays[i].hatch : 0,
        rise: prevBays[i] ? prevBays[i].rise : 0,
        locked: prevBays[i] ? prevBays[i].locked : false,
        tier: prevBays[i] ? prevBays[i].tier : 1,
        upgradeFlash: 0,
        healGlow: 0,
        gantryX: 0.5,
        gantryDir: i % 2 === 0 ? 1 : -1,
        armPh: i * 1.7,
      }));

      const beltEnd = this.inConveyor.x + this.inConveyor.w;
      const investigation = this.bays[0];
      const board = this.queenBay;
      this.scoutRoutes = Array.from({ length: 4 }, (_, lane) => {
        const offset = (lane % 2) * 8;
        const intakeY = this.inConveyor.y + this.inConveyor.wallH + 17 + offset;
        const junction = { x: beltEnd + 12 + lane * 3, y: intakeY, pause: 0 };
        return [
          junction,
          { x: this.inConveyor.x + 23 + lane * 13, y: intakeY, pause: 42 },
          junction,
          { x: investigation.x + (lane - 1.5) * 13, y: investigation.y + investigation.wallH + 11 + offset, pause: 22 },
          { x: board.x - board.w / 2 - 17, y: board.y + board.wallH + 12 + offset, pause: 0 },
          { x: board.x - 24 + lane * 16, y: board.y + board.wallH + 12 + offset, pause: 34 },
        ];
      });

      const huntTarget = this.workpieces.find((piece) => piece.isHeavy);
      if (huntTarget) {
        huntTarget.x = this.bays[3].x;
        const floorY = this.bays[3].y + this.bays[3].wallH + HUNT_TARGET_CLEARANCE;
        if (this.huntActive && (huntTarget.y !== floorY || previousHuntRadius !== this._huntRadius())) {
          huntTarget.attackAt = undefined;
        }
        huntTarget.y = floorY;
      }

      // 4 Heavy Articulated Robotic Transfer Arms (native pixel coords)
      const prevIns = this.inserters || [];
      this.inserters = [
        { x: 112, y: beltY - 8, restAng: 2.1, targetAng: -0.35, curAng: 2.1, state: 'idle', t: 0, holdItem: null, riseAt: 372, rise: prevIns[0] ? prevIns[0].rise : 0 },
        { x: 198, y: this.queenBay.y + 4, restAng: 0.1, targetAng: -2.2, curAng: 0.1, state: 'idle', t: 0, holdItem: null, riseAt: 406, rise: prevIns[1] ? prevIns[1].rise : 0 },
        { x: 376, y: beltY - 10, restAng: 2.6, targetAng: 1.45, curAng: 2.6, state: 'idle', t: 0, holdItem: null, riseAt: 465, rise: prevIns[2] ? prevIns[2].rise : 0 },
        { x: 382, y: beltY + 26, restAng: -2.5, targetAng: -1.45, curAng: -2.5, state: 'idle', t: 0, holdItem: null, riseAt: 482, rise: prevIns[3] ? prevIns[3].rise : 0 },
      ];
    }

    refreshSize() { this._resize(); }

    setHighlightCaste(caste) {
      this.highlightCaste = caste || 'all';
      return this.highlightCaste;
    }

    replayBuild() {
      this.tick = 0;
      this.bootTick = 0;
      this.huntActive = false;
      this.huntQueued = false;
      this.crackProg = 0;
      this.breachOpen = 0;
      this.westGateOpen = 0;
      this.eastGateOpen = 0;
      this.queenRise = 0;
      this.conduitRise = 0;
      this.factoryTier = 1;
      this.shake = 0;

      this.ants = [];
      this.workpieces = [];
      this.capsules = [];
      this.inBelt = [];
      this.outBelt = [];
      this.sparks = [];
      this.dust = [];
      this.scanRings = [];
      this.healBeams = [];
      this.floatingTags = [];
      this.trails.clear();

      this.stats.merged = 0;
      this.stats.activeAnts = 0;
      this.stats.mode = 'BLACKOUT';
      this.stats.tier = 'OFFLINE';
      this.stats.coldBoot = true;
      this.stats.counts = { queen: 0, scout: 0, worker: 0, soldier: 0, nurse: 0, army: 0 };

      for (const l of this.lamps) { l.lit = 0; l.flicker = 1; }
      for (const b of this.bays) { b.hatch = 0; b.rise = 0; b.locked = false; b.tier = 1; b.upgradeFlash = 0; b.healGlow = 0; }
      for (const ins of this.inserters) { ins.rise = 0; ins.state = 'idle'; ins.holdItem = null; }

      this.spawnQueue = [];
      // Center Breach Burst (8 Scouts + 6 Workers)
      for (let i = 0; i < 8; i++) {
        this.spawnQueue.push({ at: 194 + i * 8, role: 'scout', origin: 'center', bay: i % 4, route: i < 4 ? i : null });
      }
      for (let i = 0; i < 6; i++) this.spawnQueue.push({ at: 222 + i * 9, role: 'worker', origin: 'center', bay: i % 3 });
      // West Tunnel Archway (12 Workers + 5 Nurses)
      for (let i = 0; i < 12; i++) this.spawnQueue.push({ at: 230 + i * 7, role: 'worker', origin: 'west', bay: i % 3 });
      for (let i = 0; i < 5; i++) this.spawnQueue.push({ at: 254 + i * 13, role: 'nurse', origin: 'west', bay: i % 3 });
      // East Tunnel Archway (6 Soldiers + 8 Army Ants)
      for (let i = 0; i < 6; i++) this.spawnQueue.push({ at: 240 + i * 12, role: 'soldier', origin: 'east', bay: i % 4 });
      for (let i = 0; i < HUNT_SLOTS.length; i++) this.spawnQueue.push({ at: 252 + i * 9, role: 'army', origin: 'east', bay: 3, packIdx: i });
      this.spawnQueue.sort((a, b) => a.at - b.at);
    }

    _spawnAnt(ev) {
      let x, y, ang;
      if (ev.origin === 'west') {
        x = 18;
        y = this.wallY + 14 + (Math.random() - 0.5) * 8;
        ang = 0.35 + (Math.random() - 0.5) * 0.3;
      } else if (ev.origin === 'east') {
        x = this.pw - 18;
        y = this.wallY + 14 + (Math.random() - 0.5) * 8;
        ang = Math.PI - 0.35 + (Math.random() - 0.5) * 0.3;
      } else {
        ang = (this.ants.length * 1.15) % (Math.PI * 2);
        x = this.queenBay.x + Math.cos(ang) * 10;
        y = this.queenBay.y + Math.sin(ang) * 6;
      }
      const spdMap = { scout: 0.92, worker: 0.64, soldier: 0.58, nurse: 0.66, army: 0.88 };
      this.ants.push({
        role: ev.role,
        x, y,
        angle: ang,
        speed: (spdMap[ev.role] || 0.64) + (Math.random() - 0.5) * 0.06,
        carrying: false,
        carryTier: 1,
        cooldown: 0,
        frame: Math.floor(Math.random() * 2),
        assignedBay: ev.bay !== undefined ? ev.bay : 0,
        packIdx: ev.packIdx || 0,
        route: ev.route ?? null,
        routeAt: ev.at + (ev.route ?? 0) * 100,
        routeStep: 0,
        routeWait: 0,
      });
    }

    _spawnWorkpiece(x, y, isHeavy, bayIdx) {
      const hp = isHeavy ? HUNT_HITS : 13;
      const wp = { x, y, hp, maxHp: hp, isHeavy: !!isHeavy, bayIdx };
      this.workpieces.push(wp);
      this.trails.deposit(x, y, isHeavy ? 'alert' : 'work', 0.85, 2);
      return wp;
    }

    dropBugBoss() {
      const target = this._ensureHuntTarget();
      if (!this.huntActive && target.brokenAt === undefined) {
        target.hp = target.maxHp;
        target.hitAt = undefined;
      }
      this.triggerHunt();
    }

    triggerHunt() {
      const target = this._ensureHuntTarget();
      if (target.brokenAt !== undefined) {
        this.huntQueued = true;
        return;
      }
      if (this.huntActive) return;
      this.huntActive = true;
      this.trails.deposit(target.x, target.y, 'alert', 1.4, 4);
      this._emitSparks(target.x, target.y, 10, '#D94444', target.y + 10);
    }

    _ensureHuntTarget() {
      const anvil = this.bays[3];
      return this.workpieces.find((piece) => piece.isHeavy)
        || this._spawnWorkpiece(anvil.x, anvil.y + anvil.wallH + HUNT_TARGET_CLEARANCE, true, 3);
    }

    _replaceHuntTarget(target) {
      target.hp = target.maxHp;
      target.hitAt = undefined;
      target.brokenAt = undefined;
      target.attackAt = undefined;
      target.appearedAt = this.tick;
      if (!this.huntQueued) return;
      this.huntQueued = false;
      this.triggerHunt();
    }

    _walkTo(ant, x, y, speed, separationX, separationY) {
      const dx = x - ant.x;
      const dy = y - ant.y;
      const distance = Math.hypot(dx, dy);
      if (distance <= 2.5) return true;

      // Pass a nearby ant sideways without turning away from the next waypoint.
      const perpendicular = (-dy * separationX + dx * separationY) / distance;
      const sidestep = Math.min(0.48, Math.max(-0.48, perpendicular));
      ant.angle = Math.atan2(dy + dx * sidestep, dx - dy * sidestep);
      const stride = Math.min(speed, distance);
      ant.x += Math.cos(ant.angle) * stride;
      ant.y += Math.sin(ant.angle) * stride;
      return false;
    }

    _moveIntakeScout(ant, separationX, separationY) {
      const route = this.scoutRoutes[ant.route];
      const waypoint = route[ant.routeStep];
      const arrived = this._walkTo(ant, waypoint.x, waypoint.y, ant.speed, separationX, separationY);
      if ((this.tick + ant.route) % 5 === 0) this.trails.deposit(ant.x, ant.y, 'work', 0.28, 1);
      if (!arrived) return;

      if (ant.routeWait === 0 && waypoint.pause > 0) {
        this.scanRings.push({ x: ant.x, y: ant.y, r: 2, maxR: 16 });
        this.trails.deposit(ant.x, ant.y, 'work', 0.75, 2);
      }
      ant.routeWait++;
      if (ant.routeWait >= waypoint.pause) {
        ant.routeStep = (ant.routeStep + 1) % route.length;
        ant.routeWait = 0;
      }
    }

    _huntRadius() {
      return Math.max(44, 40 * this.antScaleX);
    }

    _moveHuntAnt(ant, target, separationX, separationY) {
      const anvil = this.bays[3];
      const wallEdge = anvil.y + anvil.wallH;
      const floorEdge = wallEdge + 4;
      const lane = ant.packIdx - 3.5;
      const pace = this.tick * 0.048 + ant.packIdx;
      const advancing = this.huntActive && target?.hp > 0;
      const breakAge = this.tick - (target?.brokenAt ?? -Infinity);
      const scattering = breakAge < HUNT_CRACK_TICKS + HUNT_BLAST_TICKS;
      const speed = ant.speed * (advancing || scattering ? 1.95 : 0.95);

      // Route around the front wall before heading to a slot on the floor.
      if (ant.y < floorEdge) {
        const side = ant.x < anvil.x ? -1 : 1;
        const x = anvil.x + side * (anvil.w / 2 + 15 + ant.packIdx * 3);
        this._walkTo(ant, x, wallEdge + 8, speed, separationX, separationY);
        return false;
      }

      if (!advancing && !scattering) {
        const x = anvil.x + lane * 19 + Math.sign(lane) * 8 + Math.sin(pace) * 9;
        const y = wallEdge + 33 + Math.cos(pace) * 5;
        this._walkTo(ant, x, y, speed, separationX, separationY);
        ant.y = Math.max(floorEdge, ant.y);
        return false;
      }

      const slot = HUNT_SLOTS[ant.packIdx];
      const strikeAge = this.tick - (target.attackAt ?? Infinity);
      let lunge = 0;
      if (advancing && strikeAge >= 0 && ant.packIdx % 2 === Math.floor(strikeAge / HUNT_STRIKE_TICKS) % 2) {
        const beat = strikeAge % HUNT_STRIKE_TICKS;
        lunge = Math.max(0, 1 - Math.abs(beat - HUNT_IMPACT_TICK) / HUNT_IMPACT_TICK);
      }
      const spreadX = scattering ? 17 : -lunge * 16;
      const spreadY = scattering ? 7 : -lunge * 5;
      const x = target.x + slot.x * (this._huntRadius() + spreadX);
      const y = target.y + slot.y * (HUNT_FORMATION_DEPTH + spreadY);
      const arrived = this._walkTo(ant, x, y, speed, separationX, separationY);
      // Sidestepping another ant must not send this ant back across the wall.
      ant.y = Math.max(floorEdge, ant.y);
      if (scattering) return false;
      if ((this.tick + ant.packIdx) % 6 === 0) this.trails.deposit(ant.x, ant.y, 'alert', 0.28, 1);
      if (arrived || strikeAge >= 0) ant.angle = Math.atan2(target.y - ant.y, target.x - ant.x);
      return arrived;
    }

    _advanceHunt(target, readyCount) {
      if (!this.huntActive || !target || !this.bays[3].locked) return;
      if (target.attackAt === undefined) {
        const assembled = this.tick - (target.appearedAt ?? -Infinity) >= HUNT_ASSEMBLE_TICKS;
        if (assembled && readyCount === HUNT_SLOTS.length) target.attackAt = this.tick + HUNT_BRACE_TICKS;
        return;
      }

      const strikeAge = this.tick - target.attackAt;
      if (strikeAge < 0 || strikeAge % HUNT_STRIKE_TICKS !== HUNT_IMPACT_TICK) return;
      target.hp -= 1;
      target.hitAt = this.tick;
      this._emitSparks(target.x, target.y, 6, '#F18A49', target.y + 10);
      if (target.hp > 0) return;

      this.huntActive = false;
      target.brokenAt = this.tick;
      if (this.conduitRise >= 1) {
        this.outBelt.push({ x: this.outConveyor.x + 6, stamped: false, tier: this.factoryTier });
      }
    }

    toggleXray() {
      this.xrayMode = !this.xrayMode;
      return this.xrayMode;
    }

    _emitSparks(x, y, count, color = '#F5B041', floorY) {
      const fY = floorY !== undefined ? floorY : y + 12 + Math.random() * 14;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.4 + Math.random() * 1.3;
        this.sparks.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          floorY: Math.min(this.ph - 8, fY),
          bounced: false,
          life: 18 + Math.floor(Math.random() * 16),
          color: Math.random() < 0.4 ? '#FFF6D6' : color,
        });
      }
    }

    _emitDust(x, y, spreadW = 28, count = 5) {
      for (let i = 0; i < count; i++) {
        this.dust.push({
          x: x + (Math.random() - 0.5) * spreadW,
          y: y + (Math.random() - 0.5) * 5,
          vx: (Math.random() - 0.5) * 0.25,
          vy: -0.18 - Math.random() * 0.22,
          life: 20 + Math.floor(Math.random() * 14),
          maxLife: 34,
          r: 2 + Math.floor(Math.random() * 2),
        });
      }
    }

    _pushTag(nx, ny, text, color = '#F2B705') {
      this.floatingTags.push({ nx, ny, text, color, life: 56 });
    }

    _upgradeBay(b, newTier) {
      if (b.tier >= newTier) return;
      b.tier = newTier;
      b.upgradeFlash = 1;
      this._emitSparks(b.x - b.w / 2 + 6, b.y, 7, '#F2B705', b.y + b.wallH);
      this._emitSparks(b.x + b.w / 2 - 6, b.y, 7, '#F2B705', b.y + b.wallH);
      this._emitDust(b.x, b.y + 8, 30, 5);
      this._pushTag(b.x, b.y - b.d - 12, `${b.tag} -> MK-${newTier === 2 ? 'II' : 'III'}`, newTier === 3 ? '#4E9F8D' : '#F2B705');
    }

    _bindEvents() {
      const getPos = (e) => {
        const r = this.canvas.getBoundingClientRect();
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        return {
          x: ((cx - r.left) / r.width) * this.pw,
          y: ((cy - r.top) / r.height) * this.ph,
        };
      };
      const onDown = (e) => {
        const p = getPos(e);
        this.pointer.down = true; this.pointer.x = p.x; this.pointer.y = p.y;
        // Clicking a hanging lamp knocks sparks & jolts its swing!
        for (const l of this.lamps) {
          if (Math.abs(p.x - l.x) < 18 && p.y < 46) {
            l.swingPh += 1.2;
            this._emitSparks(l.x, l.cord + 12, 8, '#FFF6D6', l.floorY);
            return;
          }
        }
        if (p.y > this.wallY) {
          this.trails.deposit(p.x, p.y, 'work', 0.9, 2);
          this._emitSparks(p.x, p.y, 5, '#F2B705', p.y + 4);
        }
      };
      const onMove = (e) => {
        const p = getPos(e);
        this.pointer.x = p.x; this.pointer.y = p.y; this.pointer.hover = true;
        if (this.pointer.down && p.y > this.wallY) this.trails.deposit(p.x, p.y, 'work', 0.75, 2);
      };
      const onUp = () => { this.pointer.down = false; };
      this.canvas.addEventListener('mousedown', onDown);
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      this.canvas.addEventListener('mouseleave', () => { this.pointer.hover = false; });
      this.canvas.addEventListener('touchstart', onDown, { passive: true });
      this.canvas.addEventListener('touchmove', onMove, { passive: true });
      this.canvas.addEventListener('touchend', onUp);
      window.addEventListener('resize', () => this._resize());
    }

    // =======================================================================
    // Fixed-60Hz Simulation Step
    // =======================================================================
    update() {
      if (!this.visible || this.paused) return;
      this.tick++;
      this.bootTick++;
      const bt = this.bootTick;

      this.stats.coldBoot = bt < 105;
      if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.08);
      if (bt > 60 && this.tick % 6 === 0) this.fanStep = (this.fanStep + 1) % 4;

      // 1. Overhead Lamps (Strike Stutter, Broken Swing & Sparking!)
      for (let i = 0; i < this.lamps.length; i++) {
        const l = this.lamps[i];
        l.swingPh += l.broken ? 0.036 : 0.012;
        if (bt >= l.onAt) {
          const age = bt - l.onAt;
          l.lit = Math.min(1, l.lit + 0.05);
          if (age < 36) {
            l.flicker = (age % 8 < 4) ? 0.05 : 1.15;
            if (age === 2 || age === 18) {
              this._emitSparks(l.x, l.cord + 12, 6, '#FFF6D6', l.floorY);
            }
          } else if (l.broken) {
            const cyc = (this.tick + i * 53) % 140;
            // Real brownout plunges that sector into shadow!
            l.flicker = (cyc < 7 || (cyc > 14 && cyc < 19)) ? 0.04 : (0.88 + Math.sin(this.tick * 0.22) * 0.07);
            if (cyc === 1) {
              const ang = l.tilt + Math.sin(l.swingPh) * 0.09;
              const hitX = l.x - Math.tan(ang) * (l.floorY - (l.cord + 10));
              this._emitSparks(l.x + Math.sin(ang) * 6, l.cord + 12, 5, '#F5B041', l.floorY);
              // Occasional spark also pops where broken wire arcs
              if (Math.random() < 0.5) this._emitSparks(hitX, l.floorY, 2, '#F2B705', l.floorY + 2);
            }
          } else {
            l.flicker = 1;
          }
        }
      }

      // Floating dust motes inside air
      for (const m of this.motes) {
        m.x += m.vx + Math.sin(this.tick * 0.02 + m.ph) * 0.05;
        m.y += m.vy;
        if (m.y < 24) { m.y = this.ph - 30; m.x = Math.random() * this.pw; }
        if (m.x < 0) m.x += this.pw;
        if (m.x > this.pw) m.x -= this.pw;
      }

      // 2. Central Crater Fracture + Subterranean Breach + Wall Tunnel Blast Doors
      if (bt >= 138 && this.crackProg < 1) {
        this.crackProg = Math.min(1, this.crackProg + 0.025);
        if (bt % 9 === 0) {
          this.shake = 0.8;
          this._emitDust(this.queenBay.x, this.queenBay.y, 44, 4);
        }
      }
      if (bt >= 186 && this.breachOpen < 1) {
        if (this.breachOpen === 0) {
          this.shake = 1.6;
          this._emitDust(this.queenBay.x, this.queenBay.y, 64, 10);
          this._emitSparks(this.queenBay.x, this.queenBay.y, 10, '#F2B705', this.queenBay.y + 8);
        }
        this.breachOpen = Math.min(1, this.breachOpen + 0.028);
      }
      if (bt >= 220 && this.westGateOpen < 1) this.westGateOpen = Math.min(1, this.westGateOpen + 0.03);
      if (bt >= 232 && this.eastGateOpen < 1) this.eastGateOpen = Math.min(1, this.eastGateOpen + 0.03);

      while (this.spawnQueue.length > 0 && this.spawnQueue[0].at <= bt) {
        const ev = this.spawnQueue.shift();
        this._spawnAnt(ev);
        if (ev.origin === 'center' && bt % 8 === 0) this._emitDust(this.queenBay.x, this.queenBay.y, 26, 2);
      }

      // Queen 2.5D Altar Ascent
      if (bt >= 282 && this.queenRise < 1) {
        this.queenRise = Math.min(1, this.queenRise + 0.018);
        if (bt % 10 === 0) this._emitDust(this.queenBay.x, this.queenBay.y + 16, 62, 4);
        if (this.queenRise >= 1) {
          this.shake = 1.5;
          this._emitSparks(this.queenBay.x - 36, this.queenBay.y + 12, 8, '#F2B705', this.queenBay.y + 16);
          this._emitSparks(this.queenBay.x + 36, this.queenBay.y + 12, 8, '#F2B705', this.queenBay.y + 16);
          this._pushTag(this.queenBay.x, this.queenBay.y - 32, text('共享任务看板就绪'), '#F2B705');
        }
      }

      // 3. Act IV: Subterranean Silo Hatches Part -> 2.5D Machines Extrude Upward!
      if (bt >= 332 && this.conduitRise < 1) {
        this.conduitRise = Math.min(1, this.conduitRise + 0.016);
      }

      for (let i = 0; i < this.bays.length; i++) {
        const b = this.bays[i];
        // First part the hazard silo doors (24 ticks before piston rise)
        if (bt >= b.riseAt - 26 && b.hatch < 1) {
          b.hatch = Math.min(1, b.hatch + 0.045);
        }
        if (bt >= b.riseAt && b.rise < 1) {
          b.rise = Math.min(1, b.rise + 0.016);
          if (this.tick % 8 === 0) {
            this.shake = Math.max(this.shake, 0.9);
            this._emitDust(b.x, b.y + b.wallH, b.w * 0.85, 3);
          }
          if (b.rise >= 1 && !b.locked) {
            b.locked = true;
            b.upgradeFlash = 1;
            this.shake = 1.5;
            this._emitSparks(b.x - b.w / 2 + 4, b.y + b.wallH - 2, 8, '#F2B705', b.y + b.wallH + 2);
            this._emitSparks(b.x + b.w / 2 - 4, b.y + b.wallH - 2, 8, '#F2B705', b.y + b.wallH + 2);
            this._pushTag(b.x, b.y - b.d - 10, `${b.tag} · ONLINE`, '#F2B705');
            if (b.kind === 'anvil') this._ensureHuntTarget();
            else this._spawnWorkpiece(b.x, b.y - Math.round(b.d * 0.45), false, i);
          }
        }
        if (b.upgradeFlash > 0) b.upgradeFlash = Math.max(0, b.upgradeFlash - 0.03);
        if (b.healGlow > 0) b.healGlow = Math.max(0, b.healGlow - 0.03);

        if (b.locked && b.kind !== 'anvil') {
          if (b.tier === 1 && bt > 800 + i * 85) this._upgradeBay(b, 2);
          if (b.tier === 2 && bt > 1170 + i * 95) this._upgradeBay(b, 3);
        }
        if (b.locked && (b.tier >= 2 || b.kind === 'anvil')) {
          b.gantryX += 0.009 * b.gantryDir * (b.tier === 3 ? 1.3 : 1);
          if (b.gantryX > 0.82) { b.gantryX = 0.82; b.gantryDir = -1; }
          if (b.gantryX < 0.18) { b.gantryX = 0.18; b.gantryDir = 1; }
        }
        b.armPh += b.tier === 3 ? 0.075 : 0.05;
      }

      for (const ins of this.inserters) {
        if (bt >= ins.riseAt && ins.rise < 1) {
          ins.rise = Math.min(1, ins.rise + 0.026);
          if (ins.rise >= 1) this._emitSparks(ins.x, ins.y + 4, 5, '#F2B705', ins.y + 6);
        }
      }

      this.factoryTier = Math.max(1, ...this.bays.filter((b) => b.kind !== 'anvil').map((b) => b.tier));

      // 4. Ongoing Mechanical Cycles
      if (this.conduitRise > 0.4 && this.tick % 3 === 0) this.rollerOff = (this.rollerOff + 1) % 6;
      if (this.queenRise > 0.3 && this.tick % 8 === 0) this.gearStep = (this.gearStep + 1) % 4;
      if (bt > 180 && this.tick % 2 === 0) this.trails.step(this.huntActive ? 0.99 : 0.986);
      if (this.pressAnim > 0) this.pressAnim = Math.max(0, this.pressAnim - 0.055);
      if (this.chutePulse > 0) this.chutePulse = Math.max(0, this.chutePulse - 0.06);

      // Queen Spec Capsules
      if (this.queenRise >= 1 && this.tick % 130 === 0 && this.capsules.length < 3) {
        this.capsules.push({
          x: this.queenBay.x - 10 + this.capsules.length * 10,
          y: this.queenBay.y + this.queenBay.wallH + 5,
          life: 240,
        });
        this._emitSparks(this.queenBay.x, this.queenBay.y + this.queenBay.wallH, 4, '#F2B705', this.queenBay.y + this.queenBay.wallH + 5);
      }
      for (let i = this.capsules.length - 1; i >= 0; i--) {
        if (--this.capsules[i].life <= 0) this.capsules.splice(i, 1);
      }

      // Robotic Transfer Arms
      for (let i = 0; i < this.inserters.length; i++) {
        const arm = this.inserters[i];
        if (arm.rise < 1) continue;
        if (arm.state === 'idle') {
          if (i === 0 && this.inBelt.some((it) => it.x >= this.inConveyor.x + this.inConveyor.w - 14)) {
            arm.state = 'swing_to'; arm.t = 0; arm.holdItem = 'ingot';
          } else if (i === 1 && this.capsules.length > 0 && this.tick % 65 === 0) {
            arm.state = 'swing_to'; arm.t = 0; arm.holdItem = 'capsule';
          } else if (i >= 2 && this.outBelt.some((cr) => Math.abs(cr.x - arm.x) < 14)) {
            arm.state = 'swing_to'; arm.t = 0; arm.holdItem = this.factoryTier;
          } else if (bt > 540 && (this.tick + i * 39) % 115 === 0) {
            arm.state = 'swing_to'; arm.t = 0;
            arm.holdItem = i === 0 ? 'ingot' : (i === 1 ? 'capsule' : this.factoryTier);
          }
        } else if (arm.state === 'swing_to') {
          arm.t += 0.055;
          const ease = 0.5 - Math.cos(Math.min(1, arm.t) * Math.PI) * 0.5;
          arm.curAng = arm.restAng + (arm.targetAng - arm.restAng) * ease;
          if (arm.t >= 1) { arm.state = 'swing_back'; arm.t = 0; arm.holdItem = null; }
        } else if (arm.state === 'swing_back') {
          arm.t += 0.05;
          const ease = 0.5 - Math.cos(Math.min(1, arm.t) * Math.PI) * 0.5;
          arm.curAng = arm.targetAng + (arm.restAng - arm.targetAng) * ease;
          if (arm.t >= 1) { arm.state = 'idle'; arm.curAng = arm.restAng; }
        }
      }

      // Belts & Workpieces
      if (this.conduitRise >= 1 && this.tick % 90 === 0 && this.inBelt.length < 3) {
        this.inBelt.push({ x: this.inConveyor.x + 4 });
      }
      for (let i = this.inBelt.length - 1; i >= 0; i--) {
        const it = this.inBelt[i];
        it.x += 0.42;
        if (it.x >= this.inConveyor.x + this.inConveyor.w - 6) {
          const emptyIdx = [0, 1, 2].find((bi) => this.bays[bi].locked && !this.workpieces.some((w) => w.bayIdx === bi));
          const bIdx = emptyIdx !== undefined ? emptyIdx : Math.floor(Math.random() * 3);
          const bay = this.bays[bIdx];
          if (bay && bay.locked && this.workpieces.length < 6) {
            this._spawnWorkpiece(bay.x + (Math.random() - 0.5) * 12, bay.y - Math.round(bay.d * 0.45), false, bIdx);
          }
          this.inBelt.splice(i, 1);
        }
      }

      const anvil = this.bays[3];
      const huntTarget = this.workpieces.find((piece) => piece.isHeavy);
      if (anvil.locked && huntTarget?.brokenAt !== undefined) {
        const age = this.tick - huntTarget.brokenAt;
        if (age === HUNT_CRACK_TICKS) {
          this._emitSparks(huntTarget.x, huntTarget.y, 24, '#F2B705', huntTarget.y + 14);
        }
        if (age >= HUNT_REPLACE_TICKS) this._replaceHuntTarget(huntTarget);
      }

      const chuteX = this.outConveyor.x + this.outConveyor.w - 6;
      for (let i = this.outBelt.length - 1; i >= 0; i--) {
        const cr = this.outBelt[i];
        cr.x += 0.5;
        if (!cr.stamped && cr.x >= this.pressX - 2) {
          cr.stamped = true;
          this.pressAnim = 1;
          this.stats.merged++;
          this._emitSparks(this.pressX, this.outConveyor.y - 4, 6, cr.tier >= 3 ? '#4E9F8D' : '#F2B705', this.outConveyor.y + 8);
        }
        if (cr.x > chuteX) {
          this.chutePulse = 1;
          this.outBelt.splice(i, 1);
        }
      }

      // 5. Castes and hunt formation with boids separation
      const isHunt = this.huntActive;
      const outEntryX = this.outConveyor.x + 6;
      const outEntryY = this.outConveyor.y - 2;
      const counts = { queen: this.queenRise > 0.3 ? 1 : 0, scout: 0, worker: 0, soldier: 0, nurse: 0, army: 0 };
      let huntReadyCount = 0;

      for (let idx = 0; idx < this.ants.length; idx++) {
        const ant = this.ants[idx];
        counts[ant.role] = (counts[ant.role] || 0) + 1;
        if (this.tick % (ant.role === 'army' || isHunt ? 5 : 8) === 0) ant.frame = 1 - ant.frame;
        if (ant.cooldown > 0) ant.cooldown--;

        let separationX = 0;
        let separationY = 0;
        for (let j = 0; j < this.ants.length; j++) {
          if (idx === j) continue;
          const o = this.ants[j];
          const dx = ant.x - o.x, dy = ant.y - o.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.01 && d2 < 196) { // < 14 native px
            const d = Math.sqrt(d2);
            separationX += (dx / d) * ((14 - d) / 14) * 1.15;
            separationY += (dy / d) * ((14 - d) / 14) * 1.15;
          }
        }

        if (ant.route !== null && bt >= ant.routeAt) {
          this._moveIntakeScout(ant, separationX, separationY);
          continue;
        }
        if (ant.role === 'army') {
          if (this._moveHuntAnt(ant, huntTarget, separationX, separationY)) huntReadyCount++;
          continue;
        }

        let sx = Math.cos(ant.angle) * 0.55 + separationX;
        let sy = Math.sin(ant.angle) * 0.55 + separationY;
        const spd = ant.speed * (isHunt ? 1.2 : 1.0);
        const myBay = this.bays[ant.assignedBay % this.bays.length];

        if (ant.role === 'scout') {
          const pIdx = (Math.floor(this.tick / 140) + ant.assignedBay) % this.bays.length;
          const target = this.bays[pIdx] || this.queenBay;
          const dx = target.x - ant.x, dy = target.y - ant.y, d = Math.hypot(dx, dy);
          if (d > 30) { sx += (dx / d) * 1.35; sy += (dy / d) * 1.35; }
          else { sx += (-dy / (d || 1)) * 1.2; sy += (dx / (d || 1)) * 1.2; }
          if (this.tick % 5 === 0) this.trails.deposit(ant.x, ant.y, 'work', 0.24, 1);
          if (ant.cooldown === 0 && d < 34 && Math.random() < 0.04) {
            this.scanRings.push({ x: ant.x, y: ant.y, r: 2, maxR: 16 });
            ant.cooldown = 95;
          }
        } else if (ant.role === 'worker') {
          if (ant.carrying && this.conduitRise >= 1) {
            const laneY = outEntryY + ((ant.assignedBay - 1) * 6);
            const dx = outEntryX - ant.x, dy = laneY - ant.y, d = Math.hypot(dx, dy);
            sx += (dx / (d || 1)) * 1.75; sy += (dy / (d || 1)) * 1.75;
            if (this.tick % 5 === 0) this.trails.deposit(ant.x, ant.y, 'work', 0.3, 1);
            if (d < 14) {
              const entryClear = !this.outBelt.some((cr) => Math.abs(cr.x - (this.outConveyor.x + 6)) < 14);
              if (entryClear) {
                ant.carrying = false;
                this.outBelt.push({ x: this.outConveyor.x + 6, stamped: false, tier: ant.carryTier });
                ant.angle = Math.PI + (Math.random() - 0.5) * 0.9;
              }
            }
          } else {
            const wp = this._nearestWp(ant.x, ant.y, (w) => !w.isHeavy);
            if (wp && bt > 375) {
              const dx = wp.x - ant.x, dy = (wp.y + 10) - ant.y, d = Math.hypot(dx, dy);
              sx += (dx / (d || 1)) * 1.35; sy += (dy / (d || 1)) * 1.35;
              if (d < 16 && ant.cooldown === 0) {
                wp.hp -= 1;
                ant.carrying = true;
                const bayTier = (wp.bayIdx !== undefined && this.bays[wp.bayIdx]) ? this.bays[wp.bayIdx].tier : this.factoryTier;
                ant.carryTier = Math.max(1, bayTier);
                ant.cooldown = 44;
                if (this.capsules.length > 0 && Math.random() < 0.35) this.capsules.pop();
                this._emitSparks(wp.x, wp.y, 4, '#F59E0B', wp.y + 14);
                this.trails.deposit(wp.x, wp.y, 'work', 0.55, 2);
                if (wp.hp <= 0) {
                  const k = this.workpieces.indexOf(wp);
                  if (k !== -1) this.workpieces.splice(k, 1);
                }
              }
            } else if (myBay) {
              const dx = myBay.x - ant.x, dy = (myBay.y + 10) - ant.y, d = Math.hypot(dx, dy);
              if (d > 26) { sx += (dx / d) * 1.1; sy += (dy / d) * 1.1; }
              else { sx += (-dy / (d || 1)) * 1.0; sy += (dx / (d || 1)) * 1.0; }
            }
          }
        } else if (ant.role === 'soldier') {
          const gx = ant.assignedBay % 2 === 0 ? this.pressX - 18 : this.queenBay.x + 54;
          const gy = ant.assignedBay % 2 === 0
            ? this.outConveyor.y + (ant.assignedBay < 2 ? -20 : 22)
            : this.queenBay.y + (ant.assignedBay < 3 ? -22 : 24);
          const dx = gx - ant.x, dy = gy - ant.y, d = Math.hypot(dx, dy);
          if (d > 18) { sx += (dx / d) * 1.35; sy += (dy / d) * 1.35; }
          else { sx += (-dy / (d || 1)) * 1.15; sy += (dx / (d || 1)) * 1.15; }
        } else if (ant.role === 'nurse') {
          const bIdx = (Math.floor(this.tick / 190) + ant.assignedBay) % 3;
          const bay = this.bays[bIdx];
          if (bay) {
            const dx = bay.x - ant.x, dy = (bay.y + bay.wallH + 6) - ant.y, d = Math.hypot(dx, dy);
            if (d > 16) { sx += (dx / d) * 1.3; sy += (dy / d) * 1.3; }
            else if (ant.cooldown === 0 && bay.locked) {
              bay.healGlow = 1;
              this.healBeams.push({ x1: ant.x, y1: ant.y - 2, x2: bay.x, y2: bay.y - 4, life: 22 });
              ant.cooldown = 80;
            }
          }
        }

        // Floor boundaries (stay strictly on the 3/4 floor below back wall!)
        if (ant.x < 16) sx += 1.6;
        if (ant.x > this.pw - 16) sx -= 1.6;
        if (ant.y < this.wallY + 8) sy += 1.8;
        if (ant.y > this.ph - 32) sy -= 1.8;
        if (ant.x < 132 && ant.y > this.ph - 68) { sx += 1.5; sy -= 1.5; }

        if (this.queenRise > 0.3) {
          const qdx = ant.x - this.queenBay.x;
          const qdy = ant.y - (this.queenBay.y - 10);
          if (Math.abs(qdx) < 54 && Math.abs(qdy) < 30) {
            sx += (qdx >= 0 ? 1 : -1) * 2.2;
            sy += (qdy >= 0 ? 1 : -1) * 2.2;
          }
        }

        ant.angle = Math.atan2(sy, sx);
        ant.x += Math.cos(ant.angle) * spd;
        ant.y += Math.sin(ant.angle) * spd;
      }
      this._advanceHunt(huntTarget, huntReadyCount);

      // 6. Real Floor-Bouncing Sparks & Dust
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.x += s.vx; s.y += s.vy; s.vy += 0.085;
        if (!s.bounced && s.y >= s.floorY) {
          s.y = s.floorY;
          s.vy = -Math.abs(s.vy) * 0.42;
          s.vx *= 0.7;
          s.bounced = true;
        }
        s.life--;
        if (s.life <= 0) this.sparks.splice(i, 1);
      }
      for (let i = this.dust.length - 1; i >= 0; i--) {
        const d = this.dust[i];
        d.x += d.vx; d.y += d.vy; d.life--;
        if (d.life <= 0) this.dust.splice(i, 1);
      }
      for (let i = this.scanRings.length - 1; i >= 0; i--) {
        const sr = this.scanRings[i];
        sr.r += 0.45;
        if (sr.r >= sr.maxR) this.scanRings.splice(i, 1);
      }
      for (let i = this.healBeams.length - 1; i >= 0; i--) {
        if (--this.healBeams[i].life <= 0) this.healBeams.splice(i, 1);
      }
      for (let i = this.floatingTags.length - 1; i >= 0; i--) {
        const ft = this.floatingTags[i];
        ft.ny -= 0.14; ft.life--;
        if (ft.life <= 0) this.floatingTags.splice(i, 1);
      }

      this.stats.counts = counts;
      this.stats.activeAnts = this.ants.length + counts.queen;
      if (bt < 46) {
        this.stats.mode = 'BLACKOUT'; this.stats.tier = 'OFFLINE';
      } else if (bt < 185) {
        this.stats.mode = 'POWER FLICKER'; this.stats.tier = 'AUX LIGHT';
      } else if (bt < 340) {
        this.stats.mode = 'BREACH EMERGE'; this.stats.tier = 'SWARM IN';
      } else if (bt < 535) {
        this.stats.mode = 'RISING FOUNDRY'; this.stats.tier = 'ERECTING';
      } else {
        this.stats.tier = this.factoryTier === 3 ? 'MK-III' : (this.factoryTier === 2 ? 'MK-II' : 'MK-I');
        this.stats.mode = this.factoryTier === 3 ? 'FULL AUTO' : 'MACHINING';
      }
      if (this.huntActive && anvil.locked) this.stats.mode = 'HUNT ACTIVE';
      if (huntTarget?.brokenAt !== undefined) this.stats.mode = 'HUNT CLEARED';
    }

    _nearestWp(x, y, pred) {
      let best = null, bestD = Infinity;
      for (const wp of this.workpieces) {
        if (pred && !pred(wp)) continue;
        const d = Math.hypot(wp.x - x, wp.y - y);
        if (d < bestD) { bestD = d; best = wp; }
      }
      return best;
    }

    // =======================================================================
    // 3-Pass Pixel Framebuffer + Dynamic Lightmap Renderer
    // =======================================================================
    render() {
      if (!this.visible) return;
      const bctx = this.bufCtx;
      const lctx = this.lightCtx;
      const pw = this.pw, ph = this.ph;
      const bt = this.bootTick;

      bctx.save();
      if (this.shake > 0.05) {
        bctx.translate(
          Math.round((Math.random() - 0.5) * this.shake * 2),
          Math.round((Math.random() - 0.5) * this.shake * 2)
        );
      }

      // ---------------------------------------------------------------------
      // PASS 1: Unlit Albedo Pixel World (Back Wall + 3/4 Floor + 2.5D Machines + Ants)
      // ---------------------------------------------------------------------
      this._drawBackWallAndTunnels(bctx);
      this._drawPerspectiveFloor(bctx);

      if (this.conduitRise > 0.02) {
        this._drawSubfloorTrenches(bctx, this.conduitRise);
      }

      if (this.crackProg > 0) {
        this._drawCentralCraterAndQueen(bctx);
      }

      // Sort 2.5D floor stations, conveyors & ants by Y depth for true 3/4 occlusion!
      const renderables = [];
      for (const b of this.bays) {
        if (bt >= b.riseAt - 26) {
          renderables.push({ y: b.y + b.wallH, fn: () => this._draw25DStation(bctx, b) });
        }
      }
      if (this.conduitRise > 0.05) {
        renderables.push({
          y: this.inConveyor.y + this.inConveyor.wallH,
          fn: () => {
            this._draw25DConveyor(bctx, this.inConveyor, false, this.conduitRise);
            this._draw25DConveyor(bctx, this.outConveyor, true, this.conduitRise);
            this._draw25DVerifyPress(bctx, this.conduitRise);
          },
        });
      }
      for (const arm of this.inserters) {
        if (arm.rise > 0.02) {
          renderables.push({ y: arm.y + 6, fn: () => this._drawPixelRobotArm(bctx, arm) });
        }
      }
      for (const cap of this.capsules) {
        renderables.push({ y: cap.y, fn: () => bctx.drawImage(SPR.capsule, Math.round(cap.x - 3), Math.round(cap.y - 3)) });
      }
      const huntTarget = this.bays[3]?.locked && this.workpieces.find((workpiece) => workpiece.isHeavy);
      if (huntTarget) {
        this._drawHuntZone(bctx, huntTarget);
        // The intact target and the floor contacts of its fragments share the ants' depth sort.
        const shattered = huntTarget.brokenAt !== undefined
          && this.tick - huntTarget.brokenAt >= HUNT_CRACK_TICKS;
        if (shattered) {
          this._queueHuntDebris(bctx, huntTarget, this.tick - huntTarget.brokenAt, renderables);
        } else {
          renderables.push({ y: huntTarget.y + 6, fn: () => this._drawPixelWorkpiece(bctx, huntTarget) });
        }
      }
      for (const ant of this.ants) {
        renderables.push({ y: ant.y, fn: () => this._drawPixelAnt(bctx, ant) });
      }

      // Trails & Scout Scan Rings sit flat on the floor before depth-sorted solids
      this.trails.render(bctx, this.xrayMode);
      for (const sr of this.scanRings) {
        bctx.strokeStyle = `rgba(78, 159, 141, ${(1 - sr.r / sr.maxR) * 0.65})`;
        bctx.lineWidth = 1;
        bctx.strokeRect(Math.round(sr.x - sr.r), Math.round(sr.y - sr.r * 0.55), Math.round(sr.r * 2), Math.round(sr.r * 1.1));
      }

      renderables.sort((a, b) => a.y - b.y);
      for (const item of renderables) item.fn();

      // Dust clouds
      for (const d of this.dust) {
        bctx.fillStyle = `rgba(148, 166, 192, ${(d.life / d.maxLife * 0.34).toFixed(2)})`;
        bctx.fillRect(Math.round(d.x - d.r / 2), Math.round(d.y - d.r / 2), d.r, d.r);
      }

      // ---------------------------------------------------------------------
      // PASS 2: True Dynamic Lightmap Multiply Pass (Darkness + Aimed Cones!)
      // ---------------------------------------------------------------------
      lctx.globalCompositeOperation = 'source-over';
      // Ambient darkness: near pitch-black in Act I, deep industrial shadow once lamps run
      const maxLamp = Math.max(0, ...this.lamps.map((l) => l.lit * l.flicker));
      const amb = bt < 46 ? 3 : Math.round(12 + maxLamp * 24);
      lctx.fillStyle = `rgb(${amb}, ${Math.round(amb * 1.25)}, ${Math.round(amb * 1.75)})`;
      lctx.fillRect(0, 0, pw, ph);

      lctx.globalCompositeOperation = 'lighter';

      // Keep the small workpiece readable in the anvil's shadow during the hunt.
      if (huntTarget && (this.huntActive || huntTarget.brokenAt !== undefined)) {
        const { x, y } = huntTarget;
        const burstAge = this.tick - (huntTarget.brokenAt ?? Infinity) - HUNT_CRACK_TICKS;
        const burst = burstAge < 0 ? 0 : Math.max(0, 1 - burstAge / HUNT_BLAST_TICKS);
        const radius = this._huntRadius() + 22;
        const focus = lctx.createRadialGradient(x, y, 3, x, y, radius);
        focus.addColorStop(0, `rgba(246, 167, 104, ${0.7 + burst * 0.3})`);
        focus.addColorStop(0.48, `rgba(196, 134, 139, ${0.34 + burst * 0.32})`);
        focus.addColorStop(1, 'rgba(246, 157, 88, 0)');
        lctx.fillStyle = focus;
        lctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }

      // Aimed Overhead Reflector Lamp Cones & Perspective Floor Pools!
      for (const l of this.lamps) {
        const power = l.lit * l.flicker;
        if (power <= 0.02) continue;
        const sway = Math.sin(l.swingPh) * (l.broken ? 0.095 : 0.015);
        const ang = l.tilt + sway;
        const bulbX = l.x + Math.sin(ang) * 8;
        const bulbY = l.cord + 10;
        // Exact ray intersection on the 3/4 floor!
        const hitX = bulbX - Math.tan(ang) * (l.floorY - bulbY);
        const hitY = l.floorY;

        // 1) Broad light cone illuminating wall & tall machines along the beam path
        const beamGrad = lctx.createLinearGradient(bulbX, bulbY, hitX, hitY + 34);
        beamGrad.addColorStop(0, `rgba(255, 222, 158, ${(0.85 * power).toFixed(2)})`);
        beamGrad.addColorStop(0.55, `rgba(235, 196, 132, ${(0.52 * power).toFixed(2)})`);
        beamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        lctx.fillStyle = beamGrad;
        lctx.beginPath();
        lctx.moveTo(bulbX - 6, bulbY);
        lctx.lineTo(bulbX + 6, bulbY);
        lctx.lineTo(hitX + 74, hitY + 36);
        lctx.lineTo(hitX - 74, hitY + 36);
        lctx.closePath();
        lctx.fill();

        // 2) Perspective-foreshortened elliptical floor hotspot right at (hitX, hitY)!
        lctx.save();
        lctx.translate(hitX, hitY);
        lctx.scale(1, 0.58);
        const poolR = l.broken ? 78 : 94;
        const pg = lctx.createRadialGradient(0, 0, 6, 0, 0, poolR);
        pg.addColorStop(0, `rgba(255, 232, 182, ${(0.95 * power).toFixed(2)})`);
        pg.addColorStop(0.55, `rgba(186, 204, 232, ${(0.48 * power).toFixed(2)})`);
        pg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        lctx.fillStyle = pg;
        lctx.beginPath();
        lctx.arc(0, 0, poolR, 0, Math.PI * 2);
        lctx.fill();
        lctx.restore();
      }

      // Subterranean Molten Amber Glow from Central Breach & Side Tunnels!
      if (this.crackProg > 0.1) {
        const cg = lctx.createRadialGradient(this.queenBay.x, this.queenBay.y, 4, this.queenBay.x, this.queenBay.y, 72);
        const p = Math.min(1, this.crackProg * 0.75);
        cg.addColorStop(0, `rgba(245, 156, 36, ${p.toFixed(2)})`);
        cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        lctx.fillStyle = cg;
        lctx.fillRect(this.queenBay.x - 72, this.queenBay.y - 72, 144, 144);
      }
      if (this.westGateOpen > 0.1) {
        const wg = lctx.createRadialGradient(18, this.wallY + 6, 2, 28, this.wallY + 14, 46);
        wg.addColorStop(0, `rgba(242, 165, 40, ${(0.7 * this.westGateOpen).toFixed(2)})`);
        wg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        lctx.fillStyle = wg;
        lctx.fillRect(0, this.wallY - 36, 76, 90);
      }
      if (this.eastGateOpen > 0.1) {
        const eg = lctx.createRadialGradient(pw - 18, this.wallY + 6, 2, pw - 28, this.wallY + 14, 46);
        eg.addColorStop(0, `rgba(242, 165, 40, ${(0.7 * this.eastGateOpen).toFixed(2)})`);
        eg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        lctx.fillStyle = eg;
        lctx.fillRect(pw - 76, this.wallY - 36, 76, 90);
      }

      // Dynamic Worklights on Active Stations (Strongly light foreground BAY-03 & ANVIL-04!)
      for (const b of this.bays) {
        if (b.rise < 0.3) continue;
        const rad = b.y > this.ph * 0.6 ? 78 : 56;
        const sg = lctx.createRadialGradient(b.x, b.y - 4, 4, b.x, b.y - 4, rad);
        if (b.kind === 'anvil') {
          sg.addColorStop(0, 'rgba(245, 146, 92, 0.85)');
          sg.addColorStop(0.5, 'rgba(217, 68, 68, 0.42)');
        } else if (b.kind === 'kiln') {
          sg.addColorStop(0, 'rgba(186, 232, 218, 0.82)');
          sg.addColorStop(0.55, 'rgba(78, 159, 141, 0.38)');
        } else {
          sg.addColorStop(0, 'rgba(245, 206, 142, 0.52)');
        }
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = sg;
        lctx.fillRect(b.x - rad, b.y - 4 - rad, rad * 2, rad * 2);
      }
      for (const s of this.sparks) {
        const sg = lctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, 16);
        sg.addColorStop(0, `rgba(255, 196, 84, ${Math.min(0.65, s.life / 18).toFixed(2)})`);
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = sg;
        lctx.fillRect(s.x - 16, s.y - 16, 32, 32);
      }

      lctx.globalCompositeOperation = 'lighten';
      const rimWidth = Math.round(32 * this.antScaleX);
      const rimHeight = Math.round(28 * this.antScaleY);
      for (const ant of this.ants) {
        lctx.drawImage(antLight, Math.round(ant.x - rimWidth / 2),
          Math.round(ant.y - ANT_FOOT_OFFSET * this.antScaleY - rimHeight / 2), rimWidth, rimHeight);
      }

      // Multiply Darkness + Light Pools onto Scene!
      bctx.globalCompositeOperation = 'multiply';
      bctx.drawImage(this.lightBuf, 0, 0);
      bctx.globalCompositeOperation = 'source-over';

      // ---------------------------------------------------------------------
      // PASS 3: Volumetric Tyndall Dust Beams, Foreground Ceiling Truss & Emissives
      // ---------------------------------------------------------------------
      for (const l of this.lamps) {
        const power = l.lit * l.flicker;
        if (power <= 0.04) continue;
        const sway = Math.sin(l.swingPh) * (l.broken ? 0.095 : 0.015);
        const ang = l.tilt + sway;
        const bulbX = l.x + Math.sin(ang) * 8;
        const bulbY = l.cord + 10;
        const hitX = bulbX - Math.tan(ang) * (l.floorY - bulbY);
        const hitY = l.floorY;

        // Subtle Tyndall atmospheric cone in air
        const vg = bctx.createLinearGradient(bulbX, bulbY, hitX, hitY);
        vg.addColorStop(0, `rgba(255, 232, 178, ${(0.20 * power).toFixed(3)})`);
        vg.addColorStop(0.55, `rgba(245, 206, 136, ${(0.065 * power).toFixed(3)})`);
        vg.addColorStop(1, 'rgba(245, 206, 136, 0)');
        bctx.fillStyle = vg;
        bctx.beginPath();
        bctx.moveTo(bulbX - 5, bulbY);
        bctx.lineTo(bulbX + 5, bulbY);
        bctx.lineTo(hitX + 52, hitY);
        bctx.lineTo(hitX - 52, hitY);
        bctx.closePath();
        bctx.fill();

        // Illuminated dust motes drifting ONLY inside active light cones!
        bctx.fillStyle = `rgba(255, 236, 188, ${(0.48 * power).toFixed(2)})`;
        for (const m of this.motes) {
          if (m.y <= bulbY || m.y >= hitY) continue;
          const t = (m.y - bulbY) / (hitY - bulbY);
          const cx = bulbX + (hitX - bulbX) * t;
          const halfW = 5 + 46 * t;
          if (Math.abs(m.x - cx) < halfW) {
            bctx.fillRect(Math.round(m.x), Math.round(m.y), 1, 1);
          }
        }
      }

      // Foreground Ceiling Steel Girder & Pixel Pendant Lamps (drawn crisp in front of beams!)
      this._drawPixelCeilingAndLamps(bctx);

      // Emissive Nurse Beams & Bouncing Welding Sparks (pierce through darkness!)
      for (const hb of this.healBeams) {
        bctx.strokeStyle = `rgba(92, 214, 188, ${(hb.life / 22 * 0.85).toFixed(2)})`;
        bctx.lineWidth = 1;
        bctx.beginPath(); bctx.moveTo(Math.round(hb.x1), Math.round(hb.y1)); bctx.lineTo(Math.round(hb.x2), Math.round(hb.y2)); bctx.stroke();
      }
      for (const s of this.sparks) {
        bctx.fillStyle = s.color;
        bctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
      }
      if (huntTarget) this._drawHuntEmissives(bctx, huntTarget);

      bctx.restore();

      // ---------------------------------------------------------------------
      // FINAL BLIT: Nearest-Neighbor Upscale to Fullscreen Canvas + Crisp CAD HUD
      // ---------------------------------------------------------------------
      const ctx = this.ctx;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, this.viewW, this.viewH);
      ctx.drawImage(this.buf, 0, 0, this.viewW, this.viewH);

      const sx = this.viewW / pw;
      const sy = this.viewH / ph;

      // Subtle Emergency Ticker during Blackout
      if (bt < 115) {
        ctx.fillStyle = bt % 16 < 10 ? 'rgba(242, 183, 5, 0.78)' : 'rgba(242, 183, 5, 0.2)';
        ctx.font = '600 10.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('// SECTOR-00 POWER LOSS · AUXILIARY TUNGSTEN CIRCUIT STRIKING...', 36, 96);
      }

      // Crisp Minimal Station Stencils (only once visible under light)
      if (bt > 280) {
        ctx.font = '600 10px "JetBrains Mono", "Microsoft YaHei", monospace';
        ctx.textAlign = 'center';
        if (this.queenRise >= 0.95) {
          ctx.fillStyle = 'rgba(242, 183, 5, 0.68)';
          ctx.fillText(text('TASK BOARD · 共享任务看板'), Math.round(this.queenBay.x * sx), Math.round((this.queenBay.y - this.queenBay.d - 8) * sy));
        }
        for (const b of this.bays) {
          if (bt < b.riseAt - 10) continue;
          const label = b.rise < 1
            ? `${b.tag} · RISING ${Math.round(b.rise * 100)}%`
            : `${b.tag} · ${b.sub}`;
          ctx.fillStyle = b.rise < 1
            ? 'rgba(242, 183, 5, 0.85)'
            : (b.kind === 'anvil' ? 'rgba(217, 68, 68, 0.72)' : (b.tier === 3 ? 'rgba(78, 159, 141, 0.8)' : 'rgba(148, 168, 198, 0.52)'));
          ctx.fillText(label, Math.round(b.x * sx), Math.round((b.y - b.d - 5) * sy));
        }
        if (this.conduitRise >= 1) {
          ctx.fillStyle = CASTE_META.scout.color;
          ctx.fillText(text('INTAKE · 任务输入'), Math.round((this.inConveyor.x + this.inConveyor.w / 2) * sx),
            Math.round((this.inConveyor.y + this.inConveyor.wallH + 10) * sy));
          ctx.fillStyle = 'rgba(246, 180, 118, 0.9)';
          const label = text('REVIEW · 候选审查与检查');
          const rightInset = ctx.measureText(label).width / 2 + 8;
          ctx.fillText(label, Math.min(Math.round(this.pressX * sx), this.viewW - rightInset),
            Math.round((this.outConveyor.y + this.outConveyor.wallH + 8) * sy));
        }
      }
      if (huntTarget && this.huntActive) {
        this._drawHudBadge(ctx, huntTarget.x * sx, (huntTarget.y - HUNT_FORMATION_DEPTH - 21 * this.antScaleY) * sy,
          text('围猎目标'), CASTE_META.army.color);
      }

      // Role and hunt-formation locator brackets
      const hl = this.highlightCaste;
      if (hl !== 'all' && CASTE_META[hl]) {
        const meta = CASTE_META[hl];
        const rx = global.AntSprites.specimenWidth * this.antPixelSize / 2 + 4;
        const ry = global.AntSprites.specimenHeight * this.antPixelSize / 2 + 4;
        if (hl === 'queen' && this.queenRise > 0.3) {
          const q = this.queenBay;
          const lift = Math.round((1 - this.queenRise) * (q.d + q.wallH + 16));
          const qx = q.x * sx, qy = (q.y - q.d / 2 + lift) * sy;
          this._drawHudBracket(ctx, qx, qy, rx * QUEEN_SCALE, ry * QUEEN_SCALE, meta.color);
          this._drawHudBadge(ctx, qx, qy - ry * QUEEN_SCALE - 6, meta.label, meta.color);
        } else {
          let labeled = false;
          for (const ant of this.ants) {
            if (ant.role !== hl) continue;
            const ax = ant.x * sx, ay = (ant.y - ANT_FOOT_OFFSET * this.antScaleY) * sy;
            this._drawHudBracket(ctx, ax, ay, rx, ry, meta.color);
            if (!labeled) {
              this._drawHudBadge(ctx, ax, ay - ry - 6, meta.label, meta.color);
              labeled = true;
            }
          }
        }
      }

      for (const ft of this.floatingTags) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, ft.life / 18);
        this._drawHudBadge(ctx, ft.nx * sx, ft.ny * sy, ft.text, ft.color);
        ctx.restore();
      }
    }

    // =======================================================================
    // Native Pixel Architectural & 2.5D Machine Sub-Renderers (512xH Space)
    // =======================================================================
    _drawBackWallAndTunnels(ctx) {
      const pw = this.pw, wy = this.wallY;

      // Concrete & dark riveted steel subterranean back wall
      ctx.fillStyle = '#0E1420';
      ctx.fillRect(0, 0, pw, wy);
      // Horizontal masonry/steel plate courses
      ctx.fillStyle = '#0A0E17';
      for (let y = 16; y < wy; y += 12) ctx.fillRect(0, y, pw, 1);

      // Baseboard hazard curb + shadow lip at wall-floor junction
      ctx.fillStyle = '#1B263B';
      ctx.fillRect(0, wy - 5, pw, 5);
      ctx.fillStyle = '#06090F';
      ctx.fillRect(0, wy, pw, 2);

      // Horizontal overhead steam/conduit pipes along back wall
      ctx.fillStyle = '#1E2B42';
      ctx.fillRect(0, 22, pw, 3);
      ctx.fillStyle = '#314463';
      ctx.fillRect(0, 22, pw, 1);
      ctx.fillStyle = '#182234';
      ctx.fillRect(0, 30, pw, 2);

      // 2 Large Recessed Exhaust Ventilation Fans in Back Wall (x = 196, x = 316)
      for (const fx of [198, 314]) {
        const fy = 40, r = 11;
        ctx.fillStyle = '#06080E';
        ctx.fillRect(fx - r, fy - r, r * 2, r * 2);
        ctx.strokeStyle = '#25344D';
        ctx.lineWidth = 1;
        ctx.strokeRect(fx - r, fy - r, r * 2, r * 2);
        // Rotating pixel fan blades
        ctx.fillStyle = '#1E2C42';
        if (this.fanStep % 2 === 0) {
          ctx.fillRect(fx - 9, fy - 2, 18, 4);
          ctx.fillRect(fx - 2, fy - 9, 4, 18);
        } else {
          for (let d = -7; d <= 7; d++) {
            ctx.fillRect(fx + d, fy + d - 1, 2, 2);
            ctx.fillRect(fx + d, fy - d - 1, 2, 2);
          }
        }
        ctx.fillStyle = '#384D6E';
        ctx.fillRect(fx - 2, fy - 2, 4, 4);
      }

      // Heavy Vertical Steel Buttress Columns along back wall
      for (const cx of [104, 256, 408]) {
        ctx.fillStyle = '#162032';
        ctx.fillRect(cx - 5, 10, 10, wy - 10);
        ctx.fillStyle = '#283854';
        ctx.fillRect(cx - 5, 10, 2, wy - 10);
        ctx.fillStyle = '#080C14';
        ctx.fillRect(cx + 4, 10, 1, wy - 10);
      }

      // West & East Recessed 3D Armored Blast Tunnel Archways (x = 8..42, x = pw-42..pw-8)
      this._drawWallTunnelArch(ctx, 8, wy - 34, 34, 34, this.westGateOpen);
      this._drawWallTunnelArch(ctx, pw - 42, wy - 34, 34, 34, this.eastGateOpen);
    }

    _drawWallTunnelArch(ctx, x, y, w, h, openRatio) {
      // Heavy 3D armored frame
      ctx.fillStyle = '#1E2B40';
      ctx.fillRect(x - 2, y - 3, w + 4, h + 3);
      ctx.fillStyle = '#3A4F70';
      ctx.fillRect(x - 2, y - 3, w + 4, 2);

      // Caution yellow/black header lintel
      for (let sx = x; sx < x + w; sx += 6) {
        ctx.fillStyle = '#F2B705';
        ctx.fillRect(sx, y - 1, 3, 2);
      }

      // Deep subterranean tunnel interior + molten amber backlight
      ctx.fillStyle = '#04060A';
      ctx.fillRect(x + 3, y + 3, w - 6, h - 3);
      if (openRatio > 0.05) {
        ctx.fillStyle = `rgba(229, 139, 26, ${(0.42 * openRatio).toFixed(2)})`;
        ctx.fillRect(x + 6, y + 8, w - 12, h - 8);
      }

      // Heavy ribbed vertical blast shutter grinding upward
      const shutH = Math.round((h - 3) * (1 - openRatio));
      if (shutH > 0) {
        ctx.fillStyle = '#182336';
        ctx.fillRect(x + 3, y + 3, w - 6, shutH);
        ctx.fillStyle = '#2C3D59';
        for (let ry = y + 6; ry < y + 3 + shutH - 2; ry += 5) {
          ctx.fillRect(x + 5, ry, w - 10, 1);
        }
        ctx.fillStyle = '#F2B705';
        ctx.fillRect(x + 3, y + 2 + shutH, w - 6, 1);
      }

      // Warning beacon above arch
      ctx.fillStyle = openRatio > 0.1 ? '#F2B705' : '#42191C';
      ctx.fillRect(x + Math.floor(w / 2) - 1, y - 6, 3, 3);
    }

    _drawPerspectiveFloor(ctx) {
      const pw = this.pw, ph = this.ph, wy = this.wallY;
      ctx.fillStyle = '#121A28';
      ctx.fillRect(0, wy + 2, pw, ph - wy);

      // Perspective-foreshortened 32x18 cast-iron floor plates
      const tw = 32, th = 18;
      ctx.fillStyle = '#0C121D';
      for (let y = wy + 2; y < ph; y += th) {
        ctx.fillRect(0, y, pw, 1);
      }
      for (let x = 0; x < pw; x += tw) {
        ctx.fillRect(x, wy + 2, 1, ph - wy);
      }

      // Subtle corner rivets on steel plates
      ctx.fillStyle = '#1C283D';
      for (let y = wy + 4; y < ph - 4; y += th) {
        for (let x = 2; x < pw - 4; x += tw) {
          ctx.fillRect(x, y, 1, 1);
          ctx.fillRect(x + tw - 5, y, 1, 1);
        }
      }

      // Painted safety yellow industrial floor perimeter stripe along north walkway
      ctx.fillStyle = 'rgba(242, 183, 5, 0.22)';
      for (let x = 48; x < pw - 48; x += 12) {
        ctx.fillRect(x, wy + 9, 7, 1);
      }
    }

    _drawSubfloorTrenches(ctx, prog) {
      const qx = this.queenBay.x, qy = this.queenBay.y;
      for (const b of this.bays) {
        const ex = Math.round(qx + (b.x - qx) * prog);
        const ey = Math.round(qy + (b.y - qy) * prog);
        ctx.strokeStyle = '#080C14';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = 'rgba(242, 183, 5, 0.32)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(ex, ey); ctx.stroke();
      }
    }

    _drawCentralCraterAndQueen(ctx) {
      const q = this.queenBay;
      const cx = q.x, cy = q.y;

      // 1) Jagged pixelated tectonic cracks + glowing subterranean magma fissures!
      const cracks = [
        [[-8, -2], [-22, -9], [-44, -14], [-62, -21]],
        [[9, -3], [26, -8], [48, -16], [64, -19]],
        [[-10, 4], [-28, 12], [-50, 18], [-66, 25]],
        [[10, 5], [29, 13], [52, 17], [68, 24]],
        [[-3, -8], [-7, -22], [-4, -36]],
        [[4, 8], [9, 24], [6, 38]],
      ];
      const steps = Math.ceil(4 * this.crackProg);
      for (const chain of cracks) {
        ctx.strokeStyle = '#05070C';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        for (let i = 0; i < Math.min(steps, chain.length); i++) {
          ctx.lineTo(cx + chain[i][0], cy + chain[i][1]);
        }
        ctx.stroke();

        ctx.strokeStyle = 'rgba(242, 152, 32, 0.72)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      if (this.breachOpen <= 0.01) return;

      const x = Math.round(cx - q.w / 2);
      const topY = Math.round(cy - q.d);
      const totalH = q.d + q.wallH;
      const openW = Math.round(q.w * this.breachOpen);
      const ox = Math.round(cx - openW / 2);

      // 2) Deep Stepped 3D Subterranean Abyss Shaft + Guide Rails + Rim Slabs!
      ctx.fillStyle = '#04060A';
      ctx.fillRect(ox, topY, openW, totalH);
      // Stepped subterranean concrete rings descending into depth
      if (openW > 14) {
        ctx.fillStyle = '#141A26';
        ctx.fillRect(ox + 2, topY + 1, openW - 4, 6);
        ctx.fillStyle = '#1B1112';
        ctx.fillRect(ox + 6, topY + 7, openW - 12, totalH - 10);
        ctx.fillStyle = '#3B1C12';
        ctx.fillRect(ox + 12, topY + 13, Math.max(0, openW - 24), totalH - 19);
        ctx.fillStyle = 'rgba(235, 136, 24, 0.55)';
        ctx.fillRect(ox + 18, topY + 18, Math.max(0, openW - 36), Math.max(0, totalH - 26));
        // Subterranean vertical steel lift guide rails & rungs
        ctx.fillStyle = '#2B3B54';
        ctx.fillRect(cx - 24, topY + 2, 3, totalH - 4);
        ctx.fillRect(cx + 21, topY + 2, 3, totalH - 4);
        ctx.fillStyle = '#3F5475';
        for (let ry = topY + 6; ry < topY + totalH - 4; ry += 5) {
          ctx.fillRect(cx - 3, ry, 6, 1);
        }
      }

      // Heaved broken concrete/iron slabs pushed outward left & right (with 4px 3D edge!)
      const slabW = 9;
      ctx.fillStyle = '#24324A';
      ctx.fillRect(ox - slabW, topY - 1, slabW, totalH - 2);
      ctx.fillRect(ox + openW, topY - 1, slabW, totalH - 2);
      ctx.fillStyle = '#0D131F'; // 3D slab front thickness
      ctx.fillRect(ox - slabW, topY + totalH - 3, slabW, 4);
      ctx.fillRect(ox + openW, topY + totalH - 3, slabW, 4);
      // Hazard stripes on breach rim
      ctx.fillStyle = '#F2B705';
      for (let sy = topY + 2; sy < topY + totalH - 4; sy += 6) {
        ctx.fillRect(ox - slabW + 2, sy, 3, 3);
        ctx.fillRect(ox + openW + 4, sy, 3, 3);
      }

      // 3) 2.5D Queen Bio-Foundry Altar Extruding Upward on Hydraulic Rams!
      if (this.queenRise > 0.02) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 6, topY - 28, q.w + 12, totalH + 28);
        ctx.clip();

        const lift = Math.round((1 - this.queenRise) * (totalH + 16));
        const dy = topY + lift;

        // Twin toothed steel hydraulic pistons underneath
        if (this.queenRise < 1) {
          ctx.fillStyle = '#5E7494';
          ctx.fillRect(cx - 26, dy + totalH, 6, 22);
          ctx.fillRect(cx + 20, dy + totalH, 6, 22);
          ctx.fillStyle = '#141C2B';
          for (let py = dy + totalH + 2; py < dy + totalH + 20; py += 3) {
            ctx.fillRect(cx - 26, py, 2, 1);
            ctx.fillRect(cx + 24, py, 2, 1);
          }
        }

        // Top Oblique Steel Deck (x, dy, q.w, q.d)
        ctx.fillStyle = '#1E2B40';
        ctx.fillRect(x, dy, q.w, q.d);
        ctx.fillStyle = '#4A6285'; // Top specular bevel
        ctx.fillRect(x, dy, q.w, 1);
        ctx.fillStyle = '#121A29'; // Recessed cradle well
        ctx.fillRect(x + 8, dy + 4, q.w - 16, q.d - 8);

        // 2.5D Front Elevation Wall (x, dy + q.d, q.w, q.wallH) — REAL 3D MASS!
        const wy = dy + q.d;
        ctx.fillStyle = '#0F1624';
        ctx.fillRect(x, wy, q.w, q.wallH);
        ctx.fillStyle = '#2C3D59'; // Front lip highlight
        ctx.fillRect(x, wy, q.w, 1);
        // Vertical armor ribs + glowing molten furnace slit in front wall!
        ctx.fillStyle = '#1B273D';
        for (let rx = x + 6; rx < x + q.w - 4; rx += 12) ctx.fillRect(rx, wy + 2, 3, q.wallH - 4);
        ctx.fillStyle = '#E58B1A';
        ctx.fillRect(cx - 12, wy + 4, 24, 5);
        ctx.fillStyle = '#FFF3D1';
        ctx.fillRect(cx - 7, wy + 5, 14, 2);
        // Hazard yellow corner bumpers on front wall
        ctx.fillStyle = '#F2B705';
        ctx.fillRect(x + 1, wy + q.wallH - 3, 10, 2);
        ctx.fillRect(x + q.w - 11, wy + q.wallH - 3, 10, 2);

        // Bio-Mechanical Amber Gestation Tubes & Brass Boiler Pipes flanking Queen
        ctx.fillStyle = '#283854';
        ctx.fillRect(x + 22, dy + 6, 18, 3);
        ctx.fillRect(x + 22, dy + 23, 18, 3);
        ctx.fillStyle = '#E58B1A';
        ctx.fillRect(x + 25, dy + 7, 10, 1);
        ctx.fillRect(x + 25, dy + 24, 10, 1);

        // Hand-Crafted 11x11 Pixel Gears!
        this._drawPixelGear(ctx, x + 13, dy + 16, 5, this.gearStep);
        this._drawPixelGear(ctx, x + q.w - 13, dy + 16, 5, (this.gearStep + 1) % 2);

        // The queen sits on the central register platform.
        const qFrame = Math.floor(this.tick / 26) % 2;
        global.AntSprites.drawSpecimen(ctx, 'queen', qFrame, cx, dy + q.d / 2,
          this.antScaleX * QUEEN_SCALE, false, false, this.antScaleY * QUEEN_SCALE);

        ctx.restore();
      }
    }

    _draw25DStation(ctx, b) {
      const x = Math.round(b.x - b.w / 2);
      const topY = Math.round(b.y - b.d);
      const totalH = b.d + b.wallH;

      // 1) Recessed Subterranean Silo Pit + Parting Hazard Doors!
      ctx.fillStyle = '#04060A';
      ctx.fillRect(x - 2, topY - 1, b.w + 4, totalH + 2);
      ctx.fillStyle = '#182234';
      ctx.fillRect(x - 2, topY - 1, b.w + 4, 1);

      // Parting yellow/black silo hatch covers before rise completes
      if (b.hatch < 1) {
        const closedW = Math.round((b.w / 2) * (1 - b.hatch));
        ctx.fillStyle = '#1A2436';
        ctx.fillRect(x, topY, closedW, totalH);
        ctx.fillRect(x + b.w - closedW, topY, closedW, totalH);
        ctx.fillStyle = '#F2B705';
        ctx.fillRect(x + closedW - 2, topY, 2, totalH);
        ctx.fillRect(x + b.w - closedW, topY, 2, totalH);
      }

      if (b.rise <= 0.01) return;

      // Ground contact shadow once risen
      if (b.rise > 0.6) {
        ctx.fillStyle = 'rgba(2, 4, 8, 0.65)';
        ctx.fillRect(x - 1, topY + totalH, b.w + 4, 3);
      }

      // 2) Clipped Hydraulic Extrusion out of Silo Shaft!
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 8, topY - 18, b.w + 16, totalH + 18);
      ctx.clip();

      const lift = Math.round((1 - b.rise) * (totalH + 14));
      const dy = topY + lift;
      const wy = dy + b.d;
      const isAnvil = b.kind === 'anvil';

      // Twin toothed steel hydraulic pistons pushing machine up from pit
      if (b.rise < 1) {
        ctx.fillStyle = '#5E7494';
        ctx.fillRect(b.x - 18, dy + totalH, 5, 18);
        ctx.fillRect(b.x + 13, dy + totalH, 5, 18);
      }

      // A) Top Oblique Machining Deck (x, dy, b.w, b.d)
      ctx.fillStyle = isAnvil ? '#23161B' : (b.tier === 3 ? '#1E2D45' : '#192438');
      ctx.fillRect(x, dy, b.w, b.d);
      // Top bevel rim
      ctx.fillStyle = b.upgradeFlash > 0.1
        ? '#F2B705'
        : (b.healGlow > 0.1 ? '#4E9F8D' : (isAnvil ? '#9E3236' : '#465D80'));
      ctx.fillRect(x, dy, b.w, 1);
      ctx.fillRect(x, dy, 1, b.d);
      ctx.fillRect(x + b.w - 1, dy, 1, b.d);

      // Recessed inner machining bed + T-slots
      ctx.fillStyle = isAnvil ? '#140C10' : '#0E1522';
      ctx.fillRect(x + 4, dy + 3, b.w - 8, b.d - 6);
      if (!isAnvil) {
        ctx.fillStyle = '#1B283E';
        for (let gy = dy + 7; gy < dy + b.d - 4; gy += 5) {
          ctx.fillRect(x + 7, gy, b.w - 14, 1);
        }
      } else {
        // ANVIL-04 Crimson Pneumatic Clamping Jaws
        ctx.fillStyle = '#C83A3A';
        ctx.fillRect(x + 5, dy + 4, 6, 4);
        ctx.fillRect(x + b.w - 11, dy + 4, 6, 4);
        ctx.fillRect(x + 5, dy + b.d - 8, 6, 4);
        ctx.fillRect(x + b.w - 11, dy + b.d - 8, 6, 4);
      }

      // Station-Specific 2.5D Details on Deck
      if (b.kind === 'kiln') {
        // Twin copper-teal self-heal pressure tanks on left side of deck
        ctx.fillStyle = '#2F6B5F';
        ctx.fillRect(x + 5, dy + 2, 7, 12);
        ctx.fillRect(x + 14, dy + 2, 7, 12);
        ctx.fillStyle = '#7CE0CC';
        ctx.fillRect(x + 7, dy + 3, 2, 3);
        ctx.fillRect(x + 16, dy + 3, 2, 3);
      }

      // MK-III Side Pixel Gear + Capacitor Bank
      if (!isAnvil && b.tier === 3) {
        this._drawPixelGear(ctx, x - 3, dy + 12, 5, this.gearStep, '#4E9F8D');
      }

      // B) 2.5D Front Elevation Wall (x, wy, b.w, b.wallH) — Heavy Industrial Mass!
      ctx.fillStyle = isAnvil ? '#140D11' : '#0D131F';
      ctx.fillRect(x, wy, b.w, b.wallH);
      ctx.fillStyle = isAnvil ? '#6E2226' : '#2E405E';
      ctx.fillRect(x, wy, b.w, 1);

      // Front wall vents, control panel oscilloscope & tier pips!
      ctx.fillStyle = '#182336';
      ctx.fillRect(x + 4, wy + 3, 18, b.wallH - 6);
      // Glowing status LEDs on front wall!
      if (isAnvil) {
        ctx.fillStyle = '#D94444';
        ctx.fillRect(x + 7, wy + 5, 12, 3);
      } else {
        for (let t = 0; t < 3; t++) {
          ctx.fillStyle = t < b.tier ? (b.tier === 3 ? '#4E9F8D' : '#F2B705') : '#1E2B40';
          ctx.fillRect(x + 6 + t * 5, wy + 5, 3, 3);
        }
        // glowing mini furnace / louver on right half of front wall
        ctx.fillStyle = b.kind === 'cnc' ? '#E58B1A' : '#314666';
        ctx.fillRect(x + b.w - 20, wy + 4, 14, 4);
      }

      // Bottom bolted flange hazard ticks
      ctx.fillStyle = isAnvil ? '#C83A3A' : '#F2B705';
      ctx.fillRect(x + 1, wy + b.wallH - 2, 6, 1);
      ctx.fillRect(x + b.w - 7, wy + b.wallH - 2, 6, 1);

      // Workpiece sitting on top deck
      const wp = this.workpieces.find((w) => !w.isHeavy && w.bayIdx === this.bays.indexOf(b));
      if (wp) this._drawPixelWorkpiece(ctx, wp);

      // Articulated Pixel Micro-Arms (1 -> 2 -> 3 with MK-I..III!)
      if (!isAnvil) {
        for (let a = 0; a < b.tier; a++) {
          const swing = Math.sin(b.armPh + a * 2.1) * 0.55;
          const ax = a === 0 ? x + 10 : (a === 1 ? x + b.w - 10 : x + Math.round(b.w / 2));
          const ay = a === 2 ? dy + 2 : dy + 4;
          const tx = Math.round(ax + Math.sin(swing) * 8);
          const ty = Math.round(ay + 7 + Math.cos(swing) * 3);
          ctx.fillStyle = '#5E7494';
          ctx.fillRect(ax - 2, ay - 2, 4, 4);
          ctx.strokeStyle = '#9BB0CC';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(tx, ty); ctx.stroke();
          ctx.fillStyle = '#F2B705';
          ctx.fillRect(tx - 1, ty - 1, 2, 2);
        }
      }

      // MK-II / MK-III Overhead 2.5D Sliding Gantry Bridge!
      if (b.tier >= 2 || isAnvil) {
        const gx = Math.round(x + 8 + b.gantryX * (b.w - 16));
        // Gantry side uprights + crossbeam
        ctx.fillStyle = '#2B3D59';
        ctx.fillRect(gx - 2, dy - 5, 4, b.d + 5);
        ctx.fillStyle = isAnvil ? '#D94444' : '#F2B705';
        ctx.fillRect(gx - 3, dy + Math.round(b.d * 0.45) - 3, 6, 5);
      }

      ctx.restore();
    }

    _draw25DConveyor(ctx, c, isDelivery, rise) {
      const w = Math.round(c.w * rise);
      if (w < 4) return;
      const x = c.x, topY = c.y - c.d, d = c.d, wh = c.wallH;

      // Ground shadow + support legs
      ctx.fillStyle = 'rgba(2, 4, 8, 0.6)';
      ctx.fillRect(x, c.y + wh, w, 2);
      ctx.fillStyle = '#141C2B';
      for (let lx = x + 10; lx < x + w - 8; lx += 28) {
        ctx.fillRect(lx, c.y + wh - 1, 4, 4);
      }

      // Top roller bed
      ctx.fillStyle = '#0B101A';
      ctx.fillRect(x, topY, w, d);
      ctx.fillStyle = '#3B4F70';
      ctx.fillRect(x, topY, w, 2);
      ctx.fillRect(x, topY + d - 2, w, 2);

      for (let rx = (this.rollerOff % 6); rx < w - 3; rx += 6) {
        ctx.fillStyle = '#24334A';
        ctx.fillRect(x + rx, topY + 2, 3, d - 4);
        ctx.fillStyle = '#4A6285';
        ctx.fillRect(x + rx, topY + 2, 1, d - 4);
      }

      // 2.5D Front Steel Side-Skirt Wall
      ctx.fillStyle = '#121B2B';
      ctx.fillRect(x, c.y, w, wh);
      ctx.fillStyle = '#283854';
      for (let rx = x + 6; rx < x + w - 4; rx += 10) ctx.fillRect(rx, c.y + 2, 2, 2);

      // Belt items
      if (rise >= 0.95) {
        if (!isDelivery) {
          for (const it of this.inBelt) {
            ctx.drawImage(SPR.ingot, Math.round(it.x - 4), topY + 4);
          }
        } else {
          for (const cr of this.outBelt) {
            const img = cr.tier >= 3 ? SPR.prodT3 : (cr.tier === 2 ? SPR.prodT2 : SPR.prodT1);
            ctx.drawImage(img, Math.round(cr.x - Math.floor(img.width / 2)), topY + 3);
          }
          // 2.5D Armored Export Chute Housing at right end of Delivery belt
          const gx = x + c.w - 6;
          ctx.fillStyle = '#1E2B42';
          ctx.fillRect(gx, topY - 6, 10, d + wh + 6);
          ctx.fillStyle = '#05070C';
          ctx.fillRect(gx + 1, topY + 1, 5, d - 2);
          ctx.fillStyle = this.chutePulse > 0.1 ? '#4E9F8D' : '#F2B705';
          ctx.fillRect(gx + 7, topY - 4, 2, 3);
        }
      }
    }

    _draw25DVerifyPress(ctx, rise) {
      if (rise < 0.2) return;
      const px = this.pressX;
      const by = this.outConveyor.y;
      const drop = Math.round(Math.sin(this.pressAnim * Math.PI) * 6);

      // Back column
      ctx.fillStyle = '#1B273D';
      ctx.fillRect(px - 10, by - 30, 4, 20);
      ctx.fillRect(px + 6, by - 30, 4, 20);

      // Stamping ram + anvil head
      ctx.fillStyle = '#7D91AE';
      ctx.fillRect(px - 2, by - 24, 4, 8 + drop);
      ctx.fillStyle = this.pressAnim > 0.2 ? '#4E9F8D' : '#F2B705';
      ctx.fillRect(px - 7, by - 16 + drop, 14, 3);

      // Heavy 2.5D upper crosshead arch
      ctx.fillStyle = '#263652';
      ctx.fillRect(px - 12, by - 35, 24, 7);
      ctx.fillStyle = '#4A6285';
      ctx.fillRect(px - 12, by - 35, 24, 1);
      ctx.fillStyle = this.factoryTier >= 3 ? '#4E9F8D' : '#F2B705';
      ctx.fillRect(px - 8, by - 33, 6, 2);

      // Front column straddling front of conveyor!
      ctx.fillStyle = '#162032';
      ctx.fillRect(px - 10, by - 12, 4, 20);
      ctx.fillRect(px + 6, by - 12, 4, 20);
    }

    _drawPixelRobotArm(ctx, arm) {
      const s = arm.rise;
      const a1 = arm.curAng;
      const jx = Math.round(arm.x + Math.cos(a1) * 11 * s);
      const jy = Math.round(arm.y + Math.sin(a1) * 9 * s);
      const tx = Math.round(jx + Math.cos(a1 + 0.4) * 9 * s);
      const ty = Math.round(jy + Math.sin(a1 + 0.4) * 8 * s);

      // 2.5D Pedestal Base (top + front face)
      ctx.fillStyle = '#263652';
      ctx.fillRect(arm.x - 4, arm.y - 3, 9, 5);
      ctx.fillStyle = '#0F1624';
      ctx.fillRect(arm.x - 4, arm.y + 2, 9, 4);
      ctx.fillStyle = '#F2B705';
      ctx.fillRect(arm.x - 1, arm.y - 2, 3, 3);

      // Crisp pixel arm booms
      ctx.strokeStyle = '#05070C';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(arm.x, arm.y); ctx.lineTo(jx, jy); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.strokeStyle = '#9BB0CC';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(arm.x, arm.y); ctx.lineTo(jx, jy); ctx.lineTo(tx, ty); ctx.stroke();

      ctx.fillStyle = '#F2B705';
      ctx.fillRect(jx - 1, jy - 1, 3, 3);
      ctx.fillStyle = '#EBF0F7';
      ctx.fillRect(tx - 2, ty - 1, 1, 3);
      ctx.fillRect(tx + 1, ty - 1, 1, 3);

      if (arm.holdItem === 'ingot') ctx.drawImage(SPR.ingot, tx - 4, ty - 3);
      else if (arm.holdItem === 'capsule') ctx.drawImage(SPR.capsule, tx - 3, ty - 2);
      else if (typeof arm.holdItem === 'number') {
        const img = arm.holdItem >= 3 ? SPR.prodT3 : (arm.holdItem === 2 ? SPR.prodT2 : SPR.prodT1);
        ctx.drawImage(img, tx - 4, ty - 3);
      }
    }

    _drawHuntZone(ctx, target) {
      ctx.save();
      ctx.lineWidth = this.huntActive ? 1.5 : 1;
      ctx.strokeStyle = target.brokenAt === undefined
        ? `${CASTE_META.army.color}${this.huntActive ? 'C0' : '45'}`
        : '#E58B1A70';
      if (!this.huntActive || target.attackAt === undefined) ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.ellipse(target.x, target.y, this._huntRadius(), HUNT_FORMATION_DEPTH, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    _queueHuntDebris(ctx, target, age, renderables) {
      const t = Math.min(1, (age - HUNT_CRACK_TICKS) / HUNT_DEBRIS_TICKS);
      const spread = 1 - (1 - t) * (1 - t);
      const alpha = Math.min(1, (HUNT_REPLACE_TICKS - age) / 24);
      for (const shard of HUNT_SHARDS) {
        const x = Math.round(target.x + shard.x + shard.dx * spread);
        const floor = target.y + shard.y + shard.dy * spread + 4;
        const y = Math.round(floor - Math.sin(t * Math.PI) * shard.lift);
        renderables.push({
          y: floor,
          fn: () => {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = PAL.K;
            ctx.fillRect(x - 1, y + 1, shard.w + 2, shard.h);
            ctx.fillStyle = t < 1 ? PAL.O : PAL.R;
            ctx.fillRect(x, y, shard.w, shard.h - 1);
            ctx.fillStyle = PAL.D;
            ctx.fillRect(x, y + shard.h - 1, shard.w, 2);
            ctx.fillStyle = t < 1 ? '#FFE1A1' : PAL.O;
            ctx.fillRect(x + 1, y, shard.w - 2, 1);
            ctx.restore();
          },
        });
      }
    }

    _drawHuntEmissives(ctx, target) {
      const x = Math.round(target.x), y = Math.round(target.y);
      if (this.huntActive) {
        const fill = Math.ceil(20 * target.hp / target.maxHp);
        ctx.fillStyle = PAL.K;
        ctx.fillRect(x - 11, y + 7, 22, 4);
        ctx.fillStyle = PAL.D;
        ctx.fillRect(x - 10, y + 8, 20, 2);
        ctx.fillStyle = target.hp < target.maxHp / 3 ? PAL.R : PAL.Y;
        ctx.fillRect(x - 10, y + 8, fill, 2);
      }
      const hitAge = this.tick - (target.hitAt ?? -Infinity);
      if (target.brokenAt === undefined && hitAge < 6) {
        ctx.fillStyle = PAL.W;
        ctx.fillRect(x - 3, y - 3, 6, 2);
        ctx.fillRect(x + 5, y + 1, 4, 1);
      }
      const burstAge = this.tick - (target.brokenAt ?? -Infinity) - HUNT_CRACK_TICKS;
      if (burstAge < 0 || burstAge >= HUNT_BLAST_TICKS) return;

      // Draw the pressure wave after the lightmap so it stays visible in the shadow.
      const fade = 1 - burstAge / HUNT_BLAST_TICKS;
      const radius = Math.round(10 + 48 * (1 - fade * fade));
      ctx.save();
      ctx.globalAlpha = Math.min(1, fade * 1.45);
      ctx.strokeStyle = '#FFB956';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(x, y, radius, radius * 0.36, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      for (const [i, slot] of HUNT_SLOTS.entries()) {
        const travel = radius * (i % 2 === 0 ? 0.85 : 1.12);
        const flareX = Math.round(x + slot.x * travel);
        const flareY = Math.round(y + slot.y * travel * 0.38 - fade * (4 + i % 3 * 3));
        ctx.fillStyle = '#FF8B36';
        ctx.fillRect(flareX - 3, flareY - 1, 6, 3);
        ctx.fillStyle = '#FFF0BD';
        ctx.fillRect(flareX - 1, flareY - 1, 3, 1);
      }

      if (burstAge < 14) {
        ctx.globalAlpha = 1 - burstAge / 14;
        ctx.fillStyle = '#FF8B36';
        ctx.fillRect(x - 14, y - 4, 28, 8);
        ctx.fillRect(x - 7, y - 10, 14, 18);
        ctx.fillStyle = '#FFF0BD';
        ctx.fillRect(x - 9, y - 2, 18, 5);
        ctx.fillRect(x - 3, y - 6, 6, 12);
      }
      ctx.restore();
    }

    _drawPixelWorkpiece(ctx, wp) {
      const assembling = Math.min(1, (this.tick - (wp.appearedAt ?? -Infinity) + 4) / HUNT_ASSEMBLE_TICKS);
      const x = Math.round(wp.x), y = Math.round(wp.y + (1 - assembling) * 4);
      const r = Math.max(0.35, wp.hp / wp.maxHp);
      const w = Math.max(5, Math.round((wp.isHeavy ? 20 : 12) * (0.6 + r * 0.4) * assembling));
      const h = Math.max(4, Math.round((wp.isHeavy ? 12 : 7) * (0.6 + r * 0.4) * assembling));
      const x0 = x - Math.floor(w / 2), y0 = y - Math.floor(h / 2);
      // 2.5D top + front block!
      const hit = wp.isHeavy && this.tick - (wp.hitAt ?? -Infinity) < 6;
      ctx.fillStyle = wp.isHeavy ? (hit ? PAL.R : '#9E2B2F') : '#4A6285';
      ctx.fillRect(x0, y0, w, h - 3);
      ctx.fillStyle = wp.isHeavy ? '#4A1216' : '#1E2B40';
      ctx.fillRect(x0, y0 + h - 3, w, 3);
      ctx.fillStyle = wp.isHeavy ? '#F2B705' : '#9BB0CC';
      ctx.fillRect(x0 + 2, y - 1, w - 4, 1);
      if (!wp.isHeavy || r > 0.75) return;
      ctx.fillStyle = PAL.K;
      ctx.fillRect(x - 3, y0, 2, 3);
      ctx.fillRect(x - 2, y0 + 2, 3, 2);
      ctx.fillRect(x, y0 + 3, 2, 4);
      if (r > 0.45) return;
      ctx.fillRect(x + 3, y0 + 2, 3, 2);
      ctx.fillRect(x + 5, y0 + 1, 2, 2);
      ctx.fillRect(x - 5, y0 + h - 3, 3, 2);
    }

    _drawPixelAnt(ctx, ant) {
      const hl = this.highlightCaste;
      ctx.save();
      if (hl !== 'all' && hl !== ant.role) ctx.globalAlpha = 0.25;

      // Ground contact shadow
      ctx.fillStyle = 'rgba(2, 4, 8, 0.65)';
      const shadowWidth = Math.round(16 * this.antScaleX);
      ctx.fillRect(Math.round(ant.x - shadowWidth / 2), Math.round(ant.y), shadowWidth, 2);

      const directionX = Math.cos(ant.angle);
      if (hl === ant.role || this.xrayMode) {
        const directionY = Math.sin(ant.angle) * 0.75;
        const tipX = ant.x + directionX * 12;
        const tipY = ant.y + directionY * 12;
        ctx.strokeStyle = CASTE_META[ant.role].color;
        ctx.beginPath();
        ctx.moveTo(Math.round(tipX - directionX * 5 - directionY * 3), Math.round(tipY - directionY * 5 + directionX * 3));
        ctx.lineTo(Math.round(tipX), Math.round(tipY));
        ctx.lineTo(Math.round(tipX - directionX * 5 + directionY * 3), Math.round(tipY - directionY * 5 - directionX * 3));
        ctx.stroke();
      }
      const centerY = ant.y - ANT_FOOT_OFFSET * this.antScaleY;
      global.AntSprites.drawSpecimen(ctx, ant.role, ant.frame, ant.x, centerY, this.antScaleX,
        directionX < 0, false, this.antScaleY);
      if (ant.role === 'worker' && ant.carrying) {
        const width = Math.max(4, Math.round(5 * this.antScaleX));
        const height = Math.max(3, Math.round(4 * this.antScaleY));
        const x = Math.round(ant.x - width / 2);
        const y = Math.round(centerY - 6 * this.antScaleY);
        ctx.fillStyle = '#351D26';
        ctx.fillRect(x, y, width, height);
        ctx.fillStyle = ant.carryTier >= 3 ? '#FFE6AB' : '#C6DBE1';
        ctx.fillRect(x + 1, y + 1, width - 2, height - 2);
      }
      ctx.restore();
    }

    _drawPixelGear(ctx, cx, cy, _r, step) {
      const g = step % 2 === 0 ? SPR.gearA : SPR.gearB;
      ctx.drawImage(g, Math.round(cx - 5), Math.round(cy - 5));
    }

    _drawPixelCeilingAndLamps(ctx) {
      const pw = this.pw;
      // Foreground Dark Steel Ceiling Girder Silhouette (y = 0..10)
      ctx.fillStyle = '#04060A';
      ctx.fillRect(0, 0, pw, 9);
      ctx.fillStyle = '#141D2D';
      ctx.fillRect(0, 9, pw, 2);
      ctx.fillStyle = '#24344F';
      for (let x = 8; x < pw; x += 24) ctx.fillRect(x, 4, 2, 4);

      // 5 Pixel-Art High-Bay Bell Reflector Lamps (Visibly Sloped When Broken!)
      for (const l of this.lamps) {
        const sway = Math.sin(l.swingPh) * (l.broken ? 0.095 : 0.015);
        const ang = l.tilt + sway;
        const power = l.lit * l.flicker;
        const bx = Math.round(l.x + Math.sin(ang) * 8);
        const by = l.cord + 8;

        // Left & Right suspension chains (one SNAPPED on broken lamps!)
        ctx.fillStyle = '#384C6B';
        const steps = 6;
        if (l.broken && l.tilt < 0) {
          // Right chain snapped -> hangs by left chain, tilted down-right!
          for (let s = 0; s <= steps; s++) {
            ctx.fillRect(Math.round(l.x - 3 + ((bx - 3 - (l.x - 3)) * s) / steps), Math.round(10 + ((by - 5 - 10) * s) / steps), 1, 2);
          }
          ctx.fillRect(l.x + 4, 10, 1, 3);
          ctx.fillRect(l.x + 5, 14, 1, 3);
          // Sparking loose live wire
          ctx.fillStyle = '#8E5A2B';
          ctx.fillRect(bx + 5, by - 5, 1, 4);
        } else if (l.broken && l.tilt > 0) {
          // Left chain snapped -> hangs by right chain, tilted down-left!
          for (let s = 0; s <= steps; s++) {
            ctx.fillRect(Math.round(l.x + 3 + ((bx + 3 - (l.x + 3)) * s) / steps), Math.round(10 + ((by - 5 - 10) * s) / steps), 1, 2);
          }
          ctx.fillRect(l.x - 4, 10, 1, 3);
          ctx.fillRect(l.x - 5, 14, 1, 3);
          ctx.fillStyle = '#8E5A2B';
          ctx.fillRect(bx - 5, by - 5, 1, 4);
        } else {
          for (let s = 0; s <= steps; s++) {
            const cy = Math.round(10 + ((by - 4 - 10) * s) / steps);
            ctx.fillRect(l.x - 3, cy, 1, 2);
            ctx.fillRect(l.x + 3, cy, 1, 2);
          }
        }

        // Pixel-sloped Bell Reflector Hood: perpendicular to exact light ray angle!
        // Note: ray goes along (-tan(ang), +1), so reflector rim slope dy/dx = +tan(ang)
        const slope = Math.tan(ang);
        ctx.fillStyle = '#1C293E';
        ctx.fillRect(bx - 3, by - 4, 7, 3);
        for (let dx = -7; dx <= 7; dx++) {
          const ry = by - 1 + Math.round(dx * slope);
          ctx.fillStyle = dx < -2 ? '#4E678C' : '#2D405E';
          ctx.fillRect(bx + dx, ry, 1, 3);
          if (Math.abs(dx) <= 4) {
            ctx.fillStyle = power > 0.08 ? (power > 0.5 ? '#FFF8E1' : '#D98A2B') : '#0A0E17';
            ctx.fillRect(bx + dx, ry + 3, 1, 2);
          }
        }
      }
    }

    _drawHudBracket(ctx, cx, cy, rx, ry, color) {
      const x1 = Math.round(cx - rx), y1 = Math.round(cy - ry);
      const x2 = Math.round(cx + rx), y2 = Math.round(cy + ry);
      const L = 6;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1 + L); ctx.lineTo(x1, y1); ctx.lineTo(x1 + L, y1);
      ctx.moveTo(x2 - L, y1); ctx.lineTo(x2, y1); ctx.lineTo(x2, y1 + L);
      ctx.moveTo(x1, y2 - L); ctx.lineTo(x1, y2); ctx.lineTo(x1 + L, y2);
      ctx.moveTo(x2 - L, y2); ctx.lineTo(x2, y2); ctx.lineTo(x2, y2 - L);
      ctx.stroke();
    }

    _drawHudBadge(ctx, cx, cy, text, color) {
      ctx.save();
      ctx.font = '700 10px "JetBrains Mono", "Microsoft YaHei", monospace';
      const tw = Math.ceil(ctx.measureText(text).width) + 12;
      const inset = tw / 2 + 4;
      const fx = Math.round(Math.max(inset, Math.min(this.viewW - inset, cx)));
      const fy = Math.round(cy);
      ctx.fillStyle = 'rgba(7, 10, 16, 0.94)';
      ctx.fillRect(fx - tw / 2, fy - 10, tw, 14);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.strokeRect(fx - tw / 2, fy - 10, tw, 14);
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.fillText(text, fx, fy);
      ctx.restore();
    }
  }

  global.SplashSwarmStage = SplashSwarmStage;
})(window);

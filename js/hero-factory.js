/**
 * ant — Fullscreen Splash Live Swarm Factory (Zed Midnight Blue-Black + Specular Glow)
 * Renders an expansive, living bio-mech ant colony factory on deep slate blue-black
 * with subtle radial spotlighting, dual stepping conveyors, Queen brood core, and
 * full stigmergy collaboration. Clicking the project title smoothly dismisses this stage
 * to reveal the formal Overview page.
 */
(function (global) {
  'use strict';

  const TASK_LABELS = [
    'AUTH.TS', 'RACE-409', 'AST-REF', 'SQL-SEC',
    'MEM-FIX', 'DIFF-88', 'HOOK-IO', 'API-V3',
    'CI-PIPE', 'LOCK-02', 'TYPE-GEN', 'CACHE-GC'
  ];

  class HeroFactory {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};

      this.width = 1440;
      this.height = 840;
      this.cellSize = 10;
      this.grid = new global.PheromoneGrid(144, 84, this.cellSize);

      this.ants = [];
      this.tasks = [];
      this.beltItemsIn = [];
      this.beltItemsOut = [];
      this.particles = [];
      this.pylons = [];
      this.ripples = [];

      this.xrayMode = false;
      this.huntTimer = 0;
      this.conveyorOffset = 0;
      this.pressAnim = 0;
      this.queenPulse = 0;

      this.stats = { merged: 42, activeAnts: 0, entropy: 0, mode: 'FORAGING' };
      this.pointer = { down: false, x: 0, y: 0, hover: false };
      this.tick = 0;
      this.visible = true;
      this.paused = false;

      this._resize();
      this._initColony();
      this._bindEvents();
    }

    _resize() {
      if (!this.canvas.parentElement) return;
      const rect = this.canvas.parentElement.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(360, Math.floor(rect.width));
      const h = Math.max(380, Math.floor(rect.height));
      this.width = w;
      this.height = h;
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = false;

      this.grid.resize(Math.ceil(w / this.cellSize), Math.ceil(h / this.cellSize), this.cellSize);

      this.inBelt = { x: 0, y: Math.round(h * 0.56), w: Math.round(w * 0.16), h: 38 };
      this.outBelt = { x: Math.round(w * 0.83), y: Math.round(h * 0.52), w: Math.round(w * 0.17), h: 38 };
      this.queenPos = { x: Math.round(w * 0.14), y: Math.round(h * 0.24) };
      this.pressX = Math.round(w * 0.91);
    }

    refreshSize() { this._resize(); }

    _initColony() {
      this.ants = [];
      this.tasks = [];
      this.pylons = [];
      this.beltItemsIn = [];
      this.beltItemsOut = [];

      // Distribute tasks generously across the expansive floor
      this._spawnTask(this.width * 0.36, this.height * 0.28, false, 'AST-REF');
      this._spawnTask(this.width * 0.64, this.height * 0.25, false, 'CI-PIPE');
      this._spawnTask(this.width * 0.66, this.height * 0.72, false, 'AUTH.TS');
      this._spawnTask(this.width * 0.34, this.height * 0.72, false, 'MEM-FIX');
      this._spawnTask(this.width * 0.52, this.height * 0.62, false, 'LOCK-02');

      this.beltItemsIn.push({ x: 18, label: 'DIFF-88', isBug: false });

      // Rich bustling swarm (26 units)
      for (let i = 0; i < 5; i++) this._spawnAnt('scout');
      for (let i = 0; i < 14; i++) this._spawnAnt('worker');
      for (let i = 0; i < 4; i++) this._spawnAnt('soldier');
      for (let i = 0; i < 3; i++) this._spawnAnt('nurse');
    }

    _spawnAnt(role, x, y) {
      const px = x !== undefined ? x : this.width * (0.24 + Math.random() * 0.52);
      const py = y !== undefined ? y : this.height * (0.16 + Math.random() * 0.68);
      const angle = Math.random() * Math.PI * 2;
      const speeds = { scout: 2.2, worker: 1.5, soldier: 1.6, nurse: 1.7 };

      this.ants.push({
        role,
        x: Math.max(48, Math.min(this.width - 48, px)),
        y: Math.max(48, Math.min(this.height - 48, py)),
        angle,
        speed: speeds[role] || 1.5,
        carrying: false,
        overheated: false,
        heatTimer: 0,
        workCooldown: 0,
        scanTimer: Math.floor(Math.random() * 60),
        frame: Math.floor(Math.random() * 2),
        facingLeft: Math.cos(angle) < 0,
      });
    }

    _spawnTask(x, y, isBoss, label) {
      const id = 't_' + Math.random().toString(36).slice(2, 7);
      const safeX = Math.max(this.inBelt.w + 48, Math.min(this.outBelt.x - 48, x));
      const safeY = Math.max(76, Math.min(this.height - 86, y));
      const hp = isBoss ? 22 : 8;
      const task = {
        id, x: safeX, y: safeY, hp, maxHp: hp,
        isBoss: !!isBoss, scanned: false,
        label: label || TASK_LABELS[Math.floor(Math.random() * TASK_LABELS.length)],
        pulse: 0,
      };
      this.tasks.push(task);

      this.ripples.push({
        x: safeX, y: safeY, r: 4,
        maxR: isBoss ? 92 : 46,
        color: isBoss ? '#FF3B5C' : '#38BDF8',
        alpha: 0.85,
      });

      this.grid.depositWorld(safeX, safeY, isBoss ? 'alert' : 'work', isBoss ? 0.95 : 0.6, isBoss ? 4 : 2);
      return task;
    }

    dropBugBoss() {
      const cx = this.width * (0.38 + Math.random() * 0.28);
      const cy = this.height * (0.28 + Math.random() * 0.44);
      this._spawnTask(cx, cy, true, 'RACE-BUG #' + (100 + Math.floor(Math.random() * 899)));
      this.triggerHunt(320);
    }

    triggerHunt(duration = 300) {
      this.huntTimer = Math.max(this.huntTimer, duration);
      if (this.tasks.length === 0) {
        this._spawnTask(this.width * 0.52, this.height * 0.54, true, 'MONOLITH-PATCH');
      }
      for (const t of this.tasks) {
        this.grid.depositWorld(t.x, t.y, 'alert', 0.95, 4);
        this.grid.depositWorld(t.x, t.y, 'work', 0.9, 3);
      }
    }

    injectFault() {
      const candidates = this.ants.filter((a) => a.role === 'worker' && !a.overheated);
      for (let i = 0; i < Math.min(2, candidates.length); i++) {
        candidates[i].overheated = true;
        candidates[i].heatTimer = 360;
        this.ripples.push({ x: candidates[i].x, y: candidates[i].y, r: 4, maxR: 48, color: '#FF3B5C', alpha: 0.85 });
      }
    }

    toggleXray() {
      this.xrayMode = !this.xrayMode;
      return this.xrayMode;
    }

    spawnFromQueen() {
      if (this.ants.length >= 38) return;
      this.queenPulse = 1;
      const roles = ['worker', 'worker', 'scout', 'soldier', 'nurse'];
      this._spawnAnt(roles[Math.floor(Math.random() * roles.length)], this.queenPos.x + 68, this.queenPos.y + 16);
      this.ripples.push({ x: this.queenPos.x + 28, y: this.queenPos.y + 8, r: 6, maxR: 64, color: '#FF922B', alpha: 0.9 });
    }

    _bindEvents() {
      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
          x: ((clientX - rect.left) / rect.width) * this.width,
          y: ((clientY - rect.top) / rect.height) * this.height,
        };
      };

      const onDown = (e) => {
        const p = getPos(e);
        this.pointer.down = true;
        this.pointer.x = p.x;
        this.pointer.y = p.y;
        if (Math.hypot(p.x - this.queenPos.x, p.y - this.queenPos.y) < 58) {
          this.spawnFromQueen();
          return;
        }
        this.grid.depositWorld(p.x, p.y, 'work', 0.95, 3);
        this.ripples.push({ x: p.x, y: p.y, r: 3, maxR: 40, color: '#FF922B', alpha: 0.85 });
      };

      const onMove = (e) => {
        const p = getPos(e);
        this.pointer.x = p.x;
        this.pointer.y = p.y;
        this.pointer.hover = true;
        if (this.pointer.down) this.grid.depositWorld(p.x, p.y, 'work', 0.72, 2);
      };

      const onUp = () => { this.pointer.down = false; };
      const onDblClick = (e) => {
        const p = getPos(e);
        if (p.x > this.inBelt.w + 20 && p.x < this.outBelt.x - 20) this._spawnTask(p.x, p.y, false);
      };

      this.canvas.addEventListener('mousedown', onDown);
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      this.canvas.addEventListener('mouseleave', () => { this.pointer.hover = false; });
      this.canvas.addEventListener('dblclick', onDblClick);
      this.canvas.addEventListener('touchstart', (e) => { onDown(e); }, { passive: true });
      this.canvas.addEventListener('touchmove', (e) => { onMove(e); }, { passive: true });
      this.canvas.addEventListener('touchend', onUp);
      window.addEventListener('resize', () => this._resize());
    }

    _spawnSpark(x, y, color, count = 4, type = 'spark') {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.6 + Math.random() * 1.6;
        this.particles.push({
          x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - (type === 'smoke' ? 0.8 : 0.25),
          life: 18 + Math.floor(Math.random() * 14), maxLife: 32, color, size: type === 'smoke' ? 3 : 2, type,
        });
      }
    }

    update() {
      if (!this.visible || this.paused) return;
      this.tick++;

      if (this.tick % 2 === 0) this.conveyorOffset = (this.conveyorOffset + 2) % 16;
      if (this.huntTimer > 0) this.huntTimer--;
      if (this.queenPulse > 0) this.queenPulse = Math.max(0, this.queenPulse - 0.03);
      if (this.pressAnim > 0) this.pressAnim = Math.max(0, this.pressAnim - 0.055);
      if (this.tick % 2 === 0) this.grid.step(this.huntTimer > 0 ? 0.99 : 0.986);

      if (this.tick % 135 === 0 && this.tasks.length < 6 && this.beltItemsIn.length < 2) {
        this.beltItemsIn.push({
          x: -14,
          label: TASK_LABELS[Math.floor(Math.random() * TASK_LABELS.length)],
          isBug: Math.random() < 0.2,
        });
      }

      for (let i = this.beltItemsIn.length - 1; i >= 0; i--) {
        const item = this.beltItemsIn[i];
        item.x += 0.9;
        if (item.x >= this.inBelt.w - 4) {
          const dropX = this.inBelt.w + 60 + Math.random() * Math.max(80, this.outBelt.x - this.inBelt.w - 150);
          const dropY = 85 + Math.random() * (this.height - 175);
          this._spawnTask(dropX, dropY, item.isBug, item.label);
          this.beltItemsIn.splice(i, 1);
        }
      }

      for (let i = this.beltItemsOut.length - 1; i >= 0; i--) {
        const tile = this.beltItemsOut[i];
        tile.x += 1.25;
        if (!tile.stamped && tile.x >= this.pressX - 4) {
          tile.stamped = true;
          this.pressAnim = 1;
          this.stats.merged++;
          this._spawnSpark(this.pressX, this.outBelt.y + 18, '#38BDF8', 6, 'spark');
          this.particles.push({
            x: this.pressX, y: this.outBelt.y - 12, vx: 0, vy: -0.45, life: 40, maxLife: 40,
            color: '#34D399', type: 'text', text: 'VERIFIED',
          });
        }
        if (tile.x > this.width + 24) this.beltItemsOut.splice(i, 1);
      }

      if (this.tick % 440 === 0) {
        const w = this.ants.find((a) => a.role === 'worker' && !a.overheated);
        if (w) { w.overheated = true; w.heatTimer = 320; }
      }

      for (const t of this.tasks) {
        t.pulse += 0.07;
        if (t.isBoss && this.tick % 28 === 0) this.grid.depositWorld(t.x, t.y, 'alert', 0.65, 3);
        else if (t.scanned && this.tick % 36 === 0) this.grid.depositWorld(t.x, t.y, 'work', 0.45, 2);
      }

      for (let i = this.pylons.length - 1; i >= 0; i--) {
        this.pylons[i].life--;
        if (this.pylons[i].life <= 0) this.pylons.splice(i, 1);
      }

      const isHunt = this.huntTimer > 0;
      const outEntryX = this.outBelt.x + 12;
      const outEntryY = this.outBelt.y + 19;

      for (const ant of this.ants) {
        if (this.tick % (isHunt ? 5 : 7) === 0) ant.frame = (ant.frame + 1) % 2;
        if (ant.workCooldown > 0) ant.workCooldown--;

        if (ant.overheated) {
          ant.heatTimer--;
          if (this.tick % 12 === 0) {
            this._spawnSpark(ant.x, ant.y - 10, '#FF3B5C', 1, 'smoke');
            this.grid.depositWorld(ant.x, ant.y, 'alert', 0.35, 1);
          }
          if (ant.heatTimer <= 0) ant.overheated = false;
          ant.angle += (Math.random() - 0.5) * 0.25;
          ant.x += Math.cos(ant.angle) * 0.35;
          ant.y += Math.sin(ant.angle) * 0.35;
          continue;
        }

        let steerX = Math.cos(ant.angle) * 0.45;
        let steerY = Math.sin(ant.angle) * 0.45;
        let spd = ant.speed * (isHunt ? 1.38 : 1.0);

        if (ant.role === 'scout') {
          const unscanned = this._findNearestTask(ant.x, ant.y, (t) => !t.scanned);
          if (unscanned) {
            const dx = unscanned.x - ant.x;
            const dy = unscanned.y - ant.y;
            const d = Math.hypot(dx, dy);
            steerX += (dx / (d || 1)) * 1.4;
            steerY += (dy / (d || 1)) * 1.4;
            if (d < 34) {
              unscanned.scanned = true;
              this.grid.depositWorld(unscanned.x, unscanned.y, 'work', 0.9, 3);
              this.grid.depositWorld(unscanned.x, unscanned.y, 'scout', 0.9, 2);
              this.ripples.push({ x: unscanned.x, y: unscanned.y, r: 5, maxR: 54, color: '#38BDF8', alpha: 0.9 });
              ant.angle += Math.PI * 0.7;
            }
          } else {
            steerX += (Math.random() - 0.5) * 0.55;
            steerY += (Math.random() - 0.5) * 0.55;
          }
          if (this.tick % 4 === 0) this.grid.depositWorld(ant.x, ant.y, 'scout', 0.35, 1);
          ant.scanTimer++;
          if (ant.scanTimer > 120) {
            ant.scanTimer = 0;
            this.ripples.push({ x: ant.x, y: ant.y, r: 3, maxR: 34, color: '#38BDF8', alpha: 0.5 });
          }
        } else if (ant.role === 'worker') {
          if (ant.carrying) {
            const dx = outEntryX - ant.x;
            const dy = outEntryY - ant.y;
            const d = Math.hypot(dx, dy);
            steerX += (dx / (d || 1)) * 1.8;
            steerY += (dy / (d || 1)) * 1.8;
            if (this.tick % 3 === 0) this.grid.depositWorld(ant.x, ant.y, isHunt ? 'alert' : 'work', 0.45, 1);
            if (d < 22) {
              ant.carrying = false;
              this.beltItemsOut.push({ x: this.outBelt.x + 12, stamped: false });
              this._spawnSpark(outEntryX, outEntryY, '#93E2FF', 4, 'spark');
              ant.angle = Math.PI + (Math.random() - 0.5) * 0.8;
            }
          } else {
            const grad = this.grid.senseGradient(ant.x, ant.y, isHunt ? 'alert' : 'work', ant.angle);
            if (grad.strength > 0.05) { steerX += grad.vx * 1.3; steerY += grad.vy * 1.3; }
            const nearest = this._findNearestTask(ant.x, ant.y);
            if (nearest) {
              const dx = nearest.x - ant.x;
              const dy = nearest.y - ant.y;
              const d = Math.hypot(dx, dy);
              if (d < (isHunt ? 440 : 210)) {
                steerX += (dx / (d || 1)) * (isHunt ? 2.0 : 1.25);
                steerY += (dy / (d || 1)) * (isHunt ? 2.0 : 1.25);
              }
              if (d < (nearest.isBoss ? 34 : 24) && ant.workCooldown === 0) {
                nearest.hp -= isHunt ? 2 : 1;
                ant.carrying = true;
                ant.workCooldown = 18;
                this._spawnSpark(nearest.x, nearest.y, isHunt ? '#FF3B5C' : '#FF922B', 4, 'spark');
                this.grid.depositWorld(nearest.x, nearest.y, 'work', 0.65, 2);
                if (nearest.hp <= 0) this._completeTask(nearest);
              }
            } else {
              steerX += (Math.random() - 0.5) * 0.45;
              steerY += (Math.random() - 0.5) * 0.45;
            }
          }
        } else if (ant.role === 'soldier') {
          const threat = this._findNearestTask(ant.x, ant.y, (t) => t.isBoss) || this._findNearestTask(ant.x, ant.y);
          if (threat) {
            const dx = threat.x - ant.x;
            const dy = threat.y - ant.y;
            const d = Math.hypot(dx, dy);
            const orbitR = threat.isBoss ? 58 : 44;
            if (d > orbitR + 12) {
              steerX += (dx / (d || 1)) * 1.6;
              steerY += (dy / (d || 1)) * 1.6;
            } else {
              steerX += (-dy / (d || 1)) * 1.6 + ((d - orbitR) * 0.04) * (dx / (d || 1));
              steerY += (dx / (d || 1)) * 1.6 + ((d - orbitR) * 0.04) * (dy / (d || 1));
              if (threat.isBoss && this.pylons.length < 6 && this.tick % 45 === 0) {
                this.pylons.push({ x: ant.x, y: ant.y, life: 220 });
              }
            }
            if (this.tick % 6 === 0 && threat.isBoss) this.grid.depositWorld(ant.x, ant.y, 'alert', 0.35, 1);
          } else {
            steerX += (Math.random() - 0.5) * 0.4;
            steerY += (Math.random() - 0.5) * 0.4;
          }
        } else if (ant.role === 'nurse') {
          const sick = this.ants.find((a) => a.overheated);
          if (sick) {
            const dx = sick.x - ant.x;
            const dy = sick.y - ant.y;
            const d = Math.hypot(dx, dy);
            steerX += (dx / (d || 1)) * 2.1;
            steerY += (dy / (d || 1)) * 2.1;
            spd *= 1.25;
            if (d < 22) {
              sick.overheated = false;
              sick.heatTimer = 0;
              this._spawnSpark(sick.x, sick.y, '#38BDF8', 6, 'cross');
              this.ripples.push({ x: sick.x, y: sick.y, r: 4, maxR: 40, color: '#38BDF8', alpha: 0.9 });
              this.particles.push({
                x: sick.x, y: sick.y - 14, vx: 0, vy: -0.4, life: 36, maxLife: 36,
                color: '#34D399', type: 'text', text: 'GC OK',
              });
            }
          } else {
            const dx = this.width * 0.38 - ant.x;
            const dy = this.height * 0.36 - ant.y;
            const d = Math.hypot(dx, dy);
            if (d > 160) { steerX += (dx / d) * 0.6; steerY += (dy / d) * 0.6; }
            steerX += (Math.random() - 0.5) * 0.55;
            steerY += (Math.random() - 0.5) * 0.55;
          }
          if (this.tick % 8 === 0) this.grid.depositWorld(ant.x, ant.y, 'scout', 0.22, 1);
        }

        const margin = 38;
        if (ant.x < margin) steerX += 1.6;
        if (ant.x > this.width - margin) steerX -= 1.6;
        if (ant.y < margin + 12) steerY += 1.6;
        if (ant.y > this.height - margin) steerY -= 1.6;

        const qdx = ant.x - this.queenPos.x;
        const qdy = ant.y - this.queenPos.y;
        const qd = Math.hypot(qdx, qdy);
        if (qd < 86) {
          steerX += (qdx / (qd || 1)) * 2.2;
          steerY += (qdy / (qd || 1)) * 2.2;
        }

        ant.angle = Math.atan2(steerY, steerX);
        ant.x += Math.cos(ant.angle) * spd;
        ant.y += Math.sin(ant.angle) * spd;
        ant.facingLeft = Math.cos(ant.angle) < -0.05;
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx; p.y += p.vy; p.life--;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.r += 1.5; r.alpha *= 0.93;
        if (r.r >= r.maxR || r.alpha < 0.04) this.ripples.splice(i, 1);
      }

      this.stats.activeAnts = this.ants.length;
      this.stats.entropy = this.grid.entropy;
      this.stats.mode = this.huntTimer > 0
        ? 'ENCIRCLING'
        : this.tasks.some((t) => t.isBoss) ? 'DEFENSE' : 'SWARM ACTIVE';
    }

    _findNearestTask(x, y, predicate) {
      let best = null;
      let bestD = Infinity;
      for (const t of this.tasks) {
        if (predicate && !predicate(t)) continue;
        const d = Math.hypot(t.x - x, t.y - y);
        if (d < bestD) { bestD = d; best = t; }
      }
      return best;
    }

    _completeTask(task) {
      const idx = this.tasks.indexOf(task);
      if (idx !== -1) this.tasks.splice(idx, 1);
      this._spawnSpark(task.x, task.y, '#38BDF8', 8, 'spark');
      this.ripples.push({ x: task.x, y: task.y, r: 6, maxR: 60, color: '#38BDF8', alpha: 0.85 });
    }

    render() {
      if (!this.visible) return;
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const xray = this.xrayMode;

      // 1. Deep Zed Midnight Blue-Black Canvas
      ctx.fillStyle = xray ? '#050B18' : '#080C14';
      ctx.fillRect(0, 0, w, h);

      // 2. Zed Signature Luminous Atmospheric Radial Light (Cool Electric Blue + Subtle Warm Core)
      const topLight = ctx.createRadialGradient(w * 0.5, h * 0.14, 10, w * 0.5, h * 0.36, Math.max(w, h) * 0.65);
      topLight.addColorStop(0, 'rgba(59, 130, 246, 0.16)');
      topLight.addColorStop(0.45, 'rgba(30, 64, 175, 0.07)');
      topLight.addColorStop(1, 'rgba(8, 12, 20, 0)');
      ctx.fillStyle = topLight;
      ctx.fillRect(0, 0, w, h);

      // Subtle warm glow near Queen core
      const qGlow = ctx.createRadialGradient(this.queenPos.x, this.queenPos.y, 6, this.queenPos.x, this.queenPos.y, 140);
      qGlow.addColorStop(0, 'rgba(255, 146, 43, 0.14)');
      qGlow.addColorStop(1, 'rgba(8, 12, 20, 0)');
      ctx.fillStyle = qGlow;
      ctx.fillRect(0, 0, w, h);

      // 3. Precision Midnight Blueprint Coordinate Grid
      const gridStep = 24;
      ctx.strokeStyle = xray ? 'rgba(56, 189, 248, 0.12)' : 'rgba(96, 138, 210, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= w; x += gridStep) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); }
      for (let y = 0; y <= h; y += gridStep) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); }
      ctx.stroke();

      ctx.fillStyle = 'rgba(147, 197, 253, 0.18)';
      for (let x = 96; x < w; x += 120) {
        for (let y = 96; y < h; y += 120) {
          ctx.fillRect(x - 3, y, 7, 1);
          ctx.fillRect(x, y - 3, 1, 7);
        }
      }

      // 4. Luminous Pheromone Field
      this.grid.render(ctx, xray);

      // 5. Machined Blue-Steel Conveyors
      this._drawConveyor(ctx, this.inBelt.x, this.inBelt.y, this.inBelt.w, this.inBelt.h, 'INBOUND', '#FF922B');
      this._drawConveyor(ctx, this.outBelt.x, this.outBelt.y, this.outBelt.w, this.outBelt.h, 'MERGE LINE', '#38BDF8');

      // 6. Queen Core
      this._drawQueenBay(ctx, xray);

      // 7. Belt Items
      for (const item of this.beltItemsIn) {
        global.AntSprites.drawProp(ctx, item.isBug ? 'bugOre' : 'codeTile', item.x, this.inBelt.y + 19, 2, xray);
      }
      for (const tile of this.beltItemsOut) {
        const y = this.outBelt.y + 19;
        global.AntSprites.drawProp(ctx, 'codeTile', tile.x, y, 2, xray);
        if (tile.stamped) {
          ctx.fillStyle = '#34D399';
          ctx.fillRect(Math.round(tile.x - 5), Math.round(y - 10), 10, 2);
        }
      }

      // 8. Verification Press
      this._drawStampingPress(ctx);

      // 9. Ripples
      for (const r of this.ripples) {
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = r.alpha;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(Math.round(r.x), Math.round(r.y), Math.round(r.r), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 10. Soldier Sandbox Perimeter
      if (this.pylons.length > 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        this.pylons.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
      for (const p of this.pylons) global.AntSprites.drawProp(ctx, 'shieldPylon', p.x, p.y, 2, xray);

      // 11. Floor Code Ores
      for (const t of this.tasks) this._drawTaskOre(ctx, t, xray);

      // 12. Bio-Mech Pixel Units (2x crisp integer)
      const isHunt = this.huntTimer > 0;
      const sorted = this.ants.slice().sort((a, b) => a.y - b.y);
      for (const ant of sorted) {
        ctx.fillStyle = 'rgba(2, 5, 12, 0.55)';
        ctx.fillRect(Math.round(ant.x - 14), Math.round(ant.y + 12), 28, 3);

        let spriteKey = ant.role;
        if (ant.role === 'worker') {
          if (isHunt && !ant.carrying) spriteKey = 'army';
          else spriteKey = ant.carrying ? 'worker' : 'workerRoam';
        }
        global.AntSprites.draw(ctx, spriteKey, ant.frame, ant.x, ant.y, 2, ant.facingLeft, xray);

        if (ant.overheated) {
          ctx.fillStyle = '#FF3B5C';
          ctx.font = '700 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('CTX:99%', Math.round(ant.x), Math.round(ant.y - 18));
        }
      }

      // 13. Particles
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life / (p.maxLife * 0.5));
        if (p.type === 'text') {
          ctx.fillStyle = p.color;
          ctx.font = '700 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
        } else if (p.type === 'cross') {
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x - 3), Math.round(p.y - 1), 7, 2);
          ctx.fillRect(Math.round(p.x - 1), Math.round(p.y - 3), 2, 7);
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        }
        ctx.restore();
      }

      // 14. Hunt Edge Light
      if (isHunt) {
        const pulse = 0.35 + Math.sin(this.tick * 0.22) * 0.25;
        ctx.strokeStyle = `rgba(229, 72, 77, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.strokeRect(2, 2, w - 4, h - 4);
      }

      // 15. Pointer Crosshair
      if (this.pointer.hover) {
        const px = Math.round(this.pointer.x);
        const py = Math.round(this.pointer.y);
        ctx.strokeStyle = this.pointer.down ? '#FF922B' : 'rgba(147, 197, 253, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px - 9, py - 9, 18, 18);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(px - 1, py - 1, 2, 2);
      }
    }

    _drawConveyor(ctx, x, y, w, h, label, accent) {
      ctx.fillStyle = '#0E1525';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#253552';
      ctx.fillRect(x, y, w, 2);
      ctx.fillRect(x, y + h - 2, w, 2);

      ctx.fillStyle = '#162036';
      for (let tx = (this.conveyorOffset % 16) - 16; tx < w; tx += 16) {
        const drawX = Math.max(x, x + tx);
        const drawW = Math.min(5, x + w - drawX);
        if (drawW > 0) ctx.fillRect(drawX, y + 5, drawW, h - 10);
      }

      ctx.fillStyle = accent;
      for (let cx = 14; cx < w - 18; cx += 36) {
        const ox = x + ((cx + this.conveyorOffset) % Math.max(24, w - 14));
        ctx.fillRect(ox, y + Math.floor(h / 2) - 1, 4, 2);
        ctx.fillRect(ox + 2, y + Math.floor(h / 2) - 3, 2, 6);
      }

      ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, x + 8, y - 6);
    }

    _drawQueenBay(ctx, xray) {
      const qx = this.queenPos.x;
      const qy = this.queenPos.y;
      const bw = 132;
      const bh = 84;

      ctx.fillStyle = 'rgba(14, 21, 37, 0.9)';
      ctx.fillRect(qx - bw / 2, qy - bh / 2, bw, bh);
      ctx.strokeStyle = this.queenPulse > 0.1 ? '#FF922B' : '#263859';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(qx - bw / 2, qy - bh / 2, bw, bh);

      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(qx - bw / 2 + 4, qy - bh / 2 + 4, 4, 4);

      const qFrame = Math.floor(this.tick / 28) % 2;
      global.AntSprites.draw(ctx, 'queen', qFrame, qx, qy + 2, 2, false, xray);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('QUEEN-00 // SPAWN ONLY', qx, qy - bh / 2 - 7);

      ctx.fillStyle = '#64748B';
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillText('[CLICK TO HATCH]', qx, qy + bh / 2 + 13);
    }

    _drawStampingPress(ctx) {
      const px = this.pressX;
      const py = this.outBelt.y;
      const drop = Math.sin(this.pressAnim * Math.PI) * 14;

      ctx.fillStyle = '#253552';
      ctx.fillRect(px - 20, py - 32, 5, 34);
      ctx.fillRect(px + 15, py - 32, 5, 34);
      ctx.fillRect(px - 18, py - 34, 36, 9);

      ctx.fillStyle = this.pressAnim > 0.2 ? '#34D399' : '#38BDF8';
      ctx.fillRect(px - 12, Math.round(py - 23 + drop), 24, 8);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(px - 14, Math.round(py - 15 + drop), 28, 3);

      ctx.fillStyle = '#34D399';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`PASS:${String(this.stats.merged).padStart(3, '0')}`, px, py - 40);
    }

    _drawTaskOre(ctx, t, xray) {
      const x = Math.round(t.x);
      const y = Math.round(t.y);
      const scale = t.isBoss ? 3 : 2;

      if (t.isBoss) {
        const glowR = 26 + Math.sin(t.pulse) * 2.5;
        ctx.strokeStyle = 'rgba(255, 59, 92, 0.72)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x - glowR, y - glowR, glowR * 2, glowR * 2);
      } else if (t.scanned) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x - 17, y - 14, 34, 28);
      }

      global.AntSprites.drawProp(ctx, t.isBoss ? 'bugOre' : 'codeTile', x, y, scale, xray);

      const bw = t.isBoss ? 44 : 28;
      const ratio = Math.max(0, t.hp / t.maxHp);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(x - bw / 2, y + (t.isBoss ? 22 : 14), bw, 3);
      ctx.fillStyle = t.isBoss ? '#FF3B5C' : '#38BDF8';
      ctx.fillRect(x - bw / 2, y + (t.isBoss ? 22 : 14), Math.round(bw * ratio), 3);

      ctx.fillStyle = t.isBoss ? '#FDA4AF' : '#E2E8F0';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(t.label, x, y - (t.isBoss ? 22 : 14));
    }
  }

  global.HeroFactory = HeroFactory;
})(window);

/**
 * ant — "The Swarm Hunt" 4-Phase Tactical Stage (Zed Blue-Black Illuminated Edition)
 */
(function (global) {
  'use strict';

  const text = global.CodantText;

  const PHASES = [
    { idx: 0, code: '01', title: text('侦查标定 · SCOUT'), desc: text('用动画表现侦察蚁查找相关模块，把调查线索交回父任务。'), duration: 200, badge: 'RECON' },
    { idx: 1, code: '02', title: text('行军合围 · ENCIRCLE'), desc: text('围栏象征文件范围的划分，蚁群按任务边界分工。'), duration: 210, badge: 'MARCH' },
    { idx: 2, code: '03', title: text('拆解与保育 · DECOMPOSE'), desc: text('工蚁准备候选改动，动画用代码模块表现成果交接。'), duration: 250, badge: 'SWARMING' },
    { idx: 3, code: '04', title: text('压印与挥发 · VERIFIED'), desc: text('压印象征审查和选定的检查。实际结果可以在任务记录中查看。'), duration: 190, badge: 'MERGED' },
  ];

  class HuntStage {
    constructor(canvas, ui) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ui = ui || {};

      this.w = 1080;
      this.h = 440;
      this.grid = new global.PheromoneGrid(90, 36, 12);
      this.phase = 0;
      this.phaseTick = 0;
      this.autoPlay = true;
      this.tick = 0;
      this.visible = false;
      this.paused = false;

      this.units = [];
      this.sparks = [];
      this.beltBoxes = [];
      this.gateOpen = 0;
      this.bossHp = 100;
      this.nurseDispatched = false;
      this.overheatedUnit = null;
      this.pressAnim = 0;
      this.conveyorOffset = 0;

      this._resize();
      this._setupPhase(0);
      window.addEventListener('resize', () => this._resize());
    }

    _resize() {
      if (!this.canvas.parentElement) return;
      const rect = this.canvas.parentElement.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = Math.max(360, Math.floor(rect.width));
      this.h = Math.max(320, Math.floor(rect.height));
      this.canvas.width = Math.floor(this.w * dpr);
      this.canvas.height = Math.floor(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
      this.grid.resize(Math.ceil(this.w / 12), Math.ceil(this.h / 12), 12);
    }

    refreshSize() {
      this._resize();
      this._setupPhase(this.phase);
    }

    setPhase(phaseIdx, manual) {
      if (manual) this.autoPlay = false;
      this._setupPhase(phaseIdx % PHASES.length);
      this._syncUI();
    }

    toggleAutoPlay() {
      this.autoPlay = !this.autoPlay;
      this._syncUI();
      return this.autoPlay;
    }

    _setupPhase(p) {
      this.phase = p;
      this.phaseTick = 0;
      this.sparks = [];
      const cx = this.w * 0.5;
      const cy = this.h * 0.43;

      if (p === 0) {
        this.grid.clear();
        this.bossHp = 100;
        this.gateOpen = 0;
        this.beltBoxes = [];
        this.nurseDispatched = false;
        this.overheatedUnit = null;
        this.units = [];
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2;
          this.units.push({ role: 'scout', x: cx + Math.cos(ang) * 180, y: cy + Math.sin(ang) * 110, angle: ang, frame: i % 2 });
        }
      } else if (p === 1) {
        this.bossHp = 98;
        this.gateOpen = 0.05;
        this.units = [];
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          this.units.push({
            role: 'soldier',
            x: Math.cos(ang) < 0 ? 32 : this.w - 32,
            y: cy + (Math.random() - 0.5) * 110,
            tx: cx + Math.cos(ang) * 136,
            ty: cy + Math.sin(ang) * 86,
            ang, deployed: false, frame: i % 2,
          });
        }
        for (let i = 0; i < 10; i++) {
          const left = i % 2 === 0;
          const ang = (i / 10) * Math.PI * 2;
          this.units.push({
            role: 'army',
            x: left ? -20 - i * 16 : this.w + 20 + i * 16,
            y: cy + (left ? -24 : 24) + ((i % 3) - 1) * 16,
            tx: cx + Math.cos(ang) * 82,
            ty: cy + Math.sin(ang) * 56,
            ang, frame: i % 2,
          });
        }
      } else if (p === 2) {
        this.bossHp = 92;
        this.gateOpen = 1;
        this.nurseDispatched = false;
        this.units = [];
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          this.units.push({ role: 'soldier', x: cx + Math.cos(ang) * 136, y: cy + Math.sin(ang) * 86, ang, deployed: true, frame: i % 2 });
        }
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2;
          this.units.push({
            role: i % 2 === 0 ? 'worker' : 'army',
            x: cx + Math.cos(ang) * 78,
            y: cy + Math.sin(ang) * 54,
            ang, carrying: false, overheated: false, frame: i % 2,
          });
        }
        this.units.push({ role: 'nurse', x: 76, y: 78, frame: 0 });
      } else if (p === 3) {
        this.bossHp = 0;
        this.gateOpen = 0.6;
        this.pressAnim = 0;
        this.beltBoxes = [{ x: this.w * 0.28, stamped: false }, { x: this.w * 0.48, stamped: false }, { x: this.w * 0.66, stamped: false }];
        this.units = [];
        const roles = ['worker', 'scout', 'soldier', 'nurse', 'worker', 'worker', 'scout', 'soldier'];
        for (let i = 0; i < roles.length; i++) {
          const ang = (i / roles.length) * Math.PI * 2;
          this.units.push({ role: roles[i], x: cx + Math.cos(ang) * 82, y: cy + Math.sin(ang) * 56, vx: Math.cos(ang) * 1.15, vy: Math.sin(ang) * 0.9, frame: i % 2 });
        }
      }
      this._syncUI();
    }

    _syncUI() {
      if (this.ui.onPhaseChange) this.ui.onPhaseChange(PHASES[this.phase], this.autoPlay);
    }

    update() {
      if (!this.visible || this.paused) return;
      this.tick++;
      this.phaseTick++;

      if (this.tick % 2 === 0) {
        this.conveyorOffset = (this.conveyorOffset + 2) % 16;
        this.grid.step(this.phase === 3 ? 0.945 : 0.985);
      }

      const cx = this.w * 0.5;
      const cy = this.h * 0.43;
      const beltY = this.h - 46;

      if (this.phase === 0) {
        this.grid.depositWorld(cx, cy, 'alert', 0.35, 3);
        for (const u of this.units) {
          u.angle += 0.032;
          u.x += (cx + Math.cos(u.angle) * 116 - u.x) * 0.1;
          u.y += (cy + Math.sin(u.angle) * 72 - u.y) * 0.1;
          if (this.tick % 5 === 0) u.frame = (u.frame + 1) % 2;
          if (this.tick % 3 === 0) {
            this.grid.depositWorld(u.x, u.y, 'scout', 0.55, 1);
            this.grid.depositWorld(u.x, u.y, 'work', 0.3, 1);
          }
        }
      } else if (this.phase === 1) {
        this.gateOpen = Math.min(1, this.gateOpen + 0.035);
        this.grid.depositWorld(cx, cy, 'alert', 0.72, 4);
        for (const u of this.units) {
          if (this.tick % 4 === 0) u.frame = (u.frame + 1) % 2;
          const dx = u.tx - u.x;
          const dy = u.ty - u.y;
          const d = Math.hypot(dx, dy);
          if (d > 4) {
            const spd = u.role === 'army' ? 3.2 : 2.5;
            u.x += (dx / d) * spd;
            u.y += (dy / d) * spd;
            if (this.tick % 3 === 0) this.grid.depositWorld(u.x, u.y, u.role === 'army' ? 'alert' : 'work', 0.52, 1);
          } else {
            u.deployed = true;
            u.ang += u.role === 'army' ? 0.025 : 0.008;
            u.tx = cx + Math.cos(u.ang) * (u.role === 'army' ? 82 : 136);
            u.ty = cy + Math.sin(u.ang) * (u.role === 'army' ? 56 : 86);
          }
        }
      } else if (this.phase === 2) {
        this.bossHp = Math.max(0, 92 - (this.phaseTick / PHASES[2].duration) * 96);
        if (this.phaseTick === 70 && !this.nurseDispatched) {
          const victim = this.units.find((u) => u.role === 'worker');
          if (victim) { victim.overheated = true; this.overheatedUnit = victim; this.nurseDispatched = true; }
        }
        for (const u of this.units) {
          if (this.tick % 5 === 0) u.frame = (u.frame + 1) % 2;
          if (u.role === 'soldier') {
            u.ang += 0.009;
            u.x = cx + Math.cos(u.ang) * 138;
            u.y = cy + Math.sin(u.ang) * 88;
          } else if (u.role === 'nurse') {
            if (this.overheatedUnit && this.overheatedUnit.overheated) {
              const dx = this.overheatedUnit.x - u.x;
              const dy = this.overheatedUnit.y - u.y;
              const d = Math.hypot(dx, dy);
              if (d > 20) {
                u.x += (dx / d) * 3.1;
                u.y += (dy / d) * 3.1;
                if (this.tick % 3 === 0) this.grid.depositWorld(u.x, u.y, 'scout', 0.45, 1);
              } else {
                this.overheatedUnit.overheated = false;
                for (let k = 0; k < 6; k++) {
                  this.sparks.push({ x: this.overheatedUnit.x, y: this.overheatedUnit.y, vx: (Math.random() - 0.5) * 2.5, vy: -1 - Math.random() * 1.2, life: 24, color: '#34D399', kind: 'cross' });
                }
                this.sparks.push({ x: this.overheatedUnit.x, y: this.overheatedUnit.y - 16, vx: 0, vy: -0.45, life: 42, color: '#34D399', kind: 'text', text: 'GC RECOVERED' });
              }
            } else {
              u.x += (96 - u.x) * 0.04;
              u.y += (82 - u.y) * 0.04;
            }
          } else if (u.overheated) {
            if (this.tick % 10 === 0) this.sparks.push({ x: u.x, y: u.y - 10, vx: (Math.random() - 0.5) * 0.4, vy: -0.9, life: 20, color: '#FF3B5C', kind: 'spark' });
          } else if (u.role === 'worker') {
            if (u.carrying) {
              const dy = beltY - u.y;
              const dx = cx + Math.cos(u.ang) * 60 - u.x;
              const d = Math.hypot(dx, dy);
              u.x += (dx / (d || 1)) * 2.5;
              u.y += (dy / (d || 1)) * 2.5;
              if (this.tick % 3 === 0) this.grid.depositWorld(u.x, u.y, 'work', 0.5, 1);
              if (d < 14) { u.carrying = false; this.beltBoxes.push({ x: u.x, stamped: false }); }
            } else {
              u.ang += 0.03;
              const tx = cx + Math.cos(u.ang) * 46;
              const ty = cy + Math.sin(u.ang) * 34;
              u.x += (tx - u.x) * 0.12;
              u.y += (ty - u.y) * 0.12;
              if (Math.hypot(tx - u.x, ty - u.y) < 10 && Math.random() < 0.06) {
                u.carrying = true;
                this.sparks.push({ x: cx + (Math.random() - 0.5) * 34, y: cy + (Math.random() - 0.5) * 24, vx: (Math.random() - 0.5) * 2.8, vy: -1 - Math.random() * 1.4, life: 18, color: '#FF922B', kind: 'spark' });
              }
            }
          } else if (u.role === 'army') {
            u.ang += 0.045;
            const lunge = 50 + Math.sin(this.tick * 0.25 + u.ang * 3) * 14;
            u.x = cx + Math.cos(u.ang) * lunge;
            u.y = cy + Math.sin(u.ang) * (lunge * 0.72);
            if (this.tick % 4 === 0) this.grid.depositWorld(u.x, u.y, 'alert', 0.45, 1);
            if (this.tick % 10 === 0) this.sparks.push({ x: cx + (Math.random() - 0.5) * 42, y: cy + (Math.random() - 0.5) * 30, vx: (Math.random() - 0.5) * 3.4, vy: (Math.random() - 0.5) * 2.4, life: 14, color: '#FF3B5C', kind: 'spark' });
          }
        }
      } else if (this.phase === 3) {
        this.gateOpen = Math.max(0, this.gateOpen - 0.015);
        for (const u of this.units) {
          if (this.tick % 6 === 0) u.frame = (u.frame + 1) % 2;
          u.x += u.vx; u.y += u.vy; u.vx *= 0.992; u.vy *= 0.992;
        }
      }

      const pressX = this.w - 110;
      if (this.pressAnim > 0) this.pressAnim = Math.max(0, this.pressAnim - 0.05);
      for (let i = this.beltBoxes.length - 1; i >= 0; i--) {
        const b = this.beltBoxes[i];
        b.x += 1.85;
        if (!b.stamped && b.x >= pressX - 4) {
          b.stamped = true;
          this.pressAnim = 1;
          for (let k = 0; k < 5; k++) {
            this.sparks.push({ x: pressX, y: beltY, vx: (Math.random() - 0.5) * 3, vy: -1.3 - Math.random() * 1.2, life: 20, color: '#34D399', kind: 'spark' });
          }
        }
        if (b.x > this.w + 24) this.beltBoxes.splice(i, 1);
      }

      for (let i = this.sparks.length - 1; i >= 0; i--) {
        this.sparks[i].x += this.sparks[i].vx;
        this.sparks[i].y += this.sparks[i].vy;
        this.sparks[i].life--;
        if (this.sparks[i].life <= 0) this.sparks.splice(i, 1);
      }

      const dur = PHASES[this.phase].duration;
      if (this.ui.onProgress) this.ui.onProgress(Math.min(1, this.phaseTick / dur));
      if (this.autoPlay && this.phaseTick >= dur) this._setupPhase((this.phase + 1) % PHASES.length);
    }

    render() {
      if (!this.visible) return;
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      const cx = Math.round(w * 0.5);
      const cy = Math.round(h * 0.43);
      const beltY = h - 46;
      const pressX = w - 110;

      ctx.fillStyle = '#090D14';
      ctx.fillRect(0, 0, w, h);

      // Warm overhead workshop tungsten pool over central machining zone
      const spot = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(w, h) * 0.46);
      spot.addColorStop(0, 'rgba(245, 208, 138, 0.09)');
      spot.addColorStop(1, 'rgba(9, 13, 20, 0)');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(96, 138, 210, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 24) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); }
      for (let y = 0; y <= h; y += 24) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); }
      ctx.stroke();

      this.grid.render(ctx, false);

      const gateH = 92;
      const slide = Math.round(this.gateOpen * 40);
      const drawGate = (gx) => {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(gx, cy - gateH / 2, 16, gateH);
        ctx.strokeStyle = '#253552';
        ctx.strokeRect(gx, cy - gateH / 2, 16, gateH);
        ctx.fillStyle = this.phase === 1 || this.phase === 2 ? '#FF922B' : '#334155';
        ctx.fillRect(gx + 3, cy - gateH / 2 + 3, 10, Math.max(4, gateH / 2 - slide));
        ctx.fillRect(gx + 3, cy + slide, 10, Math.max(4, gateH / 2 - slide - 3));
      };
      drawGate(0);
      drawGate(w - 16);

      // Conveyor
      ctx.fillStyle = '#0E1525';
      ctx.fillRect(0, beltY - 16, w, 32);
      ctx.fillStyle = '#253552';
      ctx.fillRect(0, beltY - 16, w, 2);
      ctx.fillRect(0, beltY + 14, w, 2);
      ctx.fillStyle = '#162036';
      for (let tx = (this.conveyorOffset % 16) - 16; tx < w; tx += 16) ctx.fillRect(tx, beltY - 11, 5, 22);

      for (const b of this.beltBoxes) {
        global.AntSprites.drawProp(ctx, 'codeTile', b.x, beltY, 2, false);
        if (b.stamped) { ctx.fillStyle = '#34D399'; ctx.fillRect(Math.round(b.x - 6), beltY - 12, 12, 3); }
      }

      const drop = Math.sin(this.pressAnim * Math.PI) * 14;
      ctx.fillStyle = '#253552';
      ctx.fillRect(pressX - 24, beltY - 46, 6, 36);
      ctx.fillRect(pressX + 18, beltY - 46, 6, 36);
      ctx.fillRect(pressX - 20, beltY - 48, 40, 10);
      ctx.fillStyle = this.pressAnim > 0.1 || this.phase === 3 ? '#34D399' : '#38BDF8';
      ctx.fillRect(pressX - 14, Math.round(beltY - 35 + drop), 28, 9);
      ctx.fillStyle = '#38BDF8';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CI VERIFY PRESS', pressX, beltY - 54);

      const soldiers = this.units.filter((u) => u.role === 'soldier' && u.deployed);
      if (soldiers.length >= 3 && (this.phase === 1 || this.phase === 2)) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        soldiers.forEach((s, i) => (i === 0 ? ctx.moveTo(s.x, s.y) : ctx.lineTo(s.x, s.y)));
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
        for (const s of soldiers) global.AntSprites.drawProp(ctx, 'shieldPylon', s.x, s.y + 14, 1.5, false);
      }

      if (this.bossHp > 0) {
        const shrink = 0.48 + (this.bossHp / 100) * 0.52;
        const bw = Math.round(104 * shrink);
        const bh = Math.round(66 * shrink);

        ctx.strokeStyle = 'rgba(255, 59, 92, 0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - bw / 2 - 8, cy - bh / 2 - 8, bw + 16, bh + 16);

        ctx.fillStyle = '#18101C';
        ctx.fillRect(cx - bw / 2, cy - bh / 2, bw, bh);
        ctx.strokeStyle = '#FF3B5C';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - bw / 2, cy - bh / 2, bw, bh);

        ctx.fillStyle = '#E5484D';
        const nodes = Math.max(2, Math.ceil((this.bossHp / 100) * 6));
        for (let i = 0; i < nodes; i++) {
          const nx = cx - bw / 3 + (i % 3) * (bw / 3);
          const ny = cy - bh / 5 + Math.floor(i / 3) * (bh / 2.4);
          ctx.fillRect(Math.round(nx - 5), Math.round(ny - 3), 10, 6);
        }

        if (this.phase === 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
          ctx.lineWidth = 1.25;
          for (const s of this.units) { ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(cx, cy); ctx.stroke(); }
          ctx.restore();
        }

        ctx.fillStyle = '#E2E8F0';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`MONOLITH-CORE (${Math.ceil(this.bossHp)}%)`, cx, cy - bh / 2 - 14);

        const barW = 128;
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(cx - barW / 2, cy + bh / 2 + 12, barW, 4);
        ctx.fillStyle = '#FF3B5C';
        ctx.fillRect(cx - barW / 2, cy + bh / 2 + 12, Math.round(barW * (this.bossHp / 100)), 4);
      } else if (this.phase === 3) {
        const stampAlpha = Math.min(1, this.phaseTick / 25);
        ctx.save();
        ctx.globalAlpha = stampAlpha;
        ctx.fillStyle = 'rgba(13, 25, 38, 0.92)';
        ctx.fillRect(cx - 156, cy - 32, 312, 64);
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 156, cy - 32, 312, 64);
        ctx.fillStyle = '#34D399';
        ctx.font = '700 14px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('VERIFIED · 312/312 TESTS PASS', cx, cy + 5);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillText('PHEROMONE FIELD EVAPORATING TO ZERO', cx, cy + 46);
        ctx.restore();
      }

      for (const u of this.units) {
        let key = u.role;
        if (u.role === 'worker') key = u.carrying ? 'worker' : 'workerRoam';
        global.AntSprites.drawSpecimen(ctx, key, u.frame || 0, u.x, u.y, 2, u.x > cx, false);
        if (u.overheated) {
          ctx.fillStyle = '#FF3B5C';
          ctx.font = '700 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('CTX:99%', Math.round(u.x), Math.round(u.y - 18));
        }
      }

      for (const s of this.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, s.life / 16);
        if (s.kind === 'text') {
          ctx.fillStyle = s.color;
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(s.text, Math.round(s.x), Math.round(s.y));
        } else if (s.kind === 'cross') {
          ctx.fillStyle = s.color;
          ctx.fillRect(Math.round(s.x - 4), Math.round(s.y - 1), 8, 2);
          ctx.fillRect(Math.round(s.x - 1), Math.round(s.y - 4), 2, 8);
        } else {
          ctx.fillStyle = s.color;
          ctx.fillRect(Math.round(s.x), Math.round(s.y), 3, 3);
        }
        ctx.restore();
      }
    }
  }

  HuntStage.PHASES = PHASES;
  global.HuntStage = HuntStage;
})(window);

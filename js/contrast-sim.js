/**
 * ant — Decentralized Comparison Arena (Zed Blue-Black Illuminated Edition)
 */
(function (global) {
  'use strict';

  class ContrastArena {
    constructor(canvasCentral, canvasSwarm, uiCallbacks) {
      this.cCanvas = canvasCentral;
      this.sCanvas = canvasSwarm;
      this.cCtx = canvasCentral.getContext('2d');
      this.sCtx = canvasSwarm.getContext('2d');
      this.ui = uiCallbacks || {};

      this.w = 540;
      this.h = 340;
      this.tick = 0;
      this.visible = false;
      this.paused = false;

      this.decayRate = 0.985;
      this.agentCount = 14;

      this.centralMaster = { x: 270, y: 170, queue: 0, crashed: false, crashTimer: 0 };
      this.cAgents = [];
      this.cTasks = [];
      this.cCompleted = 0;
      this.cLatency = 140;

      this.sGrid = new global.PheromoneGrid(54, 34, 10);
      this.sAgents = [];
      this.sTasks = [];
      this.sCompleted = 0;
      this.sParticles = [];

      this._resize();
      this._initWorlds();
      window.addEventListener('resize', () => this._resize());
    }

    _resize() {
      const setup = (canvas, ctx) => {
        if (!canvas.parentElement) return null;
        const rect = canvas.parentElement.getBoundingClientRect();
        if (rect.width < 20 || rect.height < 20) return null;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(260, Math.floor(rect.width));
        const h = Math.max(240, Math.floor(rect.height));
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = false;
        return { w, h };
      };
      const dim = setup(this.cCanvas, this.cCtx);
      setup(this.sCanvas, this.sCtx);
      if (!dim) return;
      this.w = dim.w;
      this.h = dim.h;
      this.centralMaster.x = Math.round(this.w * 0.5);
      this.centralMaster.y = Math.round(this.h * 0.5);
      this.sGrid.resize(Math.ceil(this.w / 10), Math.ceil(this.h / 10), 10);
    }

    refreshSize() { this._resize(); }

    _initWorlds() {
      this.cAgents = [];
      this.sAgents = [];
      this.cTasks = [];
      this.sTasks = [];
      this.sGrid.clear();
      for (let i = 0; i < this.agentCount; i++) this._addAgentPair();
      for (let i = 0; i < 4; i++) this._spawnTaskPair();
    }

    _addAgentPair() {
      const ang = Math.random() * Math.PI * 2;
      const r = 70 + Math.random() * 64;
      this.cAgents.push({
        x: this.centralMaster.x + Math.cos(ang) * r,
        y: this.centralMaster.y + Math.sin(ang) * r,
        state: 'waiting', task: null, dead: 0, frame: Math.floor(Math.random() * 2),
      });
      this.sAgents.push({
        x: 40 + Math.random() * (this.w - 80),
        y: 40 + Math.random() * (this.h - 80),
        angle: Math.random() * Math.PI * 2,
        carrying: false, dead: 0,
        role: Math.random() < 0.16 ? 'scout' : 'worker',
        frame: Math.floor(Math.random() * 2),
      });
    }

    _spawnTaskPair() {
      const rx = 44 + Math.random() * (this.w - 88);
      const ry = 44 + Math.random() * (this.h - 88);
      const cx = Math.hypot(rx - this.centralMaster.x, ry - this.centralMaster.y) < 58
        ? (rx < this.w / 2 ? 52 : this.w - 52) : rx;
      this.cTasks.push({ x: cx, y: ry, hp: 4, claimed: false });
      this.sTasks.push({ x: cx, y: ry, hp: 4 });
      this.sGrid.depositWorld(cx, ry, 'work', 0.85, 2);
    }

    setDecay(val) { this.decayRate = val; }

    setAgentCount(count) {
      this.agentCount = count;
      while (this.cAgents.length < count) this._addAgentPair();
      while (this.cAgents.length > count) { this.cAgents.pop(); this.sAgents.pop(); }
    }

    killRandomNodes() {
      this.centralMaster.crashed = true;
      this.centralMaster.crashTimer = 210;
      const killN = Math.max(2, Math.floor(this.agentCount * 0.3));
      for (let i = 0; i < killN; i++) {
        if (this.cAgents[i]) this.cAgents[i].dead = 200;
        if (this.sAgents[i]) {
          this.sAgents[i].dead = 110;
          this.sGrid.depositWorld(this.sAgents[i].x, this.sAgents[i].y, 'alert', 0.5, 1);
          this.sParticles.push({ x: this.sAgents[i].x, y: this.sAgents[i].y, life: 48, text: 'RECOVER', color: '#34D399' });
        }
      }
    }

    update() {
      if (!this.visible || this.paused) return;
      this.tick++;
      if (this.tick % 95 === 0 && this.cTasks.length < 6) this._spawnTaskPair();
      this._updateCentralized();
      this._updateStigmergy();

      if (this.tick % 12 === 0 && this.ui.onMetrics) {
        this.ui.onMetrics({
          centralDone: this.cCompleted,
          centralState: this.centralMaster.crashed ? 'SPOF_HALT' : (this.centralMaster.queue > 5 ? 'CONGESTED' : 'QUEUING'),
          centralLatency: this.centralMaster.crashed ? 'TIMEOUT' : `${Math.round(this.cLatency)}ms`,
          swarmDone: this.sCompleted,
          swarmState: this.sAgents.some((a) => a.dead > 0) ? 'SELF_HEALING' : 'CONVERGED',
          swarmEntropy: (this.sGrid.entropy * 100).toFixed(0) + '%',
        });
      }
    }

    _updateCentralized() {
      const m = this.centralMaster;
      if (m.crashTimer > 0) {
        m.crashTimer--;
        if (m.crashTimer === 0) m.crashed = false;
      }
      const waitingCount = this.cAgents.filter((a) => a.state === 'waiting' && a.dead === 0).length;
      m.queue = waitingCount;
      this.cLatency = 120 + waitingCount * 42 + this.cTasks.length * 18;

      if (!m.crashed && this.tick % 22 === 0) {
        const idle = this.cAgents.find((a) => a.state === 'waiting' && a.dead === 0);
        const freeTask = this.cTasks.find((t) => !t.claimed);
        if (idle && freeTask && Math.hypot(idle.x - m.x, idle.y - m.y) < 58) {
          idle.state = 'to_task';
          idle.task = freeTask;
          freeTask.claimed = true;
        }
      }

      for (const a of this.cAgents) {
        if (a.dead > 0) { a.dead--; continue; }
        if (this.tick % 7 === 0) a.frame = (a.frame + 1) % 2;
        if (m.crashed) { a.x += (Math.random() - 0.5) * 0.5; a.y += (Math.random() - 0.5) * 0.5; continue; }

        if (a.state === 'waiting') {
          const dx = m.x - a.x;
          const dy = m.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d > 50) { a.x += (dx / d) * 1.1; a.y += (dy / d) * 1.1; }
          else if (d < 40) { a.x -= (dx / (d || 1)) * 0.9; a.y -= (dy / (d || 1)) * 0.9; }
          else { a.x += (-dy / (d || 1)) * 0.65; a.y += (dx / (d || 1)) * 0.65; }
        } else if (a.state === 'to_task' && a.task) {
          const dx = a.task.x - a.x;
          const dy = a.task.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d < 12) {
            a.task.hp -= 2;
            if (a.task.hp <= 0) {
              const idx = this.cTasks.indexOf(a.task);
              if (idx !== -1) this.cTasks.splice(idx, 1);
            } else a.task.claimed = false;
            a.task = null;
            a.state = 'to_master';
          } else { a.x += (dx / d) * 1.5; a.y += (dy / d) * 1.5; }
        } else if (a.state === 'to_master') {
          const dx = m.x - a.x;
          const dy = m.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d < 26) { this.cCompleted++; a.state = 'waiting'; }
          else { a.x += (dx / d) * 1.4; a.y += (dy / d) * 1.4; }
        }
      }
    }

    _updateStigmergy() {
      if (this.tick % 2 === 0) this.sGrid.step(this.decayRate);
      const dropZone = { x: this.w - 30, y: this.h * 0.5 };
      for (const t of this.sTasks) {
        if (this.tick % 24 === 0) this.sGrid.depositWorld(t.x, t.y, 'work', 0.45, 2);
      }
      for (const a of this.sAgents) {
        if (a.dead > 0) { a.dead--; continue; }
        if (this.tick % 5 === 0) a.frame = (a.frame + 1) % 2;

        let sx = Math.cos(a.angle) * 0.5;
        let sy = Math.sin(a.angle) * 0.5;

        if (a.carrying) {
          const dx = dropZone.x - a.x;
          const dy = dropZone.y - a.y;
          const d = Math.hypot(dx, dy);
          sx += (dx / (d || 1)) * 1.9;
          sy += (dy / (d || 1)) * 1.9;
          if (this.tick % 3 === 0) this.sGrid.depositWorld(a.x, a.y, 'work', 0.48, 1);
          if (d < 20) { a.carrying = false; this.sCompleted++; a.angle = Math.PI + (Math.random() - 0.5) * 0.9; }
        } else {
          const grad = this.sGrid.senseGradient(a.x, a.y, 'work', a.angle);
          if (grad.strength > 0.04) { sx += grad.vx * 1.5; sy += grad.vy * 1.5; }
          let nearest = null;
          let bestD = Infinity;
          for (const t of this.sTasks) {
            const d = Math.hypot(t.x - a.x, t.y - a.y);
            if (d < bestD) { bestD = d; nearest = t; }
          }
          if (nearest && bestD < 130) {
            sx += ((nearest.x - a.x) / (bestD || 1)) * 1.5;
            sy += ((nearest.y - a.y) / (bestD || 1)) * 1.5;
            if (bestD < 16) {
              nearest.hp--;
              a.carrying = true;
              this.sGrid.depositWorld(nearest.x, nearest.y, 'work', 0.85, 2);
              if (nearest.hp <= 0) {
                const idx = this.sTasks.indexOf(nearest);
                if (idx !== -1) this.sTasks.splice(idx, 1);
              }
            }
          } else {
            sx += (Math.random() - 0.5) * 0.6;
            sy += (Math.random() - 0.5) * 0.6;
          }
          if (a.role === 'scout' && this.tick % 5 === 0) this.sGrid.depositWorld(a.x, a.y, 'scout', 0.3, 1);
        }

        if (a.x < 24) sx += 1.6;
        if (a.x > this.w - 24) sx -= 1.6;
        if (a.y < 24) sy += 1.6;
        if (a.y > this.h - 24) sy -= 1.6;
        a.angle = Math.atan2(sy, sx);
        a.x += Math.cos(a.angle) * (a.role === 'scout' ? 2.1 : 1.75);
        a.y += Math.sin(a.angle) * (a.role === 'scout' ? 2.1 : 1.75);
      }

      for (let i = this.sParticles.length - 1; i >= 0; i--) {
        this.sParticles[i].y -= 0.4;
        this.sParticles[i].life--;
        if (this.sParticles[i].life <= 0) this.sParticles.splice(i, 1);
      }
    }

    render() {
      if (!this.visible) return;
      this._renderCentralized();
      this._renderStigmergy();
    }

    _drawFloor(ctx, gridColor) {
      ctx.fillStyle = '#080C14';
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= this.w; x += 20) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, this.h); }
      for (let y = 0; y <= this.h; y += 20) { ctx.moveTo(0, y + 0.5); ctx.lineTo(this.w, y + 0.5); }
      ctx.stroke();
    }

    _renderCentralized() {
      const ctx = this.cCtx;
      const m = this.centralMaster;
      this._drawFloor(ctx, 'rgba(255, 59, 92, 0.06)');

      ctx.save();
      ctx.strokeStyle = m.crashed ? 'rgba(255, 59, 92, 0.16)' : 'rgba(255, 59, 92, 0.36)';
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      for (const a of this.cAgents) {
        if (a.dead > 0) continue;
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(a.x, a.y); ctx.stroke();
      }
      ctx.restore();

      for (const t of this.cTasks) global.AntSprites.drawProp(ctx, 'codeTile', t.x, t.y, 1.5, false);

      for (const a of this.cAgents) {
        if (a.dead > 0) {
          ctx.strokeStyle = '#FF3B5C';
          ctx.strokeRect(Math.round(a.x - 4), Math.round(a.y - 4), 8, 8);
          continue;
        }
        global.AntSprites.drawSpecimen(ctx, a.state === 'to_master' ? 'worker' : 'workerRoam', a.frame, a.x, a.y, 1.5, a.x > m.x, false);
      }

      ctx.fillStyle = m.crashed ? '#3B0E1A' : '#111A2E';
      ctx.fillRect(m.x - 32, m.y - 24, 64, 48);
      ctx.strokeStyle = m.crashed ? '#FF3B5C' : '#3B82F6';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(m.x - 32, m.y - 24, 64, 48);

      ctx.fillStyle = m.crashed ? '#FDA4AF' : '#E2E8F0';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(m.crashed ? 'HALTED' : 'MASTER', m.x, m.y - 3);
      ctx.fillStyle = m.crashed ? '#FF3B5C' : '#FF922B';
      ctx.fillText(m.crashed ? '0 RPC/s' : `Q:${m.queue}`, m.x, m.y + 12);
    }

    _renderStigmergy() {
      const ctx = this.sCtx;
      this._drawFloor(ctx, 'rgba(56, 189, 248, 0.065)');

      this.sGrid.render(ctx, false);

      ctx.fillStyle = 'rgba(56, 189, 248, 0.1)';
      ctx.fillRect(this.w - 40, this.h * 0.5 - 40, 36, 80);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(this.w - 40, this.h * 0.5 - 40, 36, 80);
      ctx.fillStyle = '#38BDF8';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('MERGE', this.w - 22, this.h * 0.5 + 3);

      for (const t of this.sTasks) global.AntSprites.drawProp(ctx, 'codeTile', t.x, t.y, 1.5, false);

      for (const a of this.sAgents) {
        if (a.dead > 0) {
          ctx.strokeStyle = '#34D399';
          ctx.strokeRect(Math.round(a.x - 5), Math.round(a.y - 5), 10, 10);
          continue;
        }
        const key = a.role === 'scout' ? 'scout' : (a.carrying ? 'worker' : 'workerRoam');
        global.AntSprites.drawSpecimen(ctx, key, a.frame, a.x, a.y, 1.5, Math.cos(a.angle) < 0, false);
      }

      for (const p of this.sParticles) {
        ctx.fillStyle = p.color;
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
      }
    }
  }

  global.ContrastArena = ContrastArena;
})(window);

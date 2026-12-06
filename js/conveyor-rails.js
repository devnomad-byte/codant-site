/**
 * ant — Living Pixel Conveyor Dividers
 * Section dividers that operate as subtle precision factory conveyor rails
 * with worker/scout ants hauling </> blocks and pulsing pheromone greetings on pass-by.
 */
(function (global) {
  'use strict';

  class ConveyorRail {
    constructor(canvas, config) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.dir = (config && config.dir) || 1; // 1 = right, -1 = left
      this.accent = (config && config.accent) || '#FF8A1F';
      this.label = (config && config.label) || 'PIPELINE RAIL';

      this.w = 1200;
      this.h = 38;
      this.offset = 0;
      this.tick = 0;
      this.visible = true;
      this.paused = false;

      this.runners = [];
      this.pulses = [];

      this._resize();
      this._initRunners();
      window.addEventListener('resize', () => this._resize());
    }

    _resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = Math.max(320, Math.floor(rect.width));
      this.h = 38;
      this.canvas.width = Math.floor(this.w * dpr);
      this.canvas.height = Math.floor(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
    }

    _initRunners() {
      this.runners = [];
      const count = 5;
      for (let i = 0; i < count; i++) {
        const goRight = i % 2 === 0 ? this.dir > 0 : this.dir < 0;
        const role = i === 0 ? 'scout' : (i === 4 ? 'nurse' : 'worker');
        this.runners.push({
          role,
          x: (this.w / count) * i + 40,
          speed: (role === 'scout' ? 1.55 : 1.0) * (goRight ? 1 : -1),
          frame: i % 4,
          greetCooldown: 0,
        });
      }
    }

    update() {
      if (!this.visible || this.paused) return;
      this.tick++;

      if (this.tick % 2 === 0) {
        this.offset = (this.offset + this.dir * 2 + 24) % 24;
      }

      for (const r of this.runners) {
        r.x += r.speed;
        if (r.greetCooldown > 0) r.greetCooldown--;
        if (this.tick % 6 === 0) r.frame = (r.frame + 1) % 4;
        if (r.x > this.w + 32) r.x = -32;
        if (r.x < -32) r.x = this.w + 32;
      }

      // When two opposing ants pass each other, emit a crisp pheromone touch pulse
      for (let i = 0; i < this.runners.length; i++) {
        for (let j = i + 1; j < this.runners.length; j++) {
          const a = this.runners[i];
          const b = this.runners[j];
          if (a.greetCooldown === 0 && b.greetCooldown === 0 && Math.abs(a.x - b.x) < 16) {
            a.greetCooldown = 90;
            b.greetCooldown = 90;
            this.pulses.push({ x: (a.x + b.x) / 2, life: 22 });
          }
        }
      }

      for (let i = this.pulses.length - 1; i >= 0; i--) {
        this.pulses[i].life--;
        if (this.pulses[i].life <= 0) this.pulses.splice(i, 1);
      }
    }

    render() {
      if (!this.visible) return;
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;

      // Industrial recessed rail bed
      ctx.fillStyle = '#0B0D11';
      ctx.fillRect(0, 0, w, h);

      // Upper & lower steel rails
      ctx.fillStyle = '#222731';
      ctx.fillRect(0, 0, w, 2);
      ctx.fillRect(0, h - 2, w, 2);

      // Stepping conveyor links
      ctx.fillStyle = '#151921';
      for (let x = this.offset - 24; x < w + 24; x += 24) {
        ctx.fillRect(Math.round(x), 7, 10, h - 14);
      }

      // Faint center guide stripe
      ctx.fillStyle = 'rgba(58, 65, 78, 0.35)';
      ctx.fillRect(0, Math.floor(h / 2), w, 1);

      // Runners
      for (const r of this.runners) {
        global.AntSprites.draw(ctx, r.role, r.frame, r.x, h / 2 + 1, 1.15, r.speed < 0, false);
      }

      // Antenna pheromone greeting pulses
      for (const p of this.pulses) {
        const prog = 1 - p.life / 22;
        ctx.save();
        ctx.strokeStyle = this.accent;
        ctx.globalAlpha = 1 - prog;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(
          Math.round(p.x - 4 - prog * 12),
          Math.round(h / 2 - 4 - prog * 10),
          Math.round(8 + prog * 24),
          Math.round(8 + prog * 20)
        );
        ctx.restore();
      }
    }
  }

  global.ConveyorRail = ConveyorRail;
})(window);

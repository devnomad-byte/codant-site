/**
 * ant — Luminous Stigmergy Pheromone Engine (Zed Midnight Slate Edition)
 * Combines subtle atmospheric light bloom with razor-sharp quantized pixel dots
 * in luminous amber (work), electric sky-cyan (scout), and signal crimson (alert).
 */
(function (global) {
  'use strict';

  class PheromoneGrid {
    constructor(cols, rows, cellSize) {
      this.cols = cols;
      this.rows = rows;
      this.cellSize = cellSize;
      const len = cols * rows;
      this.work = new Float32Array(len);
      this.scout = new Float32Array(len);
      this.alert = new Float32Array(len);

      this._tmpWork = new Float32Array(len);
      this._tmpScout = new Float32Array(len);
      this._tmpAlert = new Float32Array(len);

      this.decayRate = 0.986;
      this.diffuseRate = 0.085;
      this.entropy = 0;
    }

    resize(cols, rows, cellSize) {
      if (cols === this.cols && rows === this.rows && cellSize === this.cellSize) return;
      this.cols = cols;
      this.rows = rows;
      this.cellSize = cellSize;
      const len = cols * rows;
      this.work = new Float32Array(len);
      this.scout = new Float32Array(len);
      this.alert = new Float32Array(len);
      this._tmpWork = new Float32Array(len);
      this._tmpScout = new Float32Array(len);
      this._tmpAlert = new Float32Array(len);
    }

    clear() {
      this.work.fill(0);
      this.scout.fill(0);
      this.alert.fill(0);
    }

    depositWorld(wx, wy, channel, amount, radiusCells = 1) {
      const cx = Math.floor(wx / this.cellSize);
      const cy = Math.floor(wy / this.cellSize);
      const arr = this[channel];
      if (!arr) return;

      for (let dy = -radiusCells; dy <= radiusCells; dy++) {
        const y = cy + dy;
        if (y < 0 || y >= this.rows) continue;
        for (let dx = -radiusCells; dx <= radiusCells; dx++) {
          const x = cx + dx;
          if (x < 0 || x >= this.cols) continue;
          const dist = Math.hypot(dx, dy);
          if (dist > radiusCells + 0.35) continue;
          const falloff = 1 - dist / (radiusCells + 1);
          const idx = y * this.cols + x;
          arr[idx] = Math.min(1, arr[idx] + amount * falloff);
        }
      }
    }

    senseGradient(wx, wy, channel, forwardAngle) {
      const cx = Math.floor(wx / this.cellSize);
      const cy = Math.floor(wy / this.cellSize);
      const arr = this[channel];
      if (!arr) return { vx: 0, vy: 0, strength: 0 };

      let vx = 0;
      let vy = 0;
      let maxVal = 0;
      const fx = Math.cos(forwardAngle);
      const fy = Math.sin(forwardAngle);

      for (let dy = -2; dy <= 2; dy++) {
        const y = cy + dy;
        if (y < 0 || y >= this.rows) continue;
        for (let dx = -2; dx <= 2; dx++) {
          if (dx === 0 && dy === 0) continue;
          const x = cx + dx;
          if (x < 0 || x >= this.cols) continue;
          const v = arr[y * this.cols + x];
          if (v < 0.02) continue;
          const len = Math.hypot(dx, dy);
          const nx = dx / len;
          const ny = dy / len;
          const dot = nx * fx + ny * fy;
          const coneWeight = dot > -0.35 ? 1 + Math.max(0, dot) * 0.8 : 0.25;
          vx += nx * v * coneWeight;
          vy += ny * v * coneWeight;
          if (v > maxVal) maxVal = v;
        }
      }
      return { vx, vy, strength: maxVal };
    }

    step(customDecay) {
      const decay = customDecay !== undefined ? customDecay : this.decayRate;
      const diff = this.diffuseRate;
      const cols = this.cols;
      const rows = this.rows;

      const stepChannel = (src, dst, chDecay) => {
        let sum = 0;
        for (let y = 0; y < rows; y++) {
          const rowOff = y * cols;
          const upOff = y > 0 ? (y - 1) * cols : rowOff;
          const dnOff = y < rows - 1 ? (y + 1) * cols : rowOff;
          for (let x = 0; x < cols; x++) {
            const idx = rowOff + x;
            const c = src[idx];
            const l = x > 0 ? src[idx - 1] : c;
            const r = x < cols - 1 ? src[idx + 1] : c;
            const u = src[upOff + x];
            const d = src[dnOff + x];
            const avg = (l + r + u + d) * 0.25;
            let val = (c * (1 - diff) + avg * diff) * chDecay;
            if (val < 0.008) val = 0;
            dst[idx] = val;
            sum += val;
          }
        }
        return sum;
      };

      const sWork = stepChannel(this.work, this._tmpWork, decay);
      const sScout = stepChannel(this.scout, this._tmpScout, decay * 0.994);
      const sAlert = stepChannel(this.alert, this._tmpAlert, decay * 0.988);

      let t = this.work; this.work = this._tmpWork; this._tmpWork = t;
      t = this.scout; this.scout = this._tmpScout; this._tmpScout = t;
      t = this.alert; this.alert = this._tmpAlert; this._tmpAlert = t;

      this.entropy = Math.min(1, (sWork + sScout * 0.8 + sAlert * 1.4) / (Math.max(1, cols * rows) * 0.14));
    }

    render(ctx, xrayMode) {
      const cs = this.cellSize;
      const cols = this.cols;
      const rows = this.rows;
      const work = this.work;
      const scout = this.scout;
      const alert = this.alert;

      for (let y = 0; y < rows; y++) {
        const rowOff = y * cols;
        const cy = y * cs + cs * 0.5;
        for (let x = 0; x < cols; x++) {
          const idx = rowOff + x;
          const w = work[idx];
          const s = scout[idx];
          const a = alert[idx];
          if (w < 0.025 && s < 0.025 && a < 0.025) continue;

          const cx = x * cs + cs * 0.5;
          let intensity = w;
          let rgb = '255, 146, 43'; // Luminous amber

          if (a >= w && a >= s && a > 0.03) {
            intensity = a;
            rgb = '255, 59, 92';    // Alert crimson
          } else if (s > w && s > 0.03) {
            intensity = s;
            rgb = '56, 189, 248';   // Zed electric sky-cyan
          }

          // Subtle luminous cell halo
          const haloAlpha = Math.min(xrayMode ? 0.34 : 0.18, intensity * (xrayMode ? 0.42 : 0.24));
          ctx.fillStyle = `rgba(${rgb}, ${haloAlpha.toFixed(2)})`;
          ctx.fillRect(x * cs, y * cs, cs, cs);

          // Quantized crisp inner pixel dot
          let dot = 2;
          if (intensity > 0.55) dot = Math.min(cs - 2, 6);
          else if (intensity > 0.25) dot = 4;

          const coreAlpha = Math.min(0.95, 0.28 + intensity * 0.72);
          ctx.fillStyle = `rgba(${rgb}, ${coreAlpha.toFixed(2)})`;
          ctx.fillRect(Math.round(cx - dot / 2), Math.round(cy - dot / 2), dot, dot);

          // Radiant white-gold pinpoint at peak density
          if (intensity > 0.65) {
            ctx.fillStyle = 'rgba(255, 245, 220, 0.9)';
            ctx.fillRect(Math.round(cx - 1), Math.round(cy - 1), 2, 2);
          }
        }
      }
    }
  }

  global.PheromoneGrid = PheromoneGrid;
})(window);

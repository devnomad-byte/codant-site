/**
 * ant — Interactive Colony Schematic Map (Scheme B: Swiss Archival Drafting Paper)
 */
(function (global) {
  'use strict';

  const SECTORS = [
    { id: 'home',   num: '01', title: '活态工坊', en: 'LIVE FOUNDRY',     nx: 0.27, ny: 0.32, color: '#EB6D0A', sprite: 'worker' },
    { id: 'castes', num: '02', title: '蚁阶图鉴', en: 'SPECIMEN MANUAL',  nx: 0.72, ny: 0.28, color: '#1B1917', sprite: 'queen' },
    { id: 'hunt',   num: '03', title: '围猎剧场', en: 'SWARM HUNT',       nx: 0.69, ny: 0.71, color: '#D93025', sprite: 'army' },
    { id: 'bench',  num: '04', title: '去中心实验', en: 'NO ORCHESTRATOR', nx: 0.27, ny: 0.69, color: '#0D8A72', sprite: 'scout' },
  ];

  const LINKS = [
    [0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3],
  ];

  class NavBlueprintMap {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks || {};
      this.w = 720;
      this.h = 540;
      this.tick = 0;
      this.active = false;
      this.hoveredId = null;

      this.commuters = [];
      for (let i = 0; i < 12; i++) {
        const link = LINKS[i % LINKS.length];
        const roles = ['worker', 'scout', 'soldier', 'nurse', 'army'];
        this.commuters.push({
          from: link[0],
          to: link[1],
          t: Math.random(),
          dir: i % 2 === 0 ? 1 : -1,
          speed: 0.0032 + Math.random() * 0.0028,
          role: roles[i % roles.length],
          frame: i % 2,
        });
      }

      this._resize();
      this._bindEvents();
      window.addEventListener('resize', () => this._resize());
    }

    _resize() {
      if (!this.canvas.parentElement) return;
      const rect = this.canvas.parentElement.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = Math.floor(rect.width);
      this.h = Math.floor(rect.height);
      this.canvas.width = Math.floor(this.w * dpr);
      this.canvas.height = Math.floor(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
    }

    refreshSize() { this._resize(); }
    setHovered(id) { this.hoveredId = id; }

    _nodePos(sec) {
      return { x: Math.round(sec.nx * this.w), y: Math.round(sec.ny * this.h) };
    }

    _bindEvents() {
      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        return {
          x: ((e.clientX - rect.left) / rect.width) * this.w,
          y: ((e.clientY - rect.top) / rect.height) * this.h,
        };
      };

      this.canvas.addEventListener('mousemove', (e) => {
        const p = getPos(e);
        let found = null;
        for (const s of SECTORS) {
          const np = this._nodePos(s);
          if (Math.hypot(p.x - np.x, p.y - np.y) < 62) { found = s.id; break; }
        }
        this.hoveredId = found;
        this.canvas.style.cursor = found ? 'pointer' : 'default';
        if (this.cb.onHover) this.cb.onHover(found);
      });

      this.canvas.addEventListener('click', (e) => {
        const p = getPos(e);
        for (const s of SECTORS) {
          const np = this._nodePos(s);
          if (Math.hypot(p.x - np.x, p.y - np.y) < 62) {
            if (this.cb.onSelect) this.cb.onSelect(s.id);
            break;
          }
        }
      });
    }

    update() {
      if (!this.active) return;
      this.tick++;
      for (const c of this.commuters) {
        c.t += c.speed * c.dir;
        if (c.t >= 1) { c.t = 1; c.dir = -1; }
        else if (c.t <= 0) { c.t = 0; c.dir = 1; }
        if (this.tick % 7 === 0) c.frame = (c.frame + 1) % 2;
      }
    }

    render() {
      if (!this.active) return;
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;

      // Archival warm drafting paper
      ctx.fillStyle = '#ECE8DF';
      ctx.fillRect(0, 0, w, h);

      // Precision 32px technical paper grid
      ctx.strokeStyle = 'rgba(27, 25, 23, 0.075)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 32) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); }
      for (let y = 0; y <= h; y += 32) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); }
      ctx.stroke();

      // Central compass calibration circle
      const mx = Math.round(w * 0.5);
      const my = Math.round(h * 0.5);
      ctx.strokeStyle = 'rgba(27, 25, 23, 0.14)';
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(mx, my, Math.min(w, h) * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw schematic conduits
      for (const [aIdx, bIdx] of LINKS) {
        const sA = SECTORS[aIdx];
        const sB = SECTORS[bIdx];
        const pA = this._nodePos(sA);
        const pB = this._nodePos(sB);
        const isLit = this.hoveredId === sA.id || this.hoveredId === sB.id;

        ctx.strokeStyle = isLit ? 'rgba(217, 48, 37, 0.18)' : 'rgba(27, 25, 23, 0.08)';
        ctx.lineWidth = isLit ? 12 : 8;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.stroke();

        ctx.save();
        ctx.strokeStyle = isLit ? '#D93025' : 'rgba(27, 25, 23, 0.28)';
        ctx.lineWidth = isLit ? 1.5 : 1;
        ctx.setLineDash([6, 8]);
        ctx.lineDashOffset = -(this.tick * 0.65);
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.stroke();
        ctx.restore();
      }

      // Pixel bio-mech commuters crawling along conduits
      for (const c of this.commuters) {
        const pA = this._nodePos(SECTORS[c.from]);
        const pB = this._nodePos(SECTORS[c.to]);
        const x = pA.x + (pB.x - pA.x) * c.t;
        const y = pA.y + (pB.y - pA.y) * c.t;
        const vx = (pB.x - pA.x) * c.dir;
        global.AntSprites.draw(ctx, c.role, c.frame, x, y, 1.5, vx < 0, false);
      }

      // 4 Architectural Sector Chambers
      for (const s of SECTORS) {
        const p = this._nodePos(s);
        const isHov = this.hoveredId === s.id;
        const boxW = isHov ? 124 : 112;
        const boxH = isHov ? 92 : 84;

        // Hard drafting drop shadow
        ctx.fillStyle = isHov ? 'rgba(217, 48, 37, 0.16)' : 'rgba(27, 25, 23, 0.10)';
        ctx.fillRect(p.x - boxW / 2 + 4, p.y - boxH / 2 + 4, boxW, boxH);

        // Chamber matte white plate
        ctx.fillStyle = '#F6F3EC';
        ctx.fillRect(p.x - boxW / 2, p.y - boxH / 2, boxW, boxH);
        ctx.strokeStyle = isHov ? '#D93025' : '#1B1917';
        ctx.lineWidth = isHov ? 2 : 1.25;
        ctx.strokeRect(p.x - boxW / 2, p.y - boxH / 2, boxW, boxH);

        // Solid index tab
        ctx.fillStyle = isHov ? '#D93025' : '#1B1917';
        ctx.fillRect(p.x - boxW / 2, p.y - boxH / 2, 26, 17);
        ctx.fillStyle = '#FAF8F3';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(s.num, p.x - boxW / 2 + 13, p.y - boxH / 2 + 12);

        // Live animated industrial sprite
        const f = Math.floor(this.tick / (isHov ? 8 : 16)) % 2;
        const sc = s.sprite === 'queen' ? 1.5 : 2;
        global.AntSprites.draw(ctx, s.sprite, f, p.x, p.y + 4, sc, false, false);

        // Clean technical title underneath
        ctx.fillStyle = isHov ? '#D93025' : '#1B1917';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(s.en, p.x, p.y + boxH / 2 + 18);
      }

      // Sheet registration stamps
      ctx.fillStyle = '#847E75';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('FIG.00 // COLONY SCHEMATIC TOPOLOGY · SCALE 1:100', 18, 24);
      ctx.textAlign = 'right';
      ctx.fillText('SELECT CHAMBER TO ENTER', w - 18, h - 16);
    }
  }

  NavBlueprintMap.SECTORS = SECTORS;
  global.NavBlueprintMap = NavBlueprintMap;
})(window);

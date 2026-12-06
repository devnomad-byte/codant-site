/**
 * ant — Caste Specimen CAD Inspector (Zed Blue-Black Illuminated Edition)
 */
(function (global) {
  'use strict';

  const text = global.CodantText;

  const CASTES = [
    {
      id: 'worker',
      code: 'WORKER-IO',
      name: text('工蚁'),
      en: 'Parallel Execution Unit',
      badge: 'CORE CARRIER · </>',
      spriteKey: 'worker',
      idleKey: 'workerIdle',
      accent: '#FF8B36',
      pheromone: text('任务卡 · 候选差异'),
      authority: text('按授权执行'),
      roleSummary: text('工蚁使用获准的工具准备改动。比如调整导出的默认编码，并将可独立处理的测试交给范围明确的子任务。'),
      callouts: [
        { ox: -25, oy: -4,  lx: -152, ly: -100, label: 'NARROW WAIST' },
        { ox: 103, oy: -64, lx: 156,  ly: -110, label: 'ANTENNA' },
        { ox: -65, oy: 0,   lx: -156, ly: 82,   label: 'STRIPED ABDOMEN' },
      ],
      specs: [
        { label: text('并行吞吐 / THROUGHPUT'), val: 94 },
        { label: text('局部自治 / AUTONOMY'), val: 90 },
        { label: text('信息素响应 / SENSITIVITY'), val: 96 },
        { label: text('单点容错 / RESILIENCE'), val: 98 },
      ],
      logs: [
        '[WORKER] claimed a task lease',
        '[WORKER] loaded the assigned file scope',
        '[WORKER] prepared a candidate diff',
        '[WORKER] handed results back to the parent task',
      ],
    },
    {
      id: 'queen',
      code: 'QUEEN-00',
      name: text('蚁后'),
      en: 'Lifecycle Controller',
      badge: 'LIFECYCLE',
      spriteKey: 'queen',
      idleKey: 'queen',
      accent: '#FFD34D',
      pheromone: text('智能体注册表'),
      authority: text('生命周期管理'),
      roleSummary: text('蚁后在本地后台注册智能体、处理取消和回收空闲实例。任务调度器依据任务看板及当前容量派工。'),
      callouts: [
        { ox: 68,  oy: -39, lx: 148,  ly: -118, label: 'QUEEN CREST' },
        { ox: -76, oy: -9,  lx: -160, ly: -86,  label: 'QUEEN ABDOMEN' },
        { ox: 18,  oy: -4,  lx: 152,  ly: 92,   label: 'THORAX' },
      ],
      specs: [
        { label: text('孵化弹性 / SPAWN ELASTICITY'), val: 98 },
        { label: text('中心控制权 / COMMAND AUTH'), val: 0 },
        { label: text('契约一致性 / SPEC FIDELITY'), val: 100 },
        { label: text('生命周期治理 / LIFECYCLE'), val: 95 },
      ],
      logs: [
        '[QUEEN] registered a scout instance',
        '[QUEEN] started an assigned worker',
        '[QUEEN] received a cancellation request',
        '[QUEEN] reclaimed an idle instance',
      ],
    },
    {
      id: 'scout',
      code: 'SCOUT-RX',
      name: text('侦察蚁'),
      en: 'Codebase Recon Probe',
      badge: 'LIDAR VISOR · READ-ONLY',
      spriteKey: 'scout',
      idleKey: 'scout',
      accent: '#37CBFF',
      pheromone: text('文件线索 · 调查记录'),
      authority: text('只读调查'),
      roleSummary: text('侦察蚁用只读工具调查仓库。比如找出默认编码在哪加载、经过哪些调用、已有测试覆盖哪里，再将线索交回父任务。'),
      callouts: [
        { ox: 103, oy: -64, lx: 150,  ly: -114, label: 'ANTENNA' },
        { ox: 68,  oy: -4,  lx: 154,  ly: 46,   label: 'SCOUT HEAD' },
        { ox: -59, oy: -4,  lx: -158, ly: -70,  label: 'ABDOMEN' },
      ],
      specs: [
        { label: text('探索速度 / RECON SPEED'), val: 99 },
        { label: text('上下文效率 / TOKEN LEAN'), val: 95 },
        { label: text('热区精准度 / HIT RATE'), val: 92 },
        { label: text('写入权限 / WRITE IMPACT'), val: 5 },
      ],
      logs: [
        '[SCOUT] inspected the workspace read-only',
        '[SCOUT] located the relevant module',
        '[SCOUT] identified existing tests',
        '[SCOUT] returned findings to the parent task',
      ],
    },
    {
      id: 'soldier',
      code: 'SOLDIER-SEC',
      name: text('兵蚁'),
      en: 'Candidate Reviewer',
      badge: 'CANDIDATE REVIEW',
      spriteKey: 'soldier',
      idleKey: 'soldier',
      accent: '#FF536B',
      pheromone: text('结构化审查报告'),
      authority: text('独立审查'),
      roleSummary: text('兵蚁独立审查候选差异。例如检查编码改动是否遗漏旧文件兼容。运行时对同一个候选运行选定检查并保留结果。'),
      callouts: [
        { ox: 103, oy: -18, lx: 158,  ly: -82,  label: 'MANDIBLES' },
        { ox: 9,   oy: -20, lx: -138, ly: -112, label: 'THORAX' },
        { ox: -59, oy: -4,  lx: -154, ly: 82,   label: 'ABDOMEN' },
      ],
      specs: [
        { label: text('防线强度 / SANDBOX ARMOR'), val: 99 },
        { label: text('审查严苛度 / REVIEW STRICT'), val: 96 },
        { label: text('告警集结 / ALERT SPEED'), val: 92 },
        { label: text('回滚精度 / ROLLBACK GUARD'), val: 94 },
      ],
      logs: [
        '[SOLDIER] loaded the candidate diff',
        '[SOLDIER] compared the diff with task requirements',
        '[SOLDIER] recorded a structured review finding',
        '[RUNTIME] attached the selected check result',
      ],
    },
    {
      id: 'nurse',
      code: 'NURSE-GC',
      name: text('保育蚁'),
      en: 'Memory Maintainer',
      badge: 'SESSION MEMORY',
      spriteKey: 'nurse',
      idleKey: 'nurse',
      accent: '#A4F452',
      pheromone: text('项目或用户记忆'),
      authority: text('后台记忆任务'),
      roleSummary: text('保育蚁从已结束的会话提取可复用的知识，例如仓库的构建命令或已确认的工程约定，并按范围整理为记忆。'),
      callouts: [
        { ox: -9,  oy: -31, lx: -150, ly: -108, label: 'NURSE PACK' },
        { ox: 103, oy: -64, lx: 150,  ly: -104, label: 'ANTENNA' },
        { ox: 68,  oy: -4,  lx: 154,  ly: 66,   label: 'NURSE HEAD' },
      ],
      specs: [
        { label: text('上下文压缩 / COMPACTION'), val: 97 },
        { label: text('故障自愈 / SELF-HEAL'), val: 96 },
        { label: text('记忆保真 / MEMORY CARE'), val: 93 },
        { label: text('资源回收 / GC EFFICIENCY'), val: 95 },
      ],
      logs: [
        '[NURSE] received a finished session for memory work',
        '[NURSE] extracted a reusable project note',
        '[NURSE] reconciled related memory entries',
        '[NURSE] recorded the memory update',
      ],
    },
    {
      id: 'army',
      code: 'ARMY-SWARM',
      name: text('围猎队形'),
      en: 'Swarm Hunt',
      badge: 'HUNT SCENARIO',
      spriteKey: 'army',
      idleKey: 'army',
      accent: '#B684FF',
      pheromone: text('任务树 · 验收证据'),
      authority: text('多角色协作场景'),
      roleSummary: text('围猎队形表现侦察、执行和审查如何围绕一个跨文件任务协作。可用 codant hunt 提交目标并查看任务成果。'),
      callouts: [
        { ox: -54, oy: -8,  lx: -150, ly: -108, label: 'WORKER ABDOMEN' },
        { ox: 99,  oy: 9,   lx: 158,  ly: 66,   label: 'MANDIBLES' },
        { ox: 103, oy: -64, lx: 152,  ly: -112, label: 'ANTENNA' },
      ],
      specs: [
        { label: text('集群爆发力 / BURST POWER'), val: 100 },
        { label: text('合围协同 / ENCIRCLEMENT'), val: 98 },
        { label: text('复杂度吞噬 / DECOMPOSITION'), val: 97 },
        { label: text('任务收敛速 / CONVERGENCE'), val: 96 },
      ],
      logs: [
        '[HUNT] accepted an explicit task',
        '[HUNT] delegated independent subtasks',
        '[HUNT] collected findings and candidate changes',
        '[HUNT] reported results and acceptance evidence',
      ],
    },
  ];

  class CasteFoundry {
    constructor(canvas, els) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.els = els;
      this.activeIdx = 0;
      this.viewMode = 'work';
      this.showPixelGrid = true;
      this.tick = 0;
      this.visible = false;
      this.paused = false;
      this.fxParticles = [];
      this.w = 600;
      this.h = 440;

      this._resize();
      this._renderTabs();
      this.selectCaste(0);
      window.addEventListener('resize', () => this._resize());
    }

    _resize() {
      if (!this.canvas.parentElement) return;
      const rect = this.canvas.parentElement.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = Math.max(260, Math.floor(rect.width));
      this.h = Math.max(280, Math.floor(rect.height));
      this.canvas.width = Math.floor(this.w * dpr);
      this.canvas.height = Math.floor(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
    }

    refreshSize() { this._resize(); }

    _renderTabs() {
      if (!this.els.tabsContainer) return;
      this.els.tabsContainer.innerHTML = '';
      CASTES.forEach((c, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'caste-tab';
        btn.dataset.idx = idx;
        btn.innerHTML = `
          <span class="caste-tab-dot" style="background:${c.accent}"></span>
          <span class="caste-tab-meta">
            <span class="caste-tab-code">${c.code}</span>
            <span class="caste-tab-name">${c.name}</span>
          </span>
        `;
        btn.addEventListener('click', () => this.selectCaste(idx));
        this.els.tabsContainer.appendChild(btn);
      });
    }

    selectCaste(idx) {
      this.activeIdx = idx;
      this.fxParticles = [];
      const c = CASTES[idx];

      if (this.els.tabsContainer) {
        this.els.tabsContainer.querySelectorAll('.caste-tab').forEach((el, i) => {
          el.classList.toggle('is-active', i === idx);
        });
      }
      if (this.els.code) this.els.code.textContent = c.code;
      if (this.els.badge) {
        this.els.badge.textContent = c.badge;
        this.els.badge.style.borderColor = `${c.accent}88`;
        this.els.badge.style.color = c.accent;
      }
      if (this.els.name) this.els.name.textContent = `${c.name} · ${c.en}`;
      if (this.els.summary) this.els.summary.textContent = c.roleSummary;
      if (this.els.pheromone) this.els.pheromone.textContent = c.pheromone;
      if (this.els.authority) this.els.authority.textContent = c.authority;

      if (this.els.specs) {
        this.els.specs.innerHTML = c.specs.map((s) => `
          <div class="spec-bar-row">
            <div class="spec-bar-head">
              <span>${s.label}</span>
              <span class="spec-bar-val">${String(s.val).padStart(2, '0')}</span>
            </div>
            <div class="spec-bar-track">
              <div class="spec-bar-fill" style="width:${s.val}%; background:${c.accent}"></div>
            </div>
          </div>`).join('');
      }
      if (this.els.logs) {
        this.els.logs.innerHTML = c.logs.map((line) => `<div class="log-line">${line}</div>`).join('');
      }
    }

    setViewMode(mode) { this.viewMode = mode; }
    togglePixelGrid() { this.showPixelGrid = !this.showPixelGrid; return this.showPixelGrid; }

    update() {
      if (!this.visible || this.paused) return;
      this.tick++;

      const c = CASTES[this.activeIdx];
      const cx = this.w / 2;
      const cy = this.h / 2 + 6;

      if (this.viewMode === 'work') {
        if (c.id === 'scout' && this.tick % 32 === 0) {
          this.fxParticles.push({ x: cx + 64, y: cy - 70, r: 8, life: 42, color: '#38BDF8', kind: 'radar' });
        } else if (c.id === 'queen' && this.tick % 54 === 0) {
          this.fxParticles.push({ x: cx - 70, y: cy + 32, vx: -1.1, vy: 0.15, life: 56, kind: 'egg' });
        } else if (c.id === 'nurse' && this.tick % 24 === 0) {
          this.fxParticles.push({ x: cx - 18 + (Math.random() - 0.5) * 32, y: cy - 42, vx: 0, vy: -0.9, life: 28, color: '#34D399', kind: 'cross' });
        } else if (c.id === 'army' && this.tick % 8 === 0) {
          this.fxParticles.push({ x: cx - 76, y: cy + (Math.random() - 0.5) * 44, vx: -2.8, vy: 0, life: 18, color: '#FF922B', kind: 'streak' });
        }
      }

      for (let i = this.fxParticles.length - 1; i >= 0; i--) {
        const p = this.fxParticles[i];
        if (p.vx) p.x += p.vx;
        if (p.vy) p.y += p.vy;
        if (p.r !== undefined) p.r += 2.0;
        p.life--;
        if (p.life <= 0) this.fxParticles.splice(i, 1);
      }
    }

    render() {
      if (!this.visible) return;
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      const c = CASTES[this.activeIdx];
      const xray = this.viewMode === 'xray';

      ctx.fillStyle = xray ? '#07101F' : '#090D14';
      ctx.fillRect(0, 0, w, h);

      // Subtle overhead workshop tungsten spot (zero AI neon blue glow!)
      const cx = Math.round(w / 2);
      const cy = Math.round(h / 2 + 6);
      const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.min(w, h) * 0.48);
      glow.addColorStop(0, xray ? 'rgba(148, 163, 184, 0.14)' : 'rgba(245, 208, 138, 0.08)');
      glow.addColorStop(1, 'rgba(9, 13, 20, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      const baseMax = Math.min(w, h);
      const scale = c.id === 'queen' ? (baseMax > 400 ? 6 : 5) : (baseMax > 400 ? 8 : 6);

      if (this.showPixelGrid) {
        ctx.strokeStyle = xray ? 'rgba(56, 189, 248, 0.12)' : 'rgba(100, 142, 214, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x <= w; x += scale * 2) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); }
        for (let y = 0; y <= h; y += scale * 2) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); }
        ctx.stroke();
      }

      // Datum axes
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.12)';
      ctx.beginPath();
      ctx.moveTo(cx + 0.5, 24); ctx.lineTo(cx + 0.5, h - 24);
      ctx.moveTo(24, cy + 0.5); ctx.lineTo(w - 24, cy + 0.5);
      ctx.stroke();

      ctx.save();
      ctx.strokeStyle = `${c.accent}33`;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w, h) * 0.30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const spriteKey = this.viewMode === 'idle' ? c.idleKey : c.spriteKey;
      const frameRate = this.viewMode === 'idle' ? 28 : (c.id === 'army' ? 7 : 12);
      const frame = Math.floor(this.tick / frameRate) % 2;
      const bobY = this.viewMode === 'work' ? Math.round(Math.sin(this.tick * 0.16) * 2) : 0;

      global.AntSprites.drawSpecimen(ctx, spriteKey, frame, cx, cy + bobY, scale, false, xray);

      // Luminous CAD Technical Callout Lines (clamped cleanly inside viewport)
      if (w > 420 && c.callouts) {
        ctx.font = '600 9.5px "JetBrains Mono", monospace';
        const spread = Math.min(1, (w - 180) / 360);
        for (const call of c.callouts) {
          const sx = Math.round(cx + call.ox * (scale / 9));
          const sy = Math.round(cy + call.oy * (scale / 9) + bobY);
          const lx = Math.round(cx + call.lx * (scale / 9) * 0.72 * spread);
          const ly = Math.round(cy + call.ly * (scale / 9) * 0.92);
          const dir = lx >= cx ? 1 : -1;
          const endX = Math.max(12, Math.min(w - 12, lx + dir * 16));

          ctx.strokeStyle = 'rgba(147, 197, 253, 0.34)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx, sy); ctx.lineTo(lx, ly); ctx.lineTo(endX, ly);
          ctx.stroke();

          ctx.fillStyle = c.accent;
          ctx.fillRect(sx - 2, sy - 2, 4, 4);

          ctx.fillStyle = '#CBD5E1';
          ctx.textAlign = dir > 0 ? 'left' : 'right';
          const textX = dir > 0 ? Math.min(w - 12, endX + 5) : Math.max(12, endX - 5);
          ctx.fillText(call.label, textX, ly + 3);
        }
      }

      for (const p of this.fxParticles) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life / 18);
        if (p.kind === 'radar') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(Math.round(p.x), Math.round(p.y), Math.round(p.r), -Math.PI * 0.85, Math.PI * 0.15);
          ctx.stroke();
        } else if (p.kind === 'egg') {
          global.AntSprites.drawProp(ctx, 'eggCapsule', p.x, p.y, 3, xray);
        } else if (p.kind === 'cross') {
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x - 5), Math.round(p.y - 1), 10, 2);
          ctx.fillRect(Math.round(p.x - 1), Math.round(p.y - 5), 2, 10);
        } else if (p.kind === 'streak') {
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 14, 3);
        }
        ctx.restore();
      }

      ctx.fillStyle = '#64748B';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`SPECIMEN // ${c.code} · ${scale}:1`, 16, 22);
      ctx.textAlign = 'right';
      ctx.fillStyle = c.accent;
      ctx.fillText(`VIEW: ${this.viewMode.toUpperCase()}`, w - 16, 22);
    }
  }

  global.CasteFoundry = CasteFoundry;
})(window);

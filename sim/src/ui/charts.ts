// SPDX-License-Identifier: MIT
// High-DPI multi-trace Canvas charts for 24h/48h thermal & energy curves with scrub cursor.

import type { SimParams, SimResult, TimePoint } from '../sim/thermalModel.ts';

function isDarkMode(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function setupCanvas(canvas: HTMLCanvasElement, logicalH: number): { ctx: CanvasRenderingContext2D; w: number; h: number } | null {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(300, Math.round(rect.width || 680));
  const h = logicalH;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

export function drawThermalChart(
  canvas: HTMLCanvasElement,
  result: SimResult,
  params: SimParams,
  scrubIndex: number | null
): void {
  const setup = setupCanvas(canvas, 270);
  if (!setup) return;
  const { ctx, w, h } = setup;
  const dark = isDarkMode();

  const pad = { top: 22, right: 18, bottom: 30, left: 46 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  ctx.clearRect(0, 0, w, h);

  const bg = dark ? '#0f172a' : '#f8fafc';
  const gridColor = dark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.09)';
  const textColor = dark ? '#cbd5e1' : '#334155';
  const mutedText = dark ? '#94a3b8' : '#64748b';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const pts = result.points;
  if (pts.length < 2) return;

  const yMin = -6;
  const yMax = Math.max(40, Math.ceil((params.ambientPeakC + 4) / 5) * 5);
  const xOf = (i: number) => pad.left + (i / (pts.length - 1)) * plotW;
  const yOf = (tempC: number) => pad.top + ((yMax - tempC) / (yMax - yMin)) * plotH;

  // Draw state bands along the bottom strip (COOL / SOLAR_PCM / DEFROST / FAULT)
  const bandH = 10;
  const bandY = pad.top + plotH - bandH;
  const stepW = plotW / pts.length + 0.8;
  for (let i = 0; i < pts.length; i += 1) {
    const st = pts[i].state;
    if (st === 'SOLAR_PCM') ctx.fillStyle = 'rgba(245, 158, 11, 0.55)';
    else if (st === 'COOL') ctx.fillStyle = 'rgba(14, 165, 233, 0.45)';
    else if (st === 'DEFROST') ctx.fillStyle = 'rgba(168, 85, 247, 0.55)';
    else if (st === 'FAULT') ctx.fillStyle = 'rgba(239, 68, 68, 0.65)';
    else continue;
    ctx.fillRect(xOf(i), bandY, stepW, bandH);
  }

  // Horizontal grid & Y labels
  ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let t = 0; t <= yMax; t += 10) {
    const y = yOf(t);
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(w - pad.right, y);
    ctx.stroke();
    ctx.fillStyle = mutedText;
    ctx.fillText(`${t}°C`, pad.left - 7, y);
  }

  // Max safe produce ceiling dashed line
  const safeY = yOf(params.maxSafeC);
  ctx.save();
  ctx.strokeStyle = dark ? '#fb7185' : '#e11d48';
  ctx.setLineDash([5, 4]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad.left, safeY);
  ctx.lineTo(w - pad.right, safeY);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = dark ? '#fda4af' : '#be123c';
  ctx.textAlign = 'left';
  ctx.fillText(`Max Safe ${params.maxSafeC.toFixed(1)}°C`, pad.left + 6, safeY - 9);

  // X-axis clock ticks every 6 hours (starting at 06:00)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const totalH = params.durationHours;
  for (let hr = 0; hr <= totalH; hr += 6) {
    const frac = hr / totalH;
    const x = pad.left + frac * plotW;
    ctx.strokeStyle = gridColor;
    ctx.beginPath();
    ctx.moveTo(x, pad.top);
    ctx.lineTo(x, pad.top + plotH);
    ctx.stroke();
    const clockH = (6 + hr) % 24;
    const dayTag = hr >= 24 ? ' D2' : '';
    ctx.fillStyle = mutedText;
    ctx.fillText(`${String(clockH).padStart(2, '0')}:00${dayTag}`, x, pad.top + plotH + 8);
  }

  const drawSeries = (getter: (p: TimePoint) => number, color: string, width: number, dashed = false) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    if (dashed) ctx.setLineDash([4, 3]);
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = xOf(i);
      const y = yOf(getter(p));
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  };

  drawSeries((p) => p.ambientC, dark ? '#f97316' : '#ea580c', 1.6, true);
  if (params.pcmKg > 0) {
    drawSeries((p) => p.pcmC, dark ? '#38bdf8' : '#0284c7', 2.2);
  }
  drawSeries((p) => p.roomC, dark ? '#34d399' : '#059669', 2.6);

  // Scrub cursor
  if (scrubIndex !== null && pts[scrubIndex]) {
    const x = xOf(scrubIndex);
    ctx.strokeStyle = textColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, pad.top);
    ctx.lineTo(x, pad.top + plotH);
    ctx.stroke();
  }
}

export function drawEnergyChart(
  canvas: HTMLCanvasElement,
  result: SimResult,
  params: SimParams,
  scrubIndex: number | null
): void {
  const setup = setupCanvas(canvas, 200);
  if (!setup) return;
  const { ctx, w, h } = setup;
  const dark = isDarkMode();

  const pad = { top: 18, right: 44, bottom: 28, left: 46 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = dark ? '#0f172a' : '#f8fafc';
  ctx.fillRect(0, 0, w, h);

  const pts = result.points;
  if (pts.length < 2) return;

  const xOf = (i: number) => pad.left + (i / (pts.length - 1)) * plotW;
  const yPct = (pct: number) => pad.top + ((100 - pct) / 100) * plotH;
  const maxSolarW = Math.max(500, params.pvKw * 1000);
  const ySolar = (watts: number) => pad.top + ((maxSolarW - watts) / maxSolarW) * plotH;

  const gridColor = dark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.09)';
  const mutedText = dark ? '#94a3b8' : '#64748b';

  // Grid lines 0, 50, 100%
  ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
  for (const pct of [0, 50, 100]) {
    const y = yPct(pct);
    ctx.strokeStyle = gridColor;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(w - pad.right, y);
    ctx.stroke();
    ctx.fillStyle = mutedText;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${pct}%`, pad.left - 7, y);
  }

  // Solar PV area fill
  ctx.save();
  ctx.fillStyle = dark ? 'rgba(250, 204, 21, 0.16)' : 'rgba(245, 158, 11, 0.18)';
  ctx.beginPath();
  ctx.moveTo(xOf(0), pad.top + plotH);
  pts.forEach((p, i) => ctx.lineTo(xOf(i), ySolar(p.solarW)));
  ctx.lineTo(xOf(pts.length - 1), pad.top + plotH);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // PCM Frozen % trace
  if (params.pcmKg > 0) {
    ctx.strokeStyle = dark ? '#38bdf8' : '#0284c7';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = xOf(i);
      const y = yPct(p.pcmFrozenPct);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  // LFP Battery SoC % trace
  ctx.strokeStyle = dark ? '#a78bfa' : '#7c3aed';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  pts.forEach((p, i) => {
    const x = xOf(i);
    const y = yPct(p.battSocPct);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Right-axis label for PV peak
  ctx.fillStyle = dark ? '#fbbf24' : '#b45309';
  ctx.textAlign = 'left';
  ctx.fillText(`${(maxSolarW / 1000).toFixed(1)}kW`, w - pad.right + 5, pad.top + 4);

  // X ticks
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const totalH = params.durationHours;
  for (let hr = 0; hr <= totalH; hr += 6) {
    const x = pad.left + (hr / totalH) * plotW;
    const clockH = (6 + hr) % 24;
    ctx.fillStyle = mutedText;
    ctx.fillText(`${String(clockH).padStart(2, '0')}:00`, x, pad.top + plotH + 7);
  }

  if (scrubIndex !== null && pts[scrubIndex]) {
    const x = xOf(scrubIndex);
    ctx.strokeStyle = dark ? '#e2e8f0' : '#0f172a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, pad.top);
    ctx.lineTo(x, pad.top + plotH);
    ctx.stroke();
  }
}

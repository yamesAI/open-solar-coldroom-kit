// SPDX-License-Identifier: MIT
// Interactive UI controller for Open Solar Cold Room Kit thermal-battery sizing & 24h/48h simulator.

import './style.css';
import { PRESETS } from './sim/presets.ts';
import {
  formatScrLine,
  runThermalSimulation,
  type InsulationType,
  type PcmChemistry,
  type SimParams,
  type SimResult,
  type WeatherProfile,
} from './sim/thermalModel.ts';
import {
  PHOTO_CHECK_PROMPT,
  renderLivePcmRecipe,
  renderShopkeeperCards,
  type SkillTier,
} from './ui/beginnerGuide.ts';
import { drawEnergyChart, drawThermalChart } from './ui/charts.ts';
import { renderColdRoomSchematic } from './ui/schematic.ts';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

let currentParams: SimParams = { ...PRESETS[0].params };
let currentResult: SimResult = runThermalSimulation(currentParams);
let activePresetId = PRESETS[0].id;
let activeSkillFilter: SkillTier = 'all';
let scrubIndex: number | null = null;

function setVal(id: string, val: string): void {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function syncControlsFromParams(): void {
  ($<HTMLSelectElement>('sel-duration')).value = String(currentParams.durationHours);
  ($<HTMLInputElement>('sl-vol')).value = String(currentParams.volumeM3);
  ($<HTMLSelectElement>('sel-insulation')).value = currentParams.insulation;
  ($<HTMLInputElement>('chk-shaded')).checked = currentParams.sunRoofShaded;
  ($<HTMLInputElement>('sl-amb')).value = String(currentParams.ambientPeakC);
  ($<HTMLSelectElement>('sel-weather')).value = currentParams.weather;
  ($<HTMLInputElement>('sl-pv')).value = String(currentParams.pvKw);
  ($<HTMLInputElement>('sl-batt')).value = String(currentParams.batteryKwh);
  ($<HTMLInputElement>('sl-pcm')).value = String(currentParams.pcmKg);
  ($<HTMLSelectElement>('sel-pcm-chem')).value = currentParams.pcmChemistry;
  ($<HTMLInputElement>('sl-comp')).value = String(currentParams.compWatts);
  ($<HTMLInputElement>('sl-target')).value = String(currentParams.targetC);
  ($<HTMLInputElement>('sl-max-safe')).value = String(currentParams.maxSafeC);
  ($<HTMLInputElement>('sl-stored')).value = String(currentParams.storedKg);
  ($<HTMLInputElement>('sl-doors')).value = String(currentParams.doorOpeningsPerDay);
  ($<HTMLInputElement>('chk-door-fault')).checked = currentParams.doorAjarFault;

  setVal('out-vol', `${currentParams.volumeM3} m³`);
  setVal('out-amb', `${currentParams.ambientPeakC} °C`);
  setVal('out-pv', `${currentParams.pvKw.toFixed(1)} kWp`);
  setVal('out-batt', `${currentParams.batteryKwh.toFixed(1)} kWh`);
  setVal('out-pcm', `${currentParams.pcmKg} kg`);
  setVal('out-comp', `${currentParams.compWatts} W`);
  setVal('out-target', `${currentParams.targetC.toFixed(1)} °C`);
  setVal('out-max-safe', `${currentParams.maxSafeC.toFixed(1)} °C`);
  setVal('out-stored', `${currentParams.storedKg} kg`);
  setVal('out-doors', `${currentParams.doorOpeningsPerDay}/day`);
}

function readParamsFromControls(): void {
  currentParams = {
    durationHours: Number(($<HTMLSelectElement>('sel-duration')).value) === 48 ? 48 : 24,
    volumeM3: Number(($<HTMLInputElement>('sl-vol')).value),
    insulation: ($<HTMLSelectElement>('sel-insulation')).value as InsulationType,
    sunRoofShaded: ($<HTMLInputElement>('chk-shaded')).checked,
    ambientPeakC: Number(($<HTMLInputElement>('sl-amb')).value),
    weather: ($<HTMLSelectElement>('sel-weather')).value as WeatherProfile,
    pvKw: Number(($<HTMLInputElement>('sl-pv')).value),
    batteryKwh: Number(($<HTMLInputElement>('sl-batt')).value),
    pcmKg: Number(($<HTMLInputElement>('sl-pcm')).value),
    pcmChemistry: ($<HTMLSelectElement>('sel-pcm-chem')).value as PcmChemistry,
    compWatts: Number(($<HTMLInputElement>('sl-comp')).value),
    targetC: Number(($<HTMLInputElement>('sl-target')).value),
    maxSafeC: Number(($<HTMLInputElement>('sl-max-safe')).value),
    storedKg: Number(($<HTMLInputElement>('sl-stored')).value),
    doorOpeningsPerDay: Number(($<HTMLInputElement>('sl-doors')).value),
    doorAjarFault: ($<HTMLInputElement>('chk-door-fault')).checked,
  };
  syncControlsFromParams();
}

function renderKpis(res: SimResult): void {
  const compEl = $('kpi-compliance');
  compEl.textContent = `${res.compliancePct.toFixed(1)}%`;
  compEl.className = `kpi-value ${res.compliancePct >= 95 ? 'ok' : res.compliancePct >= 80 ? 'warn' : 'bad'}`;
  setVal('kpi-compliance-sub', `Peak ${res.maxRoomC.toFixed(1)} °C (limit ${currentParams.maxSafeC.toFixed(1)} °C)`);

  setVal('kpi-pcm-kwh', `${res.pcmLatentKwh.toFixed(1)} kWh`);
  setVal(
    'kpi-pcm-sub',
    currentParams.pcmKg > 0
      ? `Peak freeze ${Math.round(res.peakPcmFrozenPct)}% · Rec. ~${res.recommendedPcmKg} kg`
      : `PCM disabled (rec. ~${res.recommendedPcmKg} kg)`
  );

  setVal('kpi-lfp-saved', `${res.lithiumSavedKwhEst.toFixed(1)} kWh`);
  setVal('kpi-lfp-sub', `Min LFP SoC ${Math.round(res.minBattSocPct)}% · ${res.defrostCycles} defrosts`);

  setVal('kpi-food', `${res.estimatedFoodSavedKgPerDay.toFixed(0)} kg/day`);
  setVal('kpi-food-sub', `Est. ~${(res.estimatedCo2SavedKgPerYear / 1000).toFixed(1)} tCO₂e/yr (unverified)`);

  $('uart-sample').textContent = res.sampleUartLine;
  $('sdg-json-preview').textContent = JSON.stringify(res.sdgSummary, null, 2);

  const recipeEl = document.getElementById('live-pcm-recipe');
  if (recipeEl) recipeEl.innerHTML = renderLivePcmRecipe(currentParams);
}

function renderPointInspector(idx: number | null): void {
  const pts = currentResult.points;
  const targetIdx = idx !== null && pts[idx] ? idx : Math.floor(pts.length * 0.35);
  const pt = pts[targetIdx];
  if (!pt) return;

  const clockH = (6 + Math.floor(pt.hour)) % 24;
  const clockM = Math.round((pt.hour % 1) * 60) % 60;
  const dayLabel = pt.hour >= 24 ? 'Day 2 ' : 'Day 1 ';
  const clockStr = `${dayLabel}${String(clockH).padStart(2, '0')}:${String(clockM).padStart(2, '0')}`;

  $('scrub-readout').textContent =
    `${clockStr} | State: ${pt.state}${pt.fault ? ' (' + pt.fault + ')' : ''} | ` +
    `Room: ${pt.roomC.toFixed(1)}°C | Coil: ${pt.coilC.toFixed(1)}°C | PCM: ${pt.pcmC.toFixed(1)}°C (${Math.round(pt.pcmFrozenPct)}% frozen) | ` +
    `PV: ${Math.round(pt.solarW)}W | Batt: ${Math.round(pt.battSocPct)}% (${pt.battV.toFixed(1)}V)`;

  $('schematic-host').innerHTML = renderColdRoomSchematic(pt, currentParams);
  $('uart-sample').textContent = formatScrLine(pt, currentParams.targetC);
}

function recomputeAndRender(): void {
  currentResult = runThermalSimulation(currentParams);
  renderKpis(currentResult);
  drawThermalChart($<HTMLCanvasElement>('chart-thermal'), currentResult, currentParams, scrubIndex);
  drawEnergyChart($<HTMLCanvasElement>('chart-energy'), currentResult, currentParams, scrubIndex);
  renderPointInspector(scrubIndex);
}

function attachScrub(canvas: HTMLCanvasElement): void {
  const handleMove = (clientX: number) => {
    const rect = canvas.getBoundingClientRect();
    const rel = Math.max(0, Math.min(1, (clientX - rect.left - 46) / Math.max(1, rect.width - 64)));
    scrubIndex = Math.round(rel * (currentResult.points.length - 1));
    drawThermalChart($<HTMLCanvasElement>('chart-thermal'), currentResult, currentParams, scrubIndex);
    drawEnergyChart($<HTMLCanvasElement>('chart-energy'), currentResult, currentParams, scrubIndex);
    renderPointInspector(scrubIndex);
  };

  canvas.addEventListener('pointermove', (e) => handleMove(e.clientX));
  canvas.addEventListener('pointerdown', (e) => handleMove(e.clientX));
  canvas.addEventListener('pointerleave', () => {
    scrubIndex = null;
    drawThermalChart($<HTMLCanvasElement>('chart-thermal'), currentResult, currentParams, null);
    drawEnergyChart($<HTMLCanvasElement>('chart-energy'), currentResult, currentParams, null);
    renderPointInspector(null);
  });
}

function renderPresets(): void {
  const bar = $('preset-bar');
  bar.innerHTML = PRESETS.map(
    (p) => `
      <button type="button" class="preset-btn" data-preset="${p.id}" aria-pressed="${p.id === activePresetId}">
        <strong>${p.label}</strong>
        <span>${p.subtitle}</span>
      </button>
    `
  ).join('');

  bar.querySelectorAll<HTMLButtonElement>('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = PRESETS.find((p) => p.id === btn.dataset.preset);
      if (!found) return;
      activePresetId = found.id;
      currentParams = { ...found.params };
      scrubIndex = null;
      syncControlsFromParams();
      renderPresets();
      recomputeAndRender();
    });
  });
}

function setupBeginnerSection(): void {
  const cardsHost = document.getElementById('shopkeeper-cards-host');
  if (cardsHost) {
    cardsHost.innerHTML = renderShopkeeperCards(activeSkillFilter);
  }

  document.querySelectorAll<HTMLButtonElement>('[data-skill-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSkillFilter = (btn.dataset.skillFilter as SkillTier) || 'all';
      document.querySelectorAll<HTMLButtonElement>('[data-skill-filter]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      if (cardsHost) cardsHost.innerHTML = renderShopkeeperCards(activeSkillFilter);
    });
  });

  document.getElementById('btn-print-cards')?.addEventListener('click', () => {
    window.print();
  });

  const copyBtn = document.getElementById('btn-copy-photo-prompt');
  copyBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(PHOTO_CHECK_PROMPT);
      copyBtn.textContent = 'Copied! Paste into Gemini or send to a mentor';
      window.setTimeout(() => {
        copyBtn.textContent = 'Copy Phone Photo Safety Check Prompt';
      }, 3000);
    } catch {
      copyBtn.textContent = 'Select & copy the prompt box below';
    }
  });
}

function boot(): void {
  renderPresets();
  syncControlsFromParams();
  setupBeginnerSection();

  const controlIds = [
    'sel-duration', 'sl-vol', 'sel-insulation', 'chk-shaded', 'sl-amb',
    'sel-weather', 'sl-pv', 'sl-batt', 'sl-pcm', 'sel-pcm-chem',
    'sl-comp', 'sl-target', 'sl-max-safe', 'sl-stored', 'sl-doors', 'chk-door-fault',
  ];
  for (const id of controlIds) {
    const el = document.getElementById(id);
    if (!el) continue;
    el.addEventListener('input', () => {
      activePresetId = '';
      renderPresets();
      readParamsFromControls();
      recomputeAndRender();
    });
    el.addEventListener('change', () => {
      activePresetId = '';
      renderPresets();
      readParamsFromControls();
      recomputeAndRender();
    });
  }

  // Quick A/B toggle: Compare PCM Thermal Battery vs Battery-Only (0 kg PCM)
  $('btn-toggle-pcm').addEventListener('click', () => {
    if (currentParams.pcmKg > 0) {
      currentParams.pcmKg = 0;
      $('btn-toggle-pcm').textContent = 'Restore Recommended PCM Bank';
    } else {
      currentParams.pcmKg = Math.max(80, Math.round(currentParams.volumeM3 * 22));
      $('btn-toggle-pcm').textContent = 'Compare Battery-Only (0 kg PCM)';
    }
    syncControlsFromParams();
    recomputeAndRender();
  });

  // Download sdg-impact-v1 JSON summary
  $('btn-download-sdg').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(currentResult.sdgSummary, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'open-solar-coldroom-sdg-impact-v1.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  attachScrub($<HTMLCanvasElement>('chart-thermal'));
  attachScrub($<HTMLCanvasElement>('chart-energy'));

  window.addEventListener('resize', () => {
    drawThermalChart($<HTMLCanvasElement>('chart-thermal'), currentResult, currentParams, scrubIndex);
    drawEnergyChart($<HTMLCanvasElement>('chart-energy'), currentResult, currentParams, scrubIndex);
  });

  // Modern Web Guidance: react dynamically to OS light/dark theme changes
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    drawThermalChart($<HTMLCanvasElement>('chart-thermal'), currentResult, currentParams, scrubIndex);
    drawEnergyChart($<HTMLCanvasElement>('chart-energy'), currentResult, currentParams, scrubIndex);
  });

  recomputeAndRender();
}

boot();

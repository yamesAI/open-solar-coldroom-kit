// SPDX-License-Identifier: MIT
// Live SVG cross-section schematic of the off-grid solar thermal-battery cold room.
// Highlights R290 safety (controls + battery outside), PV sun-roof shading, PCM freeze bank, and door status.

import type { SimParams, TimePoint } from '../sim/thermalModel.ts';

export function renderColdRoomSchematic(pt: TimePoint, params: SimParams): string {
  const clockH = (6 + Math.floor(pt.hour)) % 24;
  const clockM = Math.round((pt.hour % 1) * 60) % 60;
  const clockStr = `${String(clockH).padStart(2, '0')}:${String(clockM).padStart(2, '0')}`;

  const sunOpacity = Math.min(1, pt.solarW / Math.max(300, params.pvKw * 700));
  const pcmFillH = Math.round((pt.pcmFrozenPct / 100) * 74);
  const battFillH = Math.round((pt.battSocPct / 100) * 44);
  const compActive = pt.compW > 0;
  const doorColor = pt.doorOpen ? '#ef4444' : '#10b981';

  return `
    <svg viewBox="0 0 640 245" class="schematic-svg" role="img" aria-label="Cross-section of solar thermal-battery micro cold room at ${clockStr}">
      <!-- Sky & Sun -->
      <circle cx="96" cy="34" r="18" fill="#f59e0b" opacity="${(0.15 + sunOpacity * 0.85).toFixed(2)}" />
      <text x="122" y="39" class="svg-label-strong">${clockStr} · PV ${Math.round(pt.solarW)} W</text>

      <!-- Air-gapped Solar PV Roof Canopy -->
      <polygon points="150,58 475,44 480,54 155,68" fill="#1d4ed8" stroke="#60a5fa" stroke-width="1.5" />
      <text x="242" y="42" class="svg-sub">${params.sunRoofShaded ? 'Air-Gapped Solar Sun-Roof (Shaded)' : 'Unshaded Roof (Higher Heat Gain)'}</text>

      <!-- Insulated Cold Chamber Shell -->
      <rect x="175" y="76" width="285" height="145" rx="8" class="svg-wall" stroke-width="10" />
      <rect x="185" y="86" width="265" height="125" rx="3" class="svg-interior" />

      <!-- Evaporator Coil & Fan -->
      <rect x="196" y="96" width="68" height="28" rx="4" fill="${compActive ? '#0284c7' : '#64748b'}" />
      <text x="230" y="114" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="600">EVAP ${pt.coilC.toFixed(1)}°C</text>
      ${pt.fanOn ? '<text x="272" y="114" class="svg-air">≈≈ cold airflow ≈≈</text>' : '<text x="272" y="114" class="svg-sub">fan paused</text>'}

      <!-- PCM Thermal Battery Rack -->
      <rect x="196" y="132" width="54" height="74" rx="4" class="svg-pcm-frame" />
      ${params.pcmKg > 0 ? `<rect x="198" y="${204 - pcmFillH}" width="50" height="${pcmFillH}" rx="2" fill="#38bdf8" opacity="0.82" />` : ''}
      <text x="223" y="166" text-anchor="middle" class="svg-pcm-text">${params.pcmKg > 0 ? `${Math.round(pt.pcmFrozenPct)}%` : '0 kg'}</text>
      <text x="223" y="180" text-anchor="middle" class="svg-pcm-sub">PCM ICE</text>

      <!-- Produce Crates -->
      <rect x="272" y="148" width="52" height="26" rx="3" class="svg-crate" />
      <rect x="330" y="148" width="52" height="26" rx="3" class="svg-crate" />
      <rect x="272" y="179" width="52" height="26" rx="3" class="svg-crate" />
      <rect x="330" y="179" width="52" height="26" rx="3" class="svg-crate" />
      <text x="327" y="140" text-anchor="middle" class="svg-label-strong">Room ${pt.roomC.toFixed(1)}°C · ${params.storedKg} kg</text>

      <!-- Door + Inside Release Latch -->
      <rect x="448" y="106" width="12" height="104" rx="2" fill="${doorColor}" />
      <text x="468" y="144" class="svg-label-strong" fill="${doorColor}">${pt.doorOpen ? 'DOOR OPEN!' : 'Door Shut'}</text>
      <text x="468" y="160" class="svg-sub">Inside safety</text>
      <text x="468" y="173" class="svg-sub">release latch</text>

      <!-- OUTSIDE Equipment Zone (R290 Flammable Refrigerant Safety) -->
      <rect x="20" y="84" width="134" height="136" rx="8" class="svg-outside" stroke-dasharray="4 3" />
      <text x="87" y="100" text-anchor="middle" class="svg-sub">OUTSIDE ZONE (R290 Safe)</text>

      <!-- ESP32 / Pico 2 Controller -->
      <rect x="32" y="110" width="110" height="36" rx="5" fill="${pt.state === 'FAULT' ? '#dc2626' : '#0f766e'}" />
      <text x="87" y="126" text-anchor="middle" fill="#ffffff" font-size="10.5" font-weight="700">ESP32 / PICO 2</text>
      <text x="87" y="139" text-anchor="middle" fill="#e2e8f0" font-size="10">${pt.state}${pt.fault ? ' · ' + pt.fault : ''}</text>

      <!-- Small LFP Buffer Battery -->
      <rect x="34" y="158" width="38" height="48" rx="4" class="svg-pcm-frame" />
      <rect x="36" y="${204 - battFillH}" width="34" height="${battFillH}" rx="2" fill="#8b5cf6" opacity="0.85" />
      <text x="53" y="185" text-anchor="middle" class="svg-pcm-text">${Math.round(pt.battSocPct)}%</text>
      <text x="82" y="176" class="svg-sub">LFP ${pt.battV.toFixed(1)}V</text>
      <text x="82" y="190" class="svg-sub">${params.batteryKwh.toFixed(1)} kWh</text>
      <text x="82" y="204" class="svg-sub">${compActive ? `CMP ${Math.round(pt.compW)}W` : 'CMP OFF'}</text>
    </svg>
  `;
}

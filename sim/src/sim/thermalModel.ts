// SPDX-License-Identifier: MIT
// Pure TypeScript 24h / 48h Solar Thermal-Battery (PCM) Cold Room Simulator.
// Mirrors the firmware safety state machine in firmware/lib/coldroom_core/coldroom_core.cpp
// and the sdg-impact-v1 telemetry schema in docs/TELEMETRY.md.

export type InsulationType = 'pir_100' | 'eps_150' | 'reefer' | 'bio_250';
export type PcmChemistry = 'water_0c' | 'brine_4pct';
export type WeatherProfile = 'sunny' | 'partly_cloudy' | 'overcast' | 'day2_cloudy';

export type ColdRoomState = 'OFF' | 'IDLE' | 'COOL' | 'SOLAR_PCM' | 'DEFROST' | 'FAULT';
export type ColdRoomFault = '' | 'SENSOR_ROOM' | 'SENSOR_COIL' | 'SENSOR_PCM' | 'LOW_BATT' | 'OVER_TEMP';

export interface SimParams {
  durationHours: 24 | 48;
  volumeM3: number;           // Insulated chamber volume (m^3)
  insulation: InsulationType;
  sunRoofShaded: boolean;     // Air-gapped solar canopy over roof
  ambientPeakC: number;       // Afternoon peak ambient temp (°C)
  weather: WeatherProfile;
  pvKw: number;               // Solar PV array rating (kWp)
  batteryKwh: number;         // Electrical LiFePO4 buffer capacity (kWh)
  pcmKg: number;              // Phase Change Material mass (kg; 0 = battery-only)
  pcmChemistry: PcmChemistry;
  compWatts: number;          // Compressor electrical power draw (W)
  targetC: number;            // Normal room setpoint (°C)
  maxSafeC: number;           // Crop spoilage ceiling (°C)
  storedKg: number;           // Fresh produce stored (kg)
  doorOpeningsPerDay: number; // Market loading events per day
  doorAjarFault: boolean;     // Fault lab: leave door ajar for 2 hours at 14:00
}

export interface TimePoint {
  minute: number;
  hour: number;
  ambientC: number;
  roomC: number;
  coilC: number;
  pcmC: number;
  pcmFrozenPct: number;
  solarW: number;
  compW: number;
  battSocPct: number;
  battV: number;
  state: ColdRoomState;
  fault: ColdRoomFault;
  doorOpen: boolean;
  fanOn: boolean;
}

export interface SdgImpactSummary {
  schema_version: 'sdg-impact-v1';
  kit_id: string;
  period_start_utc: string;
  period_end_utc: string;
  sdg_targets: string[];
  measured: {
    runtime_hours: number;
    cold_chain_compliance_pct: number;
    energy_total_wh: number;
    energy_solar_wh: number;
    door_open_minutes: number;
  };
  estimates: {
    food_loss_avoided_kg: number;
    co2e_avoided_g: number;
  };
  assumptions: {
    stored_kg: number;
    baseline_loss_share: number;
    cold_room_loss_share: number;
    solar_share: number;
    diesel_displaced_share: number;
    food_co2e_g_per_kg: number;
    methodology_ref: string;
    verified: false;
  };
}

export interface SimResult {
  points: TimePoint[];
  compliancePct: number;
  maxRoomC: number;
  minRoomC: number;
  peakPcmFrozenPct: number;
  minPcmFrozenPct: number;
  minBattSocPct: number;
  totalSolarKwh: number;
  totalCompKwh: number;
  defrostCycles: number;
  lowBattMinutes: number;
  pcmLatentKwh: number;
  lithiumSavedKwhEst: number;
  recommendedPcmKg: number;
  estimatedFoodSavedKgPerDay: number;
  estimatedCo2SavedKgPerYear: number;
  sampleUartLine: string;
  sdgSummary: SdgImpactSummary;
}

export const INSULATION_U: Record<InsulationType, { label: string; u: number }> = {
  pir_100: { label: '100 mm PIR Sandwich Panel', u: 0.22 },
  eps_150: { label: '150 mm EPS Foam + Vapor Barrier', u: 0.24 },
  reefer: { label: 'Salvaged Reefer Box', u: 0.26 },
  bio_250: { label: '250 mm Dry Straw-Clay / Rice Husk', u: 0.36 },
};

export const PCM_SPECS: Record<PcmChemistry, { label: string; freezeC: number; latentJPerKg: number }> = {
  water_0c: { label: 'Clean Water PCM (0.0 °C)', freezeC: 0.0, latentJPerKg: 334_000 },
  brine_4pct: { label: '4% NaCl Food-Salt Brine (-2.5 °C)', freezeC: -2.5, latentJPerKg: 315_000 },
};

const STATE_CODE: Record<ColdRoomState, number> = {
  OFF: 0,
  IDLE: 1,
  COOL: 2,
  SOLAR_PCM: 3,
  DEFROST: 4,
  FAULT: 5,
};

const FAULT_CODE: Record<ColdRoomFault, number> = {
  '': 0,
  SENSOR_ROOM: 1,
  SENSOR_COIL: 2,
  SENSOR_PCM: 3,
  LOW_BATT: 4,
  OVER_TEMP: 5,
};

export function nmeaChecksum(body: string): string {
  let cs = 0;
  for (let i = 0; i < body.length; i += 1) {
    cs ^= body.charCodeAt(i);
  }
  return cs.toString(16).toUpperCase().padStart(2, '0');
}

export function formatScrLine(pt: TimePoint, activeTargetC: number): string {
  const tenths = (n: number) => Math.round(n * 10);
  const ms = pt.minute * 60_000;
  const body = [
    'SCR',
    '1',
    ms,
    STATE_CODE[pt.state],
    FAULT_CODE[pt.fault],
    tenths(pt.roomC),
    tenths(pt.coilC),
    tenths(pt.pcmC),
    tenths(activeTargetC),
    tenths(pt.battV),
    pt.compW > 0 ? 1 : 0,
    pt.fanOn ? 1 : 0,
    pt.doorOpen ? 1 : 0,
    Math.round(pt.compW),
  ].join(',');
  return `$${body}*${nmeaChecksum(body)}`;
}

function lfpVoltageFromSoc(socPct: number, netChargingW: number): number {
  // 16S LiFePO4 nominal 51.2 V curve (44.0 V empty -> 54.8 V bulk/solar surplus)
  const clamped = Math.max(0, Math.min(100, socPct));
  let baseV: number;
  if (clamped < 10) {
    baseV = 43.2 + (clamped / 10) * 5.6;
  } else if (clamped < 90) {
    baseV = 48.8 + ((clamped - 10) / 80) * 4.4;
  } else {
    baseV = 53.2 + ((clamped - 90) / 10) * 1.4;
  }
  const chargeBoost = netChargingW > 50 && clamped > 60 ? Math.min(1.1, netChargingW / 700) : 0;
  return baseV + chargeBoost;
}

function weatherScale(profile: WeatherProfile, hour: number): number {
  const dayIndex = Math.floor(hour / 24);
  if (profile === 'sunny') return 1.0;
  if (profile === 'partly_cloudy') {
    const cloudRipple = 0.72 + 0.22 * Math.sin(hour * 1.7);
    return Math.max(0.35, Math.min(1.0, cloudRipple));
  }
  if (profile === 'overcast') return 0.30;
  // day2_cloudy: clear day 1 (charges PCM), overcast day 2 (tests autonomy)
  return dayIndex === 0 ? 1.0 : 0.26;
}

function pcmStateFromEnthalpy(
  enthalpyJ: number,
  massKg: number,
  freezeC: number,
  latentJPerKg: number
): { tempC: number; frozenPct: number } {
  if (massKg <= 0) {
    return { tempC: freezeC, frozenPct: 0 };
  }
  const totalLatentJ = massKg * latentJPerKg;
  const cpLiquid = 4180;
  const cpSolid = 2100;

  if (enthalpyJ >= 0) {
    return {
      tempC: freezeC + enthalpyJ / (massKg * cpLiquid),
      frozenPct: 0,
    };
  }
  if (enthalpyJ >= -totalLatentJ) {
    return {
      tempC: freezeC,
      frozenPct: (-enthalpyJ / totalLatentJ) * 100,
    };
  }
  return {
    tempC: freezeC + (enthalpyJ + totalLatentJ) / (massKg * cpSolid),
    frozenPct: 100,
  };
}

export function runThermalSimulation(params: SimParams): SimResult {
  const dtS = 60; // 1-minute integration step
  const totalMinutes = params.durationHours * 60;

  // Geometry: assume 2.2 m interior height, square footprint
  const heightM = 2.2;
  const widthM = Math.sqrt(Math.max(1, params.volumeM3) / heightM);
  const surfaceAreaM2 = 2 * widthM * widthM + 4 * widthM * heightM;
  const uVal = INSULATION_U[params.insulation].u;
  const uaWPerK = surfaceAreaM2 * uVal;

  const pcmSpec = PCM_SPECS[params.pcmChemistry];
  const pcmKg = Math.max(0, params.pcmKg);
  const totalLatentJ = pcmKg * pcmSpec.latentJPerKg;

  // Thermal capacitance of chamber air + walls + stored produce (J/K)
  const roomCapJPerK =
    Math.max(150_000, params.volumeM3 * 18_000 + params.storedKg * 3_500);

  // Start at 06:00 local time after overnight hold: room near target, PCM ~45% frozen, battery 75%
  let roomC = params.targetC + 0.8;
  let coilC = params.targetC;
  let pcmEnthalpyJ = -0.45 * totalLatentJ;
  let battWh = Math.max(200, params.batteryKwh * 1000) * 0.75;
  const battCapWh = Math.max(200, params.batteryKwh * 1000);

  // Firmware-faithful state machine variables
  let state: ColdRoomState = 'IDLE';
  let fault: ColdRoomFault = '';
  let compOn = false;
  let minutesSinceCompOff = 5; // Already past initial 5-min lockout at t=0
  let defrostMinutes = 0;

  const hysteresisC = 1.5;
  const solarFloorC = Math.max(1.5, params.targetC - 2.0);
  const vBattCut = 44.0;
  const vBattRecover = 47.0;
  const vSolarSurplus = 53.2;

  let compliantMinutes = 0;
  let doorOpenMinutes = 0;
  let lowBattMinutes = 0;
  let defrostCycles = 0;
  let totalSolarWh = 0;
  let totalCompWh = 0;
  let maxRoomC = -999;
  let minRoomC = 999;
  let peakPcmFrozenPct = 0;
  let minPcmFrozenPct = 100;
  let minBattSocPct = 100;

  const points: TimePoint[] = [];
  let lastActiveTarget = params.targetC;

  // Schedule door openings evenly between 07:00 and 19:00
  const doorIntervalMin =
    params.doorOpeningsPerDay > 0 ? Math.max(15, Math.floor((12 * 60) / params.doorOpeningsPerDay)) : 0;

  for (let m = 0; m < totalMinutes; m += 1) {
    const simHour = 6 + m / 60; // Start simulation at 06:00 sunrise
    const hourOfDay = simHour % 24;

    // Diurnal ambient temperature (°C): peak at 15:00, trough at 03:00
    const diurnal = Math.sin(((hourOfDay - 9) / 24) * 2 * Math.PI);
    const ambientC = params.ambientPeakC - 4.5 + 4.5 * diurnal;

    // Solar PV generation (06:00 - 18:00 sinusoidal curve)
    let irradNorm = 0;
    if (hourOfDay >= 6 && hourOfDay <= 18) {
      irradNorm = Math.sin(((hourOfDay - 6) / 12) * Math.PI);
    }
    const cloud = weatherScale(params.weather, m / 60);
    const solarW = params.pvKw * 1000 * irradNorm * cloud * 0.85;

    // Determine door status (3-minute loading bursts + optional 2-hour fault at 14:00)
    const isMarketHours = hourOfDay >= 7 && hourOfDay <= 19;
    const scheduledDoor =
      doorIntervalMin > 0 && isMarketHours && ((m % doorIntervalMin) < 3);
    const ajarFault = params.doorAjarFault && hourOfDay >= 14 && hourOfDay < 16;
    const doorOpen = scheduledDoor || ajarFault;

    const pcmState = pcmStateFromEnthalpy(
      pcmEnthalpyJ,
      pcmKg,
      pcmSpec.freezeC,
      pcmSpec.latentJPerKg
    );

    const socPct = (battWh / battCapWh) * 100;
    const auxLoadW = 12 + (compOn ? params.compWatts : 0) + (!doorOpen && (compOn || state === 'DEFROST') ? 18 : 0);
    const battV = lfpVoltageFromSoc(socPct, solarW - auxLoadW);

    // --- Firmware state machine (mirrors coldroom_core.cpp) ---
    let activeTarget = params.targetC;
    if (battV < vBattCut || (fault === 'LOW_BATT' && battV < vBattRecover)) {
      if (compOn) {
        compOn = false;
        minutesSinceCompOff = 0;
      }
      state = 'FAULT';
      fault = 'LOW_BATT';
      lowBattMinutes += 1;
    } else {
      if (state === 'FAULT' && fault === 'LOW_BATT') {
        state = 'IDLE';
        fault = '';
      }

      if (state === 'DEFROST') {
        if (compOn) {
          compOn = false;
          minutesSinceCompOff = 0;
        }
        defrostMinutes += 1;
        if (coilC >= 4.0 || defrostMinutes >= 20) {
          state = 'IDLE';
          defrostMinutes = 0;
        }
      } else if (coilC <= 0.5) {
        if (compOn) {
          compOn = false;
          minutesSinceCompOff = 0;
        }
        state = 'DEFROST';
        defrostMinutes = 0;
        defrostCycles += 1;
      } else {
        const solarSurplus = battV >= vSolarSurplus;
        const pcmNeedsCharge = pcmKg > 0 && pcmState.frozenPct < 96;
        const wantSolarPcm = solarSurplus && pcmNeedsCharge;
        activeTarget = wantSolarPcm ? solarFloorC : params.targetC;

        let wantComp = compOn;
        if (wantSolarPcm) {
          if (!compOn && roomC >= solarFloorC + 0.4) wantComp = true;
          else if (compOn && roomC <= solarFloorC) wantComp = false;
        } else {
          if (!compOn && roomC >= params.targetC + hysteresisC) wantComp = true;
          else if (compOn && roomC <= params.targetC) wantComp = false;
        }

        if (compOn && !wantComp) {
          compOn = false;
          minutesSinceCompOff = 0;
        } else if (!compOn && wantComp && minutesSinceCompOff >= 5) {
          compOn = true;
        }
        state = compOn ? (wantSolarPcm ? 'SOLAR_PCM' : 'COOL') : 'IDLE';
      }

      if (roomC >= params.maxSafeC + 4.0) {
        fault = 'OVER_TEMP';
      } else if (fault === 'OVER_TEMP') {
        fault = '';
      }
    }

    if (!compOn) {
      minutesSinceCompOff += 1;
    }
    const fanOn = !doorOpen && (compOn || state === 'DEFROST');
    const compW = compOn ? params.compWatts : 0;
    const totalLoadW = 10 + compW + (fanOn ? 18 : 0);

    // Update battery state of charge
    const netBattW = solarW - totalLoadW;
    const chargeEff = netBattW > 0 ? 0.94 : 1.0;
    battWh = Math.max(0, Math.min(battCapWh, battWh + (netBattW * chargeEff) / 60));

    // --- Coupled 3-node heat balance ---
    // 1. Envelope conduction + roof solar load + produce respiration + door infiltration
    const roofSolAirBump = !params.sunRoofShaded && irradNorm > 0 ? 6.0 * irradNorm : 0;
    const qEnvelopeW = uaWPerK * Math.max(0, ambientC + roofSolAirBump - roomC);
    const qRespirationW = params.storedKg * 0.035;
    const doorCoeff = ajarFault ? 58 + params.volumeM3 * 6.5 : 22 + params.volumeM3 * 3.5;
    const qDoorW = doorOpen ? Math.max(0, (ambientC - roomC) * doorCoeff) : 0;
    const qFanHeatW = fanOn ? 18 : 0;

    // 2. Refrigeration cooling delivered (COP degrades at higher ambient; paused fan reduces coil airflow)
    const cop = Math.max(1.8, 2.8 - 0.02 * Math.max(0, ambientC - 25));
    const fanAirflowFactor = fanOn ? 1.0 : 0.35;
    const qCoolW = compW * cop * fanAirflowFactor;

    // 3. Evaporator coil dynamics
    if (compOn) {
      // Coil pulls down below room temp; slight frosting tendency over extended run
      const targetCoilC = roomC - 6.8;
      coilC += (targetCoilC - coilC) * 0.14;
    } else {
      // Coil warms toward room air (faster when fan blows air across it during defrost)
      const thawRate = fanOn ? 0.22 : 0.08;
      coilC += (roomC - coilC) * thawRate;
    }

    // 4. PCM thermal exchange (absorbs heat when room > pcm; freezes when room/evap < pcm)
    let qPcmFromRoomW = 0;
    if (pcmKg > 0) {
      // Effective h*A scales with PCM jug surface area (~0.12 m^2 per 2 kg jug) and airflow
      const hA = pcmKg * (fanOn ? 1.9 : 0.75);
      // During active solar cooling, cold evaporator plume sweeps directly over PCM rack
      const effectiveAirC = compOn && fanOn ? roomC - 2.6 : roomC;
      qPcmFromRoomW = hA * (effectiveAirC - pcmState.tempC);
      pcmEnthalpyJ += qPcmFromRoomW * dtS;
      // Clamp extreme supercooling/superheating
      pcmEnthalpyJ = Math.max(-totalLatentJ - pcmKg * 2100 * 8, Math.min(pcmKg * 4180 * 25, pcmEnthalpyJ));
    }

    const qNetRoomW = qEnvelopeW + qRespirationW + qDoorW + qFanHeatW - qCoolW - qPcmFromRoomW;
    roomC += (qNetRoomW * dtS) / roomCapJPerK;
    roomC = Math.max(-5, Math.min(ambientC + 2, roomC));

    // Metrics
    if (roomC <= params.maxSafeC) compliantMinutes += 1;
    if (doorOpen) doorOpenMinutes += 1;
    totalSolarWh += solarW / 60;
    totalCompWh += compW / 60;
    maxRoomC = Math.max(maxRoomC, roomC);
    minRoomC = Math.min(minRoomC, roomC);
    peakPcmFrozenPct = Math.max(peakPcmFrozenPct, pcmState.frozenPct);
    minPcmFrozenPct = Math.min(minPcmFrozenPct, pcmState.frozenPct);
    minBattSocPct = Math.min(minBattSocPct, (battWh / battCapWh) * 100);
    lastActiveTarget = activeTarget;

    // Store every 5 minutes (288 or 576 points — ultra-crisp chart & snappy hover)
    if (m % 5 === 0 || m === totalMinutes - 1) {
      points.push({
        minute: m,
        hour: m / 60,
        ambientC,
        roomC,
        coilC,
        pcmC: pcmState.tempC,
        pcmFrozenPct: pcmState.frozenPct,
        solarW,
        compW,
        battSocPct: (battWh / battCapWh) * 100,
        battV,
        state,
        fault,
        doorOpen,
        fanOn,
      });
    }
  }

  const compliancePct = (compliantMinutes / totalMinutes) * 100;
  const pcmLatentKwh = totalLatentJ / 3_600_000;
  // Equivalent LFP electrical storage replaced by PCM (COP ~2.5, 85% usable DoD)
  const lithiumSavedKwhEst = pcmLatentKwh / (2.5 * 0.85);
  const recommendedPcmKg = Math.round(params.volumeM3 * 20);

  // SDG impact estimates matching dashboard/impact.py formula
  const baselineLossShare = 0.35;
  const coldRoomLossShare = 0.05;
  const foodCo2eGPerKg = 500.0;
  const estimatedFoodSavedKgPerDay =
    Math.max(0, params.storedKg) * (baselineLossShare - coldRoomLossShare) * (compliancePct / 100);
  const co2eAvoidedGPeriod =
    estimatedFoodSavedKgPerDay * (params.durationHours / 24) * foodCo2eGPerKg;
  const estimatedCo2SavedKgPerYear = (estimatedFoodSavedKgPerDay * 365 * foodCo2eGPerKg) / 1000;

  const samplePoint = points[Math.floor(points.length * 0.35)] ?? points[0];
  const sampleUartLine = formatScrLine(samplePoint, lastActiveTarget);

  const sdgSummary: SdgImpactSummary = {
    schema_version: 'sdg-impact-v1',
    kit_id: 'open-solar-coldroom-kit',
    period_start_utc: '2026-12-23T06:00:00Z',
    period_end_utc: params.durationHours === 24 ? '2026-12-24T06:00:00Z' : '2026-12-25T06:00:00Z',
    sdg_targets: ['1.4', '2.1', '2.3', '7.1', '7.2', '12.3', '12.5', '13.2'],
    measured: {
      runtime_hours: params.durationHours,
      cold_chain_compliance_pct: Number(compliancePct.toFixed(2)),
      energy_total_wh: Number(totalCompWh.toFixed(1)),
      energy_solar_wh: Number(Math.min(totalCompWh, totalSolarWh).toFixed(1)),
      door_open_minutes: doorOpenMinutes,
    },
    estimates: {
      food_loss_avoided_kg: Number((estimatedFoodSavedKgPerDay * (params.durationHours / 24)).toFixed(2)),
      co2e_avoided_g: Number(co2eAvoidedGPeriod.toFixed(1)),
    },
    assumptions: {
      stored_kg: params.storedKg,
      baseline_loss_share: baselineLossShare,
      cold_room_loss_share: coldRoomLossShare,
      solar_share: 1.0,
      diesel_displaced_share: 0.0,
      food_co2e_g_per_kg: foodCo2eGPerKg,
      methodology_ref: 'docs/TELEMETRY.md',
      verified: false,
    },
  };

  return {
    points,
    compliancePct,
    maxRoomC,
    minRoomC,
    peakPcmFrozenPct,
    minPcmFrozenPct,
    minBattSocPct,
    totalSolarKwh: totalSolarWh / 1000,
    totalCompKwh: totalCompWh / 1000,
    defrostCycles,
    lowBattMinutes,
    pcmLatentKwh,
    lithiumSavedKwhEst,
    recommendedPcmKg,
    estimatedFoodSavedKgPerDay,
    estimatedCo2SavedKgPerYear,
    sampleUartLine,
    sdgSummary,
  };
}

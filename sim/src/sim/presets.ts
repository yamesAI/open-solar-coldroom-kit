// SPDX-License-Identifier: MIT
import type { SimParams } from './thermalModel.ts';

export interface ColdRoomPreset {
  id: string;
  label: string;
  subtitle: string;
  params: SimParams;
}

export const PRESETS: ColdRoomPreset[] = [
  {
    id: 'east_africa_horticulture',
    label: 'East Africa Market Hub',
    subtitle: '6 m³ · 500 kg leafy greens & produce · 33 °C peak',
    params: {
      durationHours: 24,
      volumeM3: 6,
      insulation: 'pir_100',
      sunRoofShaded: true,
      ambientPeakC: 33,
      weather: 'sunny',
      pvKw: 1.4,
      batteryKwh: 2.4,
      pcmKg: 140,
      pcmChemistry: 'brine_4pct',
      compWatts: 550,
      targetC: 4.0,
      maxSafeC: 8.0,
      storedKg: 500,
      doorOpeningsPerDay: 14,
      doorAjarFault: false,
    },
  },
  {
    id: 'south_asia_dairy_veg',
    label: 'South Asia Dairy & Veg (Hot)',
    subtitle: '10 m³ · 1,000 kg load · 39 °C peak ambient',
    params: {
      durationHours: 24,
      volumeM3: 10,
      insulation: 'pir_100',
      sunRoofShaded: true,
      ambientPeakC: 39,
      weather: 'sunny',
      pvKw: 2.2,
      batteryKwh: 3.6,
      pcmKg: 240,
      pcmChemistry: 'brine_4pct',
      compWatts: 850,
      targetC: 4.0,
      maxSafeC: 7.5,
      storedKg: 1000,
      doorOpeningsPerDay: 18,
      doorAjarFault: false,
    },
  },
  {
    id: 'permaculture_micro',
    label: 'Permaculture Bio-Insulated (4 m³)',
    subtitle: 'Straw-clay chamber · 250 kg harvest · low-cost',
    params: {
      durationHours: 24,
      volumeM3: 4,
      insulation: 'bio_250',
      sunRoofShaded: true,
      ambientPeakC: 29,
      weather: 'partly_cloudy',
      pvKw: 0.9,
      batteryKwh: 1.5,
      pcmKg: 100,
      pcmChemistry: 'water_0c',
      compWatts: 400,
      targetC: 5.0,
      maxSafeC: 9.0,
      storedKg: 250,
      doorOpeningsPerDay: 8,
      doorAjarFault: false,
    },
  },
  {
    id: 'cloudy_autonomy_48h',
    label: '48 h Cloudy Autonomy Stress Test',
    subtitle: 'Sunny Day 1 PCM charge → Overcast Day 2 hold',
    params: {
      durationHours: 48,
      volumeM3: 6,
      insulation: 'pir_100',
      sunRoofShaded: true,
      ambientPeakC: 32,
      weather: 'day2_cloudy',
      pvKw: 1.6,
      batteryKwh: 2.4,
      pcmKg: 180,
      pcmChemistry: 'brine_4pct',
      compWatts: 600,
      targetC: 4.0,
      maxSafeC: 8.0,
      storedKg: 500,
      doorOpeningsPerDay: 10,
      doorAjarFault: false,
    },
  },
];

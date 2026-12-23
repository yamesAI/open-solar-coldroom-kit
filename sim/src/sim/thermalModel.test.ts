// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import test from 'node:test';

import { PRESETS } from './presets.ts';
import { nmeaChecksum, runThermalSimulation } from './thermalModel.ts';

test('PCM thermal battery improves overnight stability vs battery-only (0 kg PCM)', () => {
  const base = PRESETS[3].params; // 48h sunny day 1 -> cloudy day 2
  const withPcm = runThermalSimulation({ ...base, pcmKg: 200 });
  const withoutPcm = runThermalSimulation({ ...base, pcmKg: 0 });

  assert.ok(withPcm.pcmLatentKwh > 15, '200 kg PCM should store >15 kWh latent cold');
  assert.ok(withPcm.lithiumSavedKwhEst > 5, 'PCM should displace >5 kWh of lithium storage');
  assert.ok(
    withPcm.maxRoomC < withoutPcm.maxRoomC || withPcm.compliancePct >= withoutPcm.compliancePct,
    'PCM should hold room cooler or equal/higher compliance across cloudy day 2'
  );
});

test('East Africa preset maintains high cold-chain compliance and valid sdg-impact-v1', () => {
  const res = runThermalSimulation(PRESETS[0].params);
  assert.ok(res.compliancePct >= 95, `Expected >=95% compliance, got ${res.compliancePct}`);
  assert.equal(res.sdgSummary.schema_version, 'sdg-impact-v1');
  assert.equal(res.sdgSummary.kit_id, 'open-solar-coldroom-kit');
  assert.equal(res.sdgSummary.assumptions.verified, false);
  assert.ok(res.sdgSummary.estimates.food_loss_avoided_kg > 100);
});

test('UART $SCR,1 line carries valid NMEA XOR checksum', () => {
  const res = runThermalSimulation(PRESETS[0].params);
  assert.ok(res.sampleUartLine.startsWith('$SCR,1,'));
  const [dollarBody, cs] = res.sampleUartLine.split('*');
  assert.equal(cs, nmeaChecksum(dollarBody.slice(1)));
});

test('Door-ajar fault increases peak room temperature compared to normal operation', () => {
  const normal = runThermalSimulation({ ...PRESETS[0].params, doorAjarFault: false });
  const ajar = runThermalSimulation({ ...PRESETS[0].params, doorAjarFault: true });
  assert.ok(ajar.maxRoomC > normal.maxRoomC);
});

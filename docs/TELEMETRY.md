# Telemetry Protocol (`$SCR,1`) & Open SDG Impact Schema (`sdg-impact-v1`)

One-way, informational. The ESP32 or Pico 2 emits one ASCII line every 1,000 ms; the optional Pi Zero 2 W logger only reads it. **No compressor, defrost, or safety interlock ever depends on this link or on the Linux board.**

---

## 1. UART Line Format (`$SCR,1`)

UART `115200 8N1`, 3.3 V logic. NMEA-style XOR checksum (`*HH`, uppercase 2-digit hex XOR of every byte between `$` and `*`), ending with `\n`.

```text
$SCR,1,<ms>,<state>,<fault>,<room_dc>,<coil_dc>,<pcm_dc>,<target_dc>,<batt_dv>,<comp>,<fan>,<door>,<power_w>*HH
```

| # | Field | Unit | Notes |
|---|---|---|---|
| 0 | `SCR` | | tag (`Solar Cold Room`) |
| 1 | `1` | | protocol version |
| 2 | `ms` | ms | board uptime |
| 3 | `state` | | `0` OFF, `1` IDLE, `2` COOL, `3` SOLAR_PCM, `4` DEFROST, `5` FAULT |
| 4 | `fault` | | `0` NONE, `1` SENSOR_ROOM, `2` SENSOR_COIL, `3` SENSOR_PCM, `4` LOW_BATT, `5` OVER_TEMP |
| 5 | `room_dc` | 0.1 °C | room air temperature (signed integer, e.g., `42` = `4.2 °C`) |
| 6 | `coil_dc` | 0.1 °C | evaporator coil temperature |
| 7 | `pcm_dc` | 0.1 °C | PCM thermal-battery temperature |
| 8 | `target_dc` | 0.1 °C | active cooling target (drops in `SOLAR_PCM` mode) |
| 9 | `batt_dv` | 0.1 V | DC buffer bus voltage (e.g., `512` = `51.2 V`) |
| 10 | `comp` | 0/1 | compressor output (`1` = ON, `0` = OFF) |
| 11 | `fan` | 0/1 | evaporator circulation fan (`1` = ON, `0` = OFF) |
| 12 | `door` | 0/1 | door state (`0` = closed, `1` = open) |
| 13 | `power_w` | W | compressor electrical power (`-1` = not measured; v1 optional sensor) |

Example: `$SCR,1,305000,3,0,38,14,-12,20,542,1,1,0,420*HH`

---

## 2. Post-Harvest Spoilage & CO₂-Avoided Estimate Method (`ESTIMATE` Only)

All food-loss and climate metrics are **unverified estimates** intended for transparent farm/co-op tracking—never certified carbon credits.

1. **Cold-Chain Compliance (`cold_chain_compliance_pct`):**
   - Percentage of logged session time where `room_c <= max_safe_c` (default `8.0 °C` for leafy/temperate produce; configure per crop).
2. **Estimated Food Loss Avoided (`food_loss_avoided_kg`):**
   ```text
   food_loss_avoided_kg = stored_kg * (baseline_loss_share - cold_room_loss_share) * (cold_chain_compliance_pct / 100)
   ```
   - Default `baseline_loss_share = 0.35` (35% ambient smallholder horticulture spoilage reference; rural sub-Saharan African & South Asian operational reports document 30–50% ambient losses, e.g., FAO / ColdHubs / SoKo Fresh 2025–2026 field evaluations).
   - Default `cold_room_loss_share = 0.05` (5% residual loss with active cold storage).
   - **Must be set by the user** for their actual crop and storage duration (`stored_kg` defaults to `0.0` so no impact is claimed unless the operator enters real crate weight).
3. **Estimated CO₂e Avoided (`co2e_avoided_g`):**
   - Combines (a) avoided diesel-generator cooling emissions when running on solar (`solar_wh * diesel_g_per_wh`, default `0.85 g/Wh` for small off-grid diesel gensets, `UNVERIFIED` reference) *plus* (b) avoided food-waste embodied emissions (`food_loss_avoided_kg * food_co2e_g_per_kg`, default `500 g CO₂e/kg` conservative fresh vegetable farm-gate factor; user-settable), *minus* any grid electricity used (`grid_wh * grid_g_per_wh`).

---

## 3. Open SDG Telemetry Summary Schema (`sdg-impact-v1`)

Exported via [`ColdRoomSession.sdg_summary()`](../dashboard/impact.py):

```json
{
  "schema_version": "sdg-impact-v1",
  "kit_id": "open-solar-coldroom-kit",
  "period_start_utc": "2026-12-23T06:00:00Z",
  "period_end_utc": "2026-12-24T06:00:00Z",
  "sdg_targets": ["1.4", "2.1", "2.3", "7.1", "7.2", "12.3", "12.5", "13.2"],
  "measured": {
    "runtime_hours": 24.0,
    "cold_chain_compliance_pct": 98.5,
    "energy_total_wh": 4200.0,
    "energy_solar_wh": 4200.0,
    "door_open_minutes": 18.5
  },
  "estimates": {
    "food_loss_avoided_kg": 147.8,
    "co2e_avoided_g": 77470.0
  },
  "assumptions": {
    "stored_kg": 500.0,
    "baseline_loss_share": 0.35,
    "cold_room_loss_share": 0.05,
    "solar_share": 1.0,
    "diesel_displaced_share": 0.0,
    "food_co2e_g_per_kg": 500.0,
    "methodology_ref": "docs/TELEMETRY.md",
    "verified": false
  }
}
```

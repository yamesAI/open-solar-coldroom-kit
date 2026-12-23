# Safety & Compliance Notice (`open-solar-coldroom-kit` v1)

> **STOP AND READ FIRST:** **These plans are NOT certified (no UL, CE, IEC, ASHRAE, or local food-safety/electrical approval). No claim of legal compliance is made in any jurisdiction. Have a qualified electrician and refrigeration technician review your specific build before energizing power or charging refrigerant.**

---

## 1. Life-Safety Hazards (Walk-In Cold Rooms)

1. **Entrapment & Hypothermia (CRITICAL):**
   - **Never** install a walk-in cold room door that can lock a person inside.
   - Fit a **mechanical inside-release handle** (push-bar or glow-in-the-dark release lever that overrides any external padlock) and an **internal emergency bell/light** powered independently of the compressor.
   - For small chests/reach-in boxes (< 2 m³), design lids with safety stays so children cannot become trapped inside.
2. **Flammable Refrigerant Hazard (R290 / R600a):**
   - Natural refrigerants like R290 (propane) and R600a (isobutane) have near-zero Global Warming Potential (GWP ~3) but are **A3 flammable gases**.
   - **Mount the ESP32/Pico 2 controller, relays, switches, fuses, and battery pack OUTSIDE the insulated cold chamber** in a ventilated dry area so sparks from mechanical relays or switches can never ignite leaked refrigerant.
   - Never braze, cut, or recharge refrigerant circuits unless certified for flammable hydrocarbon refrigerants.
3. **Electrical Shock & DC Arc Flash:**
   - Solar PV arrays (often 60–150 V DC open-circuit) and 24 V/48 V lithium battery packs can deliver lethal shock or high-energy DC arcs.
   - If interfacing with a mains-voltage (120 V / 230 V AC) inverter AC unit or compressor, use a **UL/IEC-listed opto-isolated SSR or enclosed contactor rated for motor/inductive loads**, maintain proper creepage/clearance, install a **GFCI/RCD (30 mA)** breaker on the AC side, and fit **DC-rated fuses and isolators** (`>= 1.25×` max system voltage) on both PV and battery lines. Never use 32 V automotive blade fuses on 48 V DC circuits.
4. **Battery Thermal Runaway:**
   - Prefer **LiFePO₄ (LFP)** batteries with a documented smart BMS over NMC/LiCoO₂ packs for stationary off-grid cold rooms due to superior thermal stability and cycle life.
   - Store batteries outside the damp cold chamber in a shaded, ventilated, non-combustible enclosure with a main DC fuse sized below wire and BMS ratings.

---

## 2. Equipment & Food-Safety Hazards

1. **Compressor Short-Cycling:**
   - Rapidly toggling a refrigeration compressor against high head pressure overheats windings and destroys the compressor.
   - The core firmware enforces a mandatory **300-second (5-minute) minimum OFF time** (`MIN_OFF_MS`) on boot and after every compressor stop. **Do not bypass this interlock.**
2. **Evaporator Coil Icing & Meltwater:**
   - Always bond the `T_coil` probe cleanly to the evaporator fins/suction line. If `T_coil` reads disconnected, NaN, or out of range (`-40 °C` to `+85 °C`), firmware latches `FAULT` and cuts the compressor OFF.
   - Route evaporator condensate drains outside through a P-trap to prevent slip/ice hazards and warm air ingress.
3. **Food Safety & Cold-Chain Liability:**
   - Different crops suffer **chilling injury** below specific temperatures (e.g., tomatoes/bananas spoil below ~10–13 °C, while leafy greens/berries thrive at 1–4 °C). Verify target setpoints for your specific produce.
   - **Do NOT use this uncertified v1 kit for vaccines, insulin, blood products, or regulated pharmaceuticals** (medical cold chains require WHO PQS-certified equipment and validated alarms).

---

## 3. Hardware Fail-Safe Rules

- **Default-OFF Relay:** `COMP_EN` must include an external **10 kΩ pull-down resistor** so the compressor stays OFF during MCU power-up, reset, or firmware crash.
- **Independent Hardware Watchdog:** Enabled on ESP32/Pico 2; a stalled main loop reboots the MCU into the safe 300 s anti-short-cycle lockout state.
- **Linux Board Independence:** The optional Raspberry Pi Zero 2 W dashboard (`dashboard/`) is strictly **read-only over UART**. No compressor control, defrost, or battery cutout may ever depend on Linux or Wi-Fi/cloud connectivity.

---

## 4. Regulatory Flags (`UNVERIFIED` — Verify Locally)

- **Electrical codes:** Low-voltage DC solar wiring, earthing/grounding, and AC RCD/GFCI requirements vary by country (`NEC`, `IEC 60364`, local utility codes) — **UNVERIFIED**.
- **Refrigerant handling:** Purchasing or servicing R290/R134a/R410A systems requires national HVAC certification in many jurisdictions — **UNVERIFIED**.
- **Food storage & cooperative sale:** Commercial produce or dairy storage may require municipal hygiene permits and calibrated temperature logs — **UNVERIFIED**.

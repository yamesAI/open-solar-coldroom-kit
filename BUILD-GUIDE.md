# Step-by-Step Build & Power-Up Guide (`open-solar-coldroom-kit` v1)

> **Read [SAFETY.md](SAFETY.md) first.** Mount all electrical controls, batteries, and relays **outside** the cold chamber. Never bypass the 300-second compressor off-time interlock or the inside safety latch on walk-in rooms.

---

## 1. Pick Your Build Scope

Start with **`category=core`** in [BOM.csv](BOM.csv) before adding optional solar telemetry or the Pi Zero 2 W logger:
- **Core build:** ESP32 (or Raspberry Pi Pico 2), 3× DS18B20 probes, NC magnetic door switch, 1.3" OLED, 3 buttons, buzzer, opto-isolated compressor relay/SSR with 10 kΩ pull-down, DC fuse, insulated chamber, locally sourced cooling unit, and HDPE PCM thermal-battery jugs.
- **Optional solar (`optional-solar`):** 1–3 kWp solar array + MPPT charge controller + 24 V or 48 V LFP buffer battery.
- **Optional logger (`optional-dashboard`):** Raspberry Pi Zero 2 W receiving `$SCR,1` telemetry over UART for CSV + `sdg-impact-v1` impact logs.

---

## 2. Prepare the Insulated Chamber & PCM Thermal Bank

1. **Minimize heat gain first (cheaper than adding solar panels):**
   - Shade the cold room roof with an air-gapped sun roof (or mount the solar panels directly above the roof with a 15–25 cm ventilation gap!).
   - Target **>= 100 mm polyurethane/PIR** (or >= 150 mm EPS / >= 250 mm dry straw-clay/rice-husk bio-insulation) on walls, ceiling, and **floor** with a continuous vapor barrier on the *warm* (exterior) side.
   - Fit magnetic perimeter door gaskets and a strip curtain inside the doorway to cut cold-air loss when loading crates.
   - **Mandatory for walk-in rooms:** Install a mechanical inside-release door latch before ever closing the door.
2. **Build the Phase Change Material (PCM) Thermal Battery:**
   - **For 2 °C–6 °C produce (leafy greens, berries, dairy, carrots):** Fill clean food-grade 2 L–5 L HDPE jugs **90% full** (leave 10% expansion headspace!) with clean water (`0 °C` freeze point) or a **3–5% by weight salt (NaCl) brine** (`-2 °C` to `-3 °C` freeze point).
   - **Rule-of-thumb sizing (`UNVERIFIED` reference — calculate for your climate & load):** ~15–25 kg of water/brine PCM per m³ of cold room volume provides roughly 1.4–2.3 kWh of latent cold storage per m³ (`334 kJ/kg ≈ 92.8 Wh/kg` latent heat of fusion).
   - Stack PCM jugs on ventilated shelving along the upper back wall near the evaporator airflow using the parametric [cad/pcm_jug_spacer.scad](cad/pcm_jug_spacer.scad) clips so air circulates around every jug.

---

## 3. Print Mounts & Assemble Controller Box

1. Print [cad/controller_enclosure.scad](cad/controller_enclosure.scad) and [cad/probe_clip.scad](cad/probe_clip.scad) in **PETG or ASA** (avoid PLA near warm roofs or damp condensers).
2. Wire the ESP32 or Pico 2 per [docs/WIRING.md](docs/WIRING.md):
   - Connect all three DS18B20 probes (`T_room`, `T_coil`, `T_pcm`) on the 1-Wire bus with a **4.7 kΩ pull-up resistor** to 3.3 V (or separate GPIO pins as defined in `firmware/src/main.cpp`).
   - Wire the **normally-closed (NC)** door switch to GND so a cut or unplugged wire safely reads as `DOOR OPEN`.
   - Install the **10 kΩ pull-down resistor** on `COMP_EN` to GND so the compressor relay stays OFF during boot/reset.
   - Wire the battery voltage divider (`R1/R2`, scaled `< 3.3 V` max) to the ADC input so the controller can detect both low-battery cutout and daytime solar-surplus PCM charging.
3. Mount the controller box **outside** the cold room in a dry, shaded location and route only the low-voltage probe and door-switch cables through sealed grommets.

---

## 4. Flash & Test Firmware on Your PC First

Run the native PC unit tests (no hardware required) to confirm all safety interlocks pass:

```bash
cd firmware
pio test -e native
```

Then flash your chosen microcontroller:

```bash
# For ESP32:
pio run -e esp32dev -t upload

# Or for Raspberry Pi Pico 2 (RP2350):
pio run -e pico2 -t upload
```

---

## 5. Safe Bench Dry-Run Checklist (BEFORE Connecting Compressor Power)

**Disconnect main compressor power (AC or DC load side)** and run every check with only the 5 V logic rail and an LED/multimeter on the relay output:

- [ ] **Boot lockout test:** At power-on, verify `COMP_EN` stays **LOW (OFF)** for the full 300 s anti-short-cycle lockout (`IDLE` state) even if `T_room` is warm (`> 8 °C`).
- [ ] **Sensor fault test:** Unplug any one DS18B20 probe (`T_room`, `T_coil`, or `T_pcm`). Verify state immediately switches to `FAULT`, buzzer sounds, and `COMP_EN` drops **LOW (OFF)**.
- [ ] **Door switch test:** Open the magnetic door switch (or unplug its cable). Verify OLED shows `DOOR`, evaporator fan pauses after debounce, and alarm triggers after the open-door timeout (`60 s`).
- [ ] **Defrost test:** Dip `T_coil` probe into an ice-salt slurry (`<= 0.5 °C`). Verify controller enters `DEFROST` and forces `COMP_EN` **LOW (OFF)** until `T_coil >= 4.0 °C`.
- [ ] **Low-battery & solar-surplus test:** Using a bench supply on the voltage divider (or simulated ADC), verify compressor cuts OFF below `V_batt_min` and switches to `SOLAR_PCM` mode above `V_solar_surplus`.
- [ ] **Qualified final sign-off:** Have a qualified electrician/HVAC technician inspect the compressor contactor/SSR, DC/AC fuses, earthing, R290 clearance, and inside door-release latch before energizing the compressor.

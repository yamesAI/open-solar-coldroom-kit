# Local Cooperative & Micro-Enterprise Workshop Blueprint (`SDG 1, 5, 8`)

> **Open-Plans Model:** All hardware schematics, firmware, CAD, and documentation in this repository are MIT-licensed and free to build. Local technicians, maker spaces, and farming cooperatives can earn sustainable livelihoods by selling **local assembly, maintenance, training workshops, or pay-as-you-store crate cooling**—without vendor lock-in.

---

## 1. Pay-As-You-Store Market Hub Model

Proven by rural cold-chain operators across Africa and South Asia (e.g., ColdHubs, SoKo Fresh), a single **2–5 metric ton solar thermal-battery cold room** placed at an outdoor market or farm cluster can serve 20–60 smallholder growers:

1. **Unit of service:** Farmers rent plastic ventilated crates per day (typical micro-fee priced well below the 30–50% spoilage value saved).
2. **Role of open telemetry:** The optional Pi Zero 2 W logger ([dashboard/dash.py](../dashboard/dash.py)) logs hourly chamber temperatures and exports `sdg-impact-v1` summaries, giving buyers, supermarkets, and grant funders verifiable proof of cold-chain uptime.
3. **Preventive maintenance schedule (local technician job):**
   - **Weekly:** Wipe door gaskets, inspect condensate drain, check PCM jug frost/spacing, review OLED fault counter.
   - **Monthly:** Brush dust off solar panels and condenser coils, check DC fuse/terminal tightness, verify inside safety release latch operates smoothly.
   - **Seasonally:** Verify DS18B20 probe accuracy in an ice-water bath (`0.0 °C`), inspect vapor barrier seals.

## 2. Two-Day Local Build Workshop Outline (`SDG 4 & 8`)

- **Day 1 (Safety, Electronics & Bench Dry-Run):**
  - Review [SAFETY.md](../SAFETY.md) (R290 clearance, electrical isolation, walk-in release latch).
  - Wire ESP32/Pico 2, 3× DS18B20 probes, NC door switch, OLED, and 10 kΩ pull-down relay on bench.
  - Flash firmware (`pio run -t upload`) and pass all 5 dry-run checks in [BUILD-GUIDE.md](../BUILD-GUIDE.md).
- **Day 2 (Chamber, PCM Bank & Commissioning):**
  - Seal insulation vapor barrier, mount inside door release latch, prepare 3–5% NaCl brine / water PCM jugs (90% fill!).
  - Qualified HVAC technician completes cooling-unit hookup and solar/battery DC breaker sign-off.
  - Run 24-hour unloaded pull-down test and verify overnight PCM temperature hold before loading produce.

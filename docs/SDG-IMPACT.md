# UN SDG Impact & Lifecycle Assessment (`open-solar-coldroom-kit` v1)

> **Honesty notice:** Spoilage-reduction and CO₂e-avoided numbers produced by this kit are **unverified user estimates**, not audited carbon credits or certified food-safety guarantees. Read [SAFETY.md](../SAFETY.md) first.

---

## 1. UN SDG Sub-Target Mapping

| SDG | Target | How `open-solar-coldroom-kit` Contributes | Trackable Indicator (`sdg-impact-v1`) |
|---|---|---|---|
| **SDG 1** — No Poverty | `1.4` | Eliminates end-of-day distress selling by extending fresh produce shelf life from ~2 days to 10–21 days, raising smallholder market bargaining power. | `stored_kg` & cooperative crate-days logged (see [COOP-WORKSHOP.md](COOP-WORKSHOP.md)). |
| **SDG 2** — Zero Hunger | `2.1`, `2.3` | Directly increases smallholder farmer incomes and local nutrition availability without requiring grid extension. | `cold_chain_compliance_pct`, `food_loss_avoided_kg` (estimate). |
| **SDG 7** — Affordable & Clean Energy | `7.1`, `7.2` | Uses direct daytime solar + PCM ice/brine thermal storage to cut expensive lithium battery requirements by ~60–80% (`UNVERIFIED` site-dependent). | `energy_solar_wh`, `solar_share`. |
| **SDG 12** — Responsible Consumption & Production | `12.3`, `12.5` | Targets **halving post-harvest food losses (`12.3`)** while specifying locally repairable, salvageable, and recyclable parts in [BOM.csv](../BOM.csv). | `food_loss_avoided_kg`; 100% of `core` BOM lines have `repairability_note`, `salvage_source`, and `eol_disposal`. |
| **SDG 13** — Climate Action | `13.2` | Avoids greenhouse emissions from both rotting horticultural waste and diesel cold-chain generators, while preferring natural R290/R600a refrigerants (GWP ~3 vs. ~1,430–2,088 for HFCs). | `co2e_avoided_g` (estimate; `verified: false`). |
| **SDG 17** — Partnerships for the Goals | `17.6` | Publishes open MIT plans, unit-tested firmware, parametric CAD, and a cooperative micro-enterprise blueprint for global replication. | Open forks, local adaptations, and shared field performance logs. |

---

## 2. Do No Significant Harm (DNSH) & Lifecycle Audit

1. **Refrigerant Climate & Flammability Trade-Off (Critical):**
   - Legacy HFC refrigerants (`R134a`, `R404A`, `R410A`) have Global Warming Potentials of **1,430–3,922× CO₂**. Prefer natural hydrocarbon refrigerants (**R290** / **R600a**, GWP ~3) installed by a qualified technician with all electrical relays/controls mounted **outside** the cold chamber ([SAFETY.md](../SAFETY.md)).
2. **Thermal Storage vs. Battery Mining Impact:**
   - Storing overnight cooling in **water or food-salt brine inside reusable HDPE jugs** avoids manufacturing large, cobalt-heavy lithium battery banks. Where an electrical buffer battery is fitted, prefer **cobalt-free LiFePO₄ (LFP)** with a documented smart BMS.
3. **Foam Insulation & Blowing Agents:**
   - Prefer low-GWP blowing-agent PIR panels, salvaged reefer boxes, or locally available bio-insulation (dry straw-clay, cork, rice husks, or cellulose with proper vapor barriers) over high-GWP HFC-blown foams.
4. **Rebound & Misuse Caveats:**
   - Leaving `diesel_displaced_share = 0.0` by default avoids claiming phantom diesel savings if the site previously had *no* cooling (first-time access). Only claim diesel displacement when actually replacing a generator.
   - Never use uncertified DIY cold rooms for medical/vaccine cold chains.

---

## 3. Affordability & Local Equity Check (`SDG 10`)

- **Controller & sensor BOM (`category=core` electronics):** ~\$90–\$180 USD in generic commodity parts (ESP32/Pico 2, DS18B20 probes, SSR/contactor, OLED, NC door switch, fuse) — zero cloud subscription fees and zero vendor lock-in.
- **Pay-as-you-store co-op access:** Even when a complete 1–3 ton chamber + solar array is beyond a single household's budget, a farmers' or women's market cooperative can amortize CAPEX via micro-tariffs per crate per day (see [COOP-WORKSHOP.md](COOP-WORKSHOP.md)).

# Open Solar Cold Room Kit (v1)

**Open-source, economically viable, off-grid solar thermal-battery (PCM) micro cold room plans that work in any country.**

**Open Solar Cold Room Kit** is a free, MIT-licensed hardware, firmware, and build-guide blueprint for preserving 1–5 metric tons of fresh fruit, vegetables, or dairy off the grid using locally sourceable parts. Instead of relying on oversized, expensive lithium battery banks, the controller stores daytime solar energy as ice/chilled saltwater in a low-cost **Phase Change Material (PCM) thermal battery** to maintain 2 °C–8 °C overnight. Open plans only: nothing here is for sale, and no kit is sold.

> **Safety notice:** **Not certified. No claim of electrical, HVAC, food-safety, or building-code compliance anywhere. Needs a qualified electrical and HVAC/refrigeration review before anyone builds or operates this. Read [SAFETY.md](SAFETY.md) first.**

---

![Open-Source Off-Grid Solar Walk-In Cold Room with Salt-Water Ice-Jug Thermal Battery](docs/images/coldroom-5-pieces-overview.jpg)

## Start Here (5-Minute Overview)

1. **New to electronics or cold rooms?** Start with **[START-HERE.md](START-HERE.md)** (zero-jargon guide with household tools, 🟢/🟡/🔴 skill badges, and a 30-second phone photo safety check).
2. **Read safety rules first:** [SAFETY.md](SAFETY.md) (electrical isolation, flammable R290 refrigerant rules, walk-in entrapment release latch, compressor protection).
3. **Where to buy parts locally:** **[SHOPPING-GUIDE.md](SHOPPING-GUIDE.md)** ("Show This to the Shopkeeper" cards grouped by real local stores) or technical [BOM.csv](BOM.csv).
4. **Size your room online first:** Try the free **[24h/48h Solar Cold Room Simulator](https://open-solar-coldroom-kit.yamesai.workers.dev/)** (includes printable Shopkeeper Cards!).
5. **Follow the full technical build guide:** [BUILD-GUIDE.md](BUILD-GUIDE.md) (wiring, PCM saltwater mixing, chamber insulation, and bench dry-run checklist).
6. **Measure impact honestly:** see [docs/SDG-IMPACT.md](docs/SDG-IMPACT.md) and [docs/TELEMETRY.md](docs/TELEMETRY.md) for the `sdg-impact-v1` schema, plus [docs/COOP-WORKSHOP.md](docs/COOP-WORKSHOP.md) for local pay-as-you-store co-ops.

---

## What's in the v1 Reference Build

| Subsystem | Core Specification | Why It Works Anywhere |
|---|---|---|
| **Open Logic Board** | **ESP32** *or* **Raspberry Pi Pico 2 (RP2350)** (MIT C++11 firmware) | Shared MCU stack with `open-ebike-kit`; socketed 3.3 V board swaps in minutes |
| **Temperature Sensing** | 3× waterproof DS18B20 probes (`T_room`, `T_coil`, `T_pcm`) | Generic commodity 1-Wire probes; automatic fault shutdown on disconnect/out-of-range |
| **Compressor Protection** | Default-off relay/SSR (10 kΩ pull-down), **300 s anti-short-cycle lock**, evaporator anti-freeze **defrost** | Prevents compressor burn-out and coil icing without proprietary HVAC boards |
| **Solar PCM Charging** | Automatic daytime **solar-surplus mode** (`V_batt >= V_surplus` lowers target to pack cold into PCM) | Stores cold in water/brine jugs instead of 5× larger lithium batteries |
| **Door & Alarm Safety** | Normally-closed (NC) magnetic door switch + audible alarm + auto fan pause | Stops warm humid air from spoiling produce if a door is left ajar |
| **Optional Add-Ons** | Solar PV + MPPT + 24 V/48 V LFP buffer; optional **Pi Zero 2 W** logger (`$SCR,1` UART + `sdg-impact-v1` JSON) | Safety and compressor interlocks *never* depend on the Linux board |

---

## Frequently Asked Questions

### What is a solar thermal-battery (PCM) cold room?
A solar thermal-battery cold room uses daytime solar electricity to run a compressor that freezes or super-chills sealed water/saltwater packs (Phase Change Material) inside an insulated chamber. At night or on cloudy days, the frozen PCM absorbs heat and keeps produce at 2 °C–8 °C for 16–36 hours with only a small electrical battery for the controller and circulation fans.

### How much does an open-source solar cold room cost compared to turnkey systems?
Commercial off-grid solar cold rooms typically cost \$15,000–\$40,000+ USD. The open-source controller, sensors, and protection kit (`category=core` electronics in [BOM.csv](BOM.csv)) targets ~\$90–\$180 USD in locally sourced commodity parts, while a complete locally built 1–3 ton insulated chamber + refrigeration unit + solar array can often be assembled for a fraction of commercial turnkey cost depending on local PV and insulation prices (`UNVERIFIED` reference estimate; verify locally).

### Does it work with natural refrigerants (R290) or local off-the-shelf cooling units?
The controller outputs dry-contact / SSR control signals designed for qualified HVAC technicians to interface with either a **24 V / 48 V DC solar compressor** (R290/R600a preferred for ultra-low Global Warming Potential) or a locally available inverter AC / refrigeration unit. Because R290 (propane) is flammable, **all relays and electronics must be mounted outside the refrigerant/evaporator zone** and installed by a qualified technician (see [SAFETY.md](SAFETY.md)).

---

## Repository Map

| Path | What it is |
|---|---|
| [START-HERE.md](START-HERE.md) | **Complete beginner's guide** (plain English, tools, 10-min first win, photo safety check) |
| [SHOPPING-GUIDE.md](SHOPPING-GUIDE.md) | Printable **"Show This to the Shopkeeper"** local sourcing cards grouped by shop |
| [SAFETY.md](SAFETY.md) | Electrical, refrigerant (R290), entrapment, food-safety, and regulatory hazards |
| [BUILD-GUIDE.md](BUILD-GUIDE.md) | Technical step-by-step assembly, PCM thermal-bank prep, and dry-run power-up checklist |
| [BOM.csv](BOM.csv) | Country-adaptable parts list (core vs. optional, local equivalents, circularity/repair/EoL notes) |
| [docs/WIRING.md](docs/WIRING.md) | Wiring diagram (Mermaid) and ESP32 / Pico 2 pinout table |
| [docs/TELEMETRY.md](docs/TELEMETRY.md) | `$SCR,1` UART line protocol, spoilage/CO₂ estimate method, and `sdg-impact-v1` schema |
| [docs/SDG-IMPACT.md](docs/SDG-IMPACT.md) | UN SDG sub-target mapping (SDGs 1, 2, 7, 12, 13, 17), DNSH audit, and affordability check |
| [docs/COOP-WORKSHOP.md](docs/COOP-WORKSHOP.md) | Pay-as-you-store rural cooperative and local technician build-workshop blueprint |
| [firmware/](firmware/) | ESP32 / Pico 2 C++11 firmware (PlatformIO) + native PC unit tests |
| [dashboard/](dashboard/) | Optional Pi Zero 2 W cold-chain logger & `sdg-impact-v1` exporter (Python) + pytest |
| [cad/](cad/) | Parametric OpenSCAD mounts (controller enclosure, coil/wall probe clip, PCM jug airflow spacer) |
| [sim/](sim/) | Optional browser 24h/48h thermal-battery sizing & solar cold-room simulator (Vite + TypeScript, SEO/AEO-ready) |

---

## Running Tests

```bash
cd firmware && pio test -e native
cd dashboard && python3 -m pytest tests
cd sim && npm test && npm run build
```

Optional browser simulator (local preview):
```bash
cd sim && npm install && npm run dev
```

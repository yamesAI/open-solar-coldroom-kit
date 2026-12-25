# Open Solar Cold Room (Thermal PCM Battery) Simulator (`sim/`)

**Live Portal:** https://open-solar-coldroom-kit.yamesai.workers.dev/  
**Unified 5-Kit Hub & 1-Click Firmware Flasher:** https://open-alternative-energy.yamesai.workers.dev/

Interactive 24-hour and 48-hour off-grid thermal energy simulator for **Kit 02 (`yamesAI/open-solar-coldroom-kit`)**. Models how ordinary food-grade jugs filled with 4% salt-water Phase Change Material (PCM) freeze during peak midday sun and hold produce at `2 °C–8 °C` overnight—replacing \$3,000+ of lithium battery banks.

![5-Piece Solar Cold Room Overview](public/images/coldroom-5-pieces-overview.jpg)

---

## Features

- **Interactive Live Thermal Cutaway SVG** — Real-time animated roof solar irradiance, PCM ice-jug freeze state (`0–100%` frozen), insulated box air temperature, and compressor status.
- **24 h / 48 h Multi-Curve Canvas Charts (`src/ui/`)** — Plots ambient outside heat vs. inside cold-room temperature vs. PCM latent freeze fraction, plus solar PV harvest vs. compressor watts.
- **Thermal & Spoilage Physics (`src/sim/`)** — Computes wall heat conduction (`U · A · ΔT`), door-opening infiltration, produce respiration load, latent fusion energy (`~310 kJ/kg` salt-water PCM), compressor COP & 300 s anti-short-cycle lockouts, and modeled SDG 2 / SDG 12 post-harvest food-loss savings (`verified: false`).
- **Live Salt-Water Ice-Jug Recipe & Shopkeeper Cards** — Calculates exact 5 L jug count, salt grams (`4%` by weight), `10%` freeze-expansion air gap, and printable store scripts.

---

## Quick Start (Local Development)

```bash
cd sim
npm ci
npm run dev      # http://localhost:5173
```

## Verification & Build

```bash
npm test         # Run Node unit tests for 24h/48h thermal & PCM freeze physics
npm run build    # TypeScript strict check + Vite production bundle (dist/)
```

## Deploying to Cloudflare Workers

Configured via [`wrangler.jsonc`](wrangler.jsonc) serving `./dist`:

```bash
npx wrangler deploy
```

> **Safety Notice:** Educational sizing model only (`UNVERIFIED`). Always install an interior walk-in safety release latch, mount all electronics OUTSIDE the cold box, and hire a licensed HVAC technician for refrigerant handling. See [`../SAFETY.md`](../SAFETY.md).

# Start Here: Complete Beginner's Guide (No Engineering Needed!)

**Never built a cold room or wired electronics before? You are in the right place.**

This guide explains how a solar ice-bank cold room keeps farm produce fresh for weeks—and splits the build into **easy steps anyone can do** vs. **specialized steps you hire a local technician for**.

> **Important Safety Rule:** Read [SAFETY.md](SAFETY.md) first. Never lock a walk-in door without an inside push-release handle, mount all electronics **outside** the cold box, and **always hire a certified local cooling (HVAC) technician** for refrigerant pipes and mains power. Never use this for vaccines.

---

## Can I Build This With Zero Experience?

- **Time needed:** 1 weekend for the controller & ice-jug bank + 1–2 days with a local carpenter/HVAC technician for the insulated room.
- **Tools you need at home:** Phillips (+) and flat (−) screwdrivers, scissors/wire cutters, measuring tape, electrical tape, clean funnel, kitchen scale, and a basic \$10 voltage tester (multimeter).
- **Skill levels used in this guide:**
  - 🟢 **Anyone Can Do This:** Mixing saltwater ice jugs, clipping sensors, plugging in low-voltage control wires.
  - 🟡 **Ask a Local Carpenter / Solar Shop:** Building/sealing the insulated box or mounting rooftop solar panels.
  - 🔴 **Licensed Cooling (HVAC) / Electrical Pro ONLY:** Connecting the compressor refrigerant lines (especially climate-friendly propane refrigerant) or 120 V/230 V wall electricity.

---

## How Does It Stay Cold All Night Without Huge Batteries? (Plain English)

![Open-Source Off-Grid Solar Walk-In Cold Room — Cutaway Overview of the 5 Main Pieces](docs/images/coldroom-5-pieces-overview.jpg)

Think of it like a giant picnic cooler with an automatic helper:

1. **Free Daytime Sunlight:** Solar panels power a small cooling unit during sunny midday hours.
2. **The Ice-Jug "Thermal Battery":** Instead of buying \$3,000 of giant lithium batteries, you fill ordinary food-safe plastic water jugs with clean water (or lightly salted water) and stack them inside the room. The daytime sun freezes those jugs solid!
3. **Cold All Night:** After sunset, the frozen jugs slowly absorb heat—keeping vegetables, fruit, or milk crisp at **2 °C–8 °C** overnight while only using a tiny buffer battery for the brain and fan.
4. **The \$5 Brain Box (Outside the Room):** Watches 3 thermometers (room air, cooling coil, and ice jugs) and a magnetic door switch. It protects the compressor from turning on/off too fast and melts frost off the coil automatically.

---

## Step-by-Step Visual Cheat Sheet (Print or Save to Phone)

![Solar Cold Room Kit — 4-Step Beginner Assembly & Safety Guide](docs/images/coldroom-step-by-step-guide.jpg)

---

## Step 0: Where Do I Buy Parts?

Skip the technical spreadsheet for now.
Open **[SHOPPING-GUIDE.md](SHOPPING-GUIDE.md)** on your phone or print it out.

- Every item is grouped by **real local stores** (hardware store, solar shop, air-conditioning shop, electronics shop).
- Each card has an exact **"Show This to the Shopkeeper"** sentence and a **"DO NOT BUY IF..."** trap warning.
- **Start with `[CORE]` items only.** You can add the optional data logger later!

---

## Step 1: Your 10-Minute "First Win" (Before Buying Big Parts!) 🟢

Test the \$5 brain board on your kitchen table first—zero coding required!

**Parts needed right now:** 1× ESP32 (or Raspberry Pi Pico 2) brain board, 1× small screen, 1× USB cable
**Tools needed right now:** Any computer with Chrome/Edge browser

1. Plug the brain board into your computer with a USB data cable.
2. **No-code install option:**
   - **If using a Raspberry Pi Pico 2:** Hold the tiny white `BOOTSEL` button while plugging in USB. Drag and drop the `.uf2` file onto the drive that appears—just like copying a photo!
   - **If using an ESP32:** Use a 1-click browser installer (**ESP Web Tools** in Chrome Web Serial, or the free Android `ESPFlash` app over USB) once a release `.bin` is published.
   - *(Developers compiling from source can follow [BUILD-GUIDE.md](BUILD-GUIDE.md).)*
3. Plug the 4-wire screen into the brain board (`+` to `3.3V`, `-` to `GND`).

> **✋ Stop and Check Your Work (30 seconds):**
> - Does the small screen light up and show temperatures (`Rm`, `Cl`, `PCM`)?
> - If yes, you just set up the cold room brain! Unplug USB before wiring sensors.

---

## Step 2: Prepare the Insulated Room & Ice-Jug Bank 🟢 / 🟡

**Parts needed right now:** Insulated chamber with inside safety door handle, clean 2–5 L food-grade plastic jugs, clean water + ordinary non-iodized kitchen salt
**Tools needed right now:** Funnel, kitchen scale, measuring cup

1. **Mandatory Walk-In Safety Check:** Before closing any walk-in door, test that the **inside mechanical push-release latch** opens the door effortlessly from the inside.
2. Fill each clean plastic jug **only 90% full** (leave 10% empty air space at the top so freezing water does not crack the plastic!).
   - *For 4 °C–8 °C vegetables:* Use plain clean water (`0 °C` freeze).
   - *For colder 2 °C–5 °C greens or dairy:* Dissolve **40 grams of kitchen salt per liter of water** (~4% brine, freezes around `-2.5 °C`).
3. Screw caps on tight and space the jugs 2 cm apart on a sturdy back shelf (use [cad/pcm_jug_spacer.scad](cad/pcm_jug_spacer.scad) clips or wooden slats) so cold air flows around every jug.

> **✋ Stop and Check Your Work (30 seconds):**
> - Turn one jug upside down for 10 seconds—any drips? Tighten or replace the cap.
> - Can your fingers fit easily between every jug for airflow?

---

## Step 3: Wire the 3 Thermometers & Door Switch (Power OFF!) 🟢

**STOP — Order Guard:** Keep the battery and cooling unit **completely disconnected**! Mount the controller box **OUTSIDE** the insulated room in a dry, shaded spot.

**Parts needed right now:** Controller box, 3× waterproof metal thermometer probes, 1× magnetic door switch, small safety resistor (`10 kΩ`)
**Tools needed right now:** Small flat screwdriver, electrical tape, zip ties

1. Run the 3 thin waterproof thermometer cables through a sealed hole into the cold room:
   - **Probe 1 (Room):** Hang mid-height away from the door.
   - **Probe 2 (Coil):** Clip tightly onto the metal cooling fins so it spots frost early.
   - **Probe 3 (Ice Bank):** Tape snugly against the side of a middle ice jug.
2. Screw the magnetic door switch to the door frame so the two halves line up when shut.
3. Attach the small `10 kΩ` safety resistor between the compressor control pin and `GND` (this keeps the compressor safely OFF while the brain wakes up). See [docs/WIRING.md](docs/WIRING.md) for exact pin numbers.

> **✋ Stop and Check Your Work (30 seconds):**
> - Tug every screw-terminal wire gently—none should slip out.
> - Dip Probe 2 into a cup of ice + water: does the screen read close to `0.0 °C`?

---

## Step 4: 📸 30-Second Phone Photo Safety Check (Before Calling Your Tech!)

Before connecting battery power or letting a technician hook up the cooling unit, take **one bright overhead photo** of your wired outside controller box. Send it to a mentor or paste it into Gemini / any vision AI with this exact message:

> "I am a beginner building an open-source solar cold room controller and have NOT connected compressor power yet. Please check my photo before power-on:
> 1. Is the controller box mounted cleanly with no loose copper strands sticking out of terminals?
> 2. Is the small 10 kΩ pull-down resistor connected between the compressor signal pin and GND?
> 3. Do all RED (+) and BLACK (−) low-voltage wires match the `+` and `−` markings on the 5 V step-down box?
> 4. Are the 3 thermometer probes and magnetic door switch securely seated?
> Give me a simple PASS or STOP list in plain everyday English."

---

## Step 5: Safe Bench Test & Licensed Technician Hookup 🔴

1. **Dry-run test first (NO compressor power):** Power only the 5 V brain board.
   - Verify the compressor signal stays **OFF for 5 full minutes** after boot (protects the motor!).
   - Open the door magnet—verify the screen flashes `DOOR!` and the fan pauses.
   - Unplug one thermometer—verify the screen shows `FAULT` and the buzzer beeps.
2. **Hire a licensed local cooling/electrical technician** to connect the cooling unit relay/contactor, solar/battery DC breaker, earthing, and refrigerant lines.
3. Run the empty room for **24 hours** to confirm the ice jugs freeze during the day and hold cold overnight before loading your harvest!

---

## Plain-English Troubleshooting ("If Something Goes Wrong")

| What You See | Likely Cause | Simple 1-Line Fix |
|---|---|---|
| **Compressor will not turn on right away** | Built-in 5-minute safety wait | Totally normal! Wait 5 minutes—this prevents burning out the cooling motor. |
| **Screen says `FAULT` and buzzer beeps** | A thermometer cable came loose or battery is low | Check the 3 thermometer screw terminals and check battery voltage on screen. |
| **Ice builds up thick on cooling fins** | Coil thermometer slipped off the metal fins | Clip Probe 2 tightly back onto the fins so automatic defrost kicks in at `0.5 °C`. |
| **Room warms up too fast at night** | Door gasket leak, sun hitting roof, or too few ice jugs | Add roof shade, check door seal with a flashlight inside, or add more saltwater jugs. |
| **Screen says `DOOR!` when door is shut** | Magnet misaligned or wrong switch type | Move the magnet within 1 cm of the switch (or confirm you bought a Normally-Closed switch). |

*Want to size your exact chamber, solar panels, and ice-jug weight before buying parts? Try the free [24h/48h Solar Cold Room Simulator](https://open-solar-coldroom-kit.yamesai.workers.dev/)!*

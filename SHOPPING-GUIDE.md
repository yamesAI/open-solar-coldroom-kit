# Where to Buy Parts & "Show This to the Shopkeeper" Guide

> Generated from `BOM.csv`. **Start with items marked `CORE` first**—skip `OPTIONAL` items until your basic build works!

## Skill Legend
- 🟢 **Total Beginner Friendly:** Basic household tools, no prior experience needed.
- 🟡 **DIY with Care / Local Shop Help:** Easy to ask a local bike, TV, or solar shop for 15 minutes of help.
- 🔴 **Licensed Pro ONLY:** High voltage, mains AC, or flammable refrigerant—do NOT improvise.

## 🏪 Local Hardware, Electrical, or Electronics Shop
*Ask at a general hardware, solar supply, or small electronics/TV repair shop.*

### [CORE] ESP32 dev board (Qty: 1)
- **Skill level:** 🟢 Total Beginner Friendly (basic hand tools)
- **Show/say to the shopkeeper:** *"Hi, I need **1× Any 30-pin/38-pin ESP32 DevKit — or Raspberry Pi Pico 2 (item 14)** (spec: `ESP32-WROOM-32 DevKit, 3.3 V logic, UART + I2C + ADC`)."*
- **Watch out (Anti-Mistake Guard):** DO NOT buy a bare chip without a USB port or pre-soldered pins (unless you own a soldering iron).
- **Free / low-cost reuse option:** Reuse from prior IoT/maker builds or school electronics spares

### [CORE] Waterproof temperature probes (Qty: 3)
- **Skill level:** 🟢 Total Beginner Friendly (basic hand tools)
- **Show/say to the shopkeeper:** *"Hi, I need **3× Generic waterproof DS18B20 1-Wire probes (for T_room, T_coil, T_pcm)** (spec: `DS18B20 stainless-steel probe, 2–3 m shielded cable, -55 to +125 C (+ 1x 4.7 kOhm pull-up)`)."*
- **Watch out (Anti-Mistake Guard):** Double-check the voltage/size number on the label matches the spec before paying.
- **Free / low-cost reuse option:** Salvage from decommissioned aquarium, HVAC, or solar water heater controllers

### [CORE] Compressor control relay / SSR module (Qty: 1)
- **Skill level:** 🔴 Ask a Licensed Pro / Technician to review or install
- **Show/say to the shopkeeper:** *"Hi, I need **1× UL/IEC-listed 25–40 A SSR (with heatsink) or DIN-rail HVAC contactor driven by 3.3 V opto-relay** (spec: `Opto-isolated relay or contactor rated >= 2x compressor LRA; DC or AC load matched + 10 kOhm pull-down on COMP_EN`)."*
- **Watch out (Anti-Mistake Guard):** DO NOT open or charge refrigerant pipes yourself—have a certified local HVAC technician install and test it.
- **Free / low-cost reuse option:** Industrial control panels, old HVAC outdoor units, or surplus solar inverter cabinets (verify contacts)

### [CORE] Evaporator circulation fan + relay (Qty: 1)
- **Skill level:** 🟢 Total Beginner Friendly (basic hand tools)
- **Show/say to the shopkeeper:** *"Hi, I need **1× Weather-sealed 12 V/24 V DC axial fan (e.g. IP55/IP67 cabinet or evaporator fan) + small opto-relay** (spec: `12 V or 24 V DC brushless IP55+ fan + opto-isolated control relay`)."*
- **Watch out (Anti-Mistake Guard):** Double-check the voltage/size number on the label matches the spec before paying.
- **Free / low-cost reuse option:** Salvage from server racks, telecom cabinets, or old 24 V commercial refrigerators

### [CORE] Magnetic door reed switch (normally closed) (Qty: 1)
- **Skill level:** 🟢 Total Beginner Friendly (basic hand tools)
- **Show/say to the shopkeeper:** *"Hi, I need **1× Standard security alarm magnetic door contact switch (NC type)** (spec: `NC contact closed when door shut; open wire reads as DOOR OPEN`)."*
- **Watch out (Anti-Mistake Guard):** DO NOT buy a normally-open (NO) switch if the plan requires normally-closed (NC)—ask the clerk to verify with a multimeter.
- **Free / low-cost reuse option:** Salvage from old alarm systems or commercial display coolers

### [CORE] 1.3 in OLED display (Qty: 1)
- **Skill level:** 🟢 Total Beginner Friendly (basic hand tools)
- **Show/say to the shopkeeper:** *"Hi, I need **1× Generic 1.3" SH1106 or 0.96" SSD1306 I2C OLED (same display as open-ebike-kit)** (spec: `SH1106 128x64, I2C, 3.3 V`)."*
- **Watch out (Anti-Mistake Guard):** Double-check the voltage/size number on the label matches the spec before paying.
- **Free / low-cost reuse option:** Salvage from old 3D printers or DIY instruments

### [CORE] Momentary push buttons + piezo buzzer (Qty: 3)
- **Skill level:** 🟢 Total Beginner Friendly (basic hand tools)
- **Show/say to the shopkeeper:** *"Hi, I need **3× 3x panel-mount momentary switches + 5 V piezo buzzer from any local electronics shop** (spec: `UP, DOWN, MODE/MUTE buttons + 3.3 V/5 V active piezo alarm buzzer`)."*
- **Watch out (Anti-Mistake Guard):** Double-check the voltage/size number on the label matches the spec before paying.
- **Free / low-cost reuse option:** Scrap appliances, control panels, or old alarm keypads

### [CORE] DC-DC buck converter (logic rail) (Qty: 1)
- **Skill level:** 🟢 Total Beginner Friendly (basic hand tools)
- **Show/say to the shopkeeper:** *"Hi, I need **1× 48–72 V to 5 V DC-DC buck module (isolated preferred; separate from Pi Zero rail)** (spec: `Input >= 60 V DC (for 24 V/48 V bus), output 5 V >= 1 A (logic board only)`)."*
- **Watch out (Anti-Mistake Guard):** DO NOT buy a 12 V/24 V car USB buck converter if your battery is 48 V—verify input rating is >= 60 V DC.
- **Free / low-cost reuse option:** 48 V telecom/PoE power supplies or discarded e-bike DC-DC modules

### [CORE] Main DC fuse, holder, and isolator switch (Qty: 1)
- **Skill level:** 🔴 Ask a Licensed Pro / Technician to review or install
- **Show/say to the shopkeeper:** *"Hi, I need **1× Solar DC cartridge fuse + holder or DIN-rail DC MCB from local solar electrical shop** (spec: `DC rated >= 60 V (for 48 V bus) or >= 32 V (for 24 V bus); sized to wire/BMS rating`)."*
- **Watch out (Anti-Mistake Guard):** DO NOT buy a standard 12 V / 32 V car blade fuse—it can arc and fail on 48 V DC.
- **Free / low-cost reuse option:** Decommissioned solar combiner boxes (verify DC voltage/interrupt rating)

### [CORE] Voltage divider resistors (Qty: 1)
- **Skill level:** 🟢 Total Beginner Friendly (basic hand tools)
- **Show/say to the shopkeeper:** *"Hi, I need **1× 1/4 W 1% metal-film resistors (e.g. 100 kOhm / 4.7 kOhm for 48 V bus)** (spec: `Battery/solar sense to MCU ADC (scaled < 3.3 V max)`)."*
- **Watch out (Anti-Mistake Guard):** Double-check the voltage/size number on the label matches the spec before paying.
- **Free / low-cost reuse option:** Any scrap electronics PCB (verify resistance and tolerance first)

### [CORE] PCM thermal battery containers + brine (Qty: 1)
- **Skill level:** 🟢 Total Beginner Friendly (basic hand tools)
- **Show/say to the shopkeeper:** *"Hi, I need **1× Food-grade HDPE water jugs/jerrycans or stainless ice trays + non-iodized salt** (spec: `Food-grade 2–5 L HDPE jugs (15–25 kg/m3 chamber volume) + clean water or 3–5% NaCl food salt`)."*
- **Watch out (Anti-Mistake Guard):** Double-check the voltage/size number on the label matches the spec before paying.
- **Free / low-cost reuse option:** Clean reused food-grade HDPE oil/water jerrycans (thoroughly sanitized)

### [CORE] Insulated chamber materials + safety door latch (Qty: 1)
- **Skill level:** 🟢 Total Beginner Friendly (basic hand tools)
- **Show/say to the shopkeeper:** *"Hi, I need **1× Local cold-room PIR sandwich panels, insulated shipping container retrofit, or wood-frame + straw-clay/EPS + vapor barrier** (spec: `100 mm PIR / 150 mm EPS / bio-insulation + vapor barrier + mechanical inside-release door latch`)."*
- **Watch out (Anti-Mistake Guard):** Double-check the voltage/size number on the label matches the spec before paying.
- **Free / low-cost reuse option:** Decommissioned refrigerated truck box (reefer) or salvaged insulated cold-store panels

## 🏪 Local Air-Conditioning / Refrigeration (HVAC) Shop
*Have a licensed HVAC technician handle refrigerant pipes and compressor hookup.*

### [CORE] Cooling unit (DC solar compressor or local inverter AC) (Qty: 1)
- **Skill level:** 🔴 Ask a Licensed Pro / Technician to review or install
- **Show/say to the shopkeeper:** *"Hi, I need **1× Local HVAC supplier R290/R600a DC condensing unit or standard high-efficiency split AC (qualified HVAC install)** (spec: `24 V/48 V DC R290 compressor condensing unit OR locally available 9,000–12,000 BTU inverter AC`)."*
- **Watch out (Anti-Mistake Guard):** DO NOT open or charge refrigerant pipes yourself—have a certified local HVAC technician install and test it.
- **Free / low-cost reuse option:** Refurbished commercial beverage cooler condensing unit or used inverter mini-split

## 🏪 Online Electronics Store or Local Maker / Robotics Shop
*Search online or ask a local university maker space / electronics distributor.*

### [ALTERNATIVE] Raspberry Pi Pico 2 (RP2350) - alternative to ESP32 (Qty: 1)
- **Skill level:** 🟢 Total Beginner Friendly (basic hand tools)
- **Show/say to the shopkeeper:** *"Hi, I need **1× Official Raspberry Pi Pico 2 (RP2350) running identical coldroom_core C++11 firmware** (spec: `RP2350 variant: 3.3 V logic drop-in alternative to item 1`)."*
- **Watch out (Anti-Mistake Guard):** DO NOT buy a bare chip without a USB port or pre-soldered pins (unless you own a soldering iron).
- **Free / low-cost reuse option:** Reuse from STEM/maker projects

### [OPTIONAL-DASHBOARD] Raspberry Pi Zero 2 W + dedicated 5 V buck + microSD (optional logger) (Qty: 1)
- **Skill level:** 🟢 Total Beginner Friendly (basic hand tools)
- **Show/say to the shopkeeper:** *"Hi, I need **1× Optional: Raspberry Pi Zero 2 W + 16 GB Class 10 microSD + separate 5 V >= 2 A buck** (spec: `Informational UART logger ($SCR,1) + CSV/SDG JSON export; dedicated 5 V >= 1.5 A buck`)."*
- **Watch out (Anti-Mistake Guard):** DO NOT buy a 12 V/24 V car USB buck converter if your battery is 48 V—verify input rating is >= 60 V DC.
- **Free / low-cost reuse option:** Used Pi Zero/Pi 3/Orange Pi with 3.3 V UART + surplus microSD card

## 🏪 Local 3D Printing Shop, FabLab, or Hardware Store Alternative
*Bring the .stl file on a USB stick and ask for outdoor PETG or ASA plastic (not PLA).*

### [CORE] 3D-printed enclosure & clips (Qty: 1)
- **Skill level:** 🟢 Total Beginner Friendly (basic hand tools)
- **Show/say to the shopkeeper:** *"Hi, I need **1× Local 3D printing service (PETG/ASA) or IP65 electrical junction box + aluminum/PVC clips** (spec: `cad/*.scad printed in PETG or ASA`)."*
- **Watch out (Anti-Mistake Guard):** DO NOT print outdoor or heat-exposed mounts in PLA plastic—it softens in the sun. Ask for PETG or ASA.
- **Free / low-cost reuse option:** Standard off-the-shelf IP65 PVC electrical box and aluminum sheet strips

## 🏪 Local Solar Panel & Inverter Installer
*Ask for standard off-grid solar components; avoid cloud-locked proprietary kits.*

### [OPTIONAL-SOLAR] Solar PV array + MPPT + LFP buffer battery (optional) (Qty: 1)
- **Skill level:** 🟡 DIY with Care or Local Bike/Solar Shop Help
- **Show/say to the shopkeeper:** *"Hi, I need **1× Local solar installer commodity monocrystalline panels + 48 V MPPT + LiFePO4 rack/wall pack** (spec: `1–3 kWp PV panels + MPPT charge controller + 24 V/48 V LiFePO4 battery with smart BMS`)."*
- **Watch out (Anti-Mistake Guard):** DO NOT buy an unlabeled battery without a documented BMS safety board or matching charger voltage.
- **Free / low-cost reuse option:** Second-life graded EV/LFP modules (qualified assembly only) or surplus utility solar panels

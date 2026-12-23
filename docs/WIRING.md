# Wiring Diagram & Pinout (`open-solar-coldroom-kit` v1)

> **Safety reminder:** Mount the controller enclosure, fuses, relays/contactors, and battery **OUTSIDE** the insulated cold chamber (critical for R290/R600a flammable refrigerant safety; see [SAFETY.md](../SAFETY.md)). Every safety interlock runs on the ESP32 or Pico 2—never on the optional Pi Zero 2 W.

## System Block Diagram

```mermaid
flowchart LR
    PV["Solar PV Array\n(optional-solar)"] --> MPPT["MPPT Charge Controller"]
    MPPT --> BATT["24 V / 48 V LFP Buffer\n+ Smart BMS"]
    BATT --> FUSE["DC Main Fuse & Isolator\n(>= 60 V DC rated)"]
    FUSE --> BUCK1["5 V Logic Buck\n(MCU only)"]
    FUSE --> BUCK2["Separate 5 V Buck\n(optional Pi Zero)"]
    FUSE --> VDIV["Voltage Divider\n(< 3.3 V ADC)"]

    BUCK1 --> MCU["ESP32 or Pico 2\n(coldroom_core)"]
    VDIV --> MCU
    PROBES["3x DS18B20 Probes\n(T_room, T_coil, T_pcm)\n+ 4.7 kOhm pull-up"] --> MCU
    DOOR["NC Door Reed Switch\n(to GND)"] --> MCU
    BTNS["3x Buttons\n(UP / DOWN / MODE)"] --> MCU

    MCU --> OLED["1.3 in SH1106 OLED\n(I2C)"]
    MCU --> BUZZ["Piezo Alarm Buzzer"]
    MCU -->|"COMP_EN + 10 kOhm pull-down"| SSR["Opto-Isolated SSR / Contactor\n(Outside Chamber)"]
    MCU -->|"FAN_EN"| FANRLY["Evaporator Fan Relay"]
    SSR --> COMP["DC Compressor or Local AC Unit\n(Qualified HVAC Install)"]
    FANRLY --> FAN["IP55 Evaporator Fan"]

    MCU -. "UART TX 115200 8N1\n($SCR,1 read-only)" .-> PI["Optional Pi Zero 2 W\n(CSV + sdg-impact-v1 Logger)"]
    BUCK2 -.-> PI
```

## Reference Pinout Table (3.3 V Logic)

| Signal | Direction | ESP32 GPIO | Pico 2 (RP2350) GPIO | Hardware Notes |
|---|---|---:|---:|---|
| `ONEWIRE_BUS` | Bi-dir | `GPIO 4` | `GP 4` | 3× DS18B20 (`T_room`, `T_coil`, `T_pcm`) + **4.7 kΩ pull-up to 3.3 V** |
| `DOOR_NC` | Input (`INPUT_PULLUP`) | `GPIO 16` | `GP 16` | Closed to GND when door shut; open wire = `DOOR OPEN` |
| `COMP_EN` | Output | `GPIO 25` | `GP 10` | **Mandatory 10 kΩ pull-down to GND** (default OFF at reset) |
| `FAN_EN` | Output | `GPIO 26` | `GP 11` | Drives evaporator circulation fan opto-relay |
| `BUZZER_EN` | Output | `GPIO 27` | `GP 12` | Active piezo alarm (door open > 60 s or `FAULT`) |
| `BATT_ADC` | Analog In | `GPIO 34` | `GP 26` (`ADC0`) | Voltage divider scaled `< 3.3 V` at max battery/MPPT voltage |
| `I2C_SDA / SCL` | I2C | `GPIO 21 / 22` | `GP 6 / 7` | 1.3" SH1106 OLED (`0x3C`) |
| `BTN_UP / DN / MODE` | Input (`INPUT_PULLUP`) | `GPIO 32 / 33 / 14` | `GP 18 / 19 / 20` | Momentary switches to GND |
| `UART_TX` (to Pi) | Output (3.3 V) | `GPIO 17` (`TX2`) | `GP 0` (`UART0 TX`) | One-way `$SCR,1` telemetry to optional Pi Zero 2 W `GPIO15 (RX)` + shared GND |

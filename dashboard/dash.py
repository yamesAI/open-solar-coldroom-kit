# SPDX-License-Identifier: MIT
"""Optional Pi Zero 2 W cold-room logger: reads $SCR,1 UART lines, logs CSV, writes sdg-impact-v1 JSON.
Informational only: compressor, defrost, and safety cutoffs always run on the ESP32/Pico 2.

    python3 dash.py --port /dev/serial0 --log sessions/ --stored-kg 500 --solar-share 1.0
"""
import argparse
import csv
import datetime
import json
import os
import sys
import time

from impact import ColdRoomSession
from telemetry import parse

FIELDS = [
    "ms", "state", "fault", "room_c", "coil_c", "pcm_c", "target_c",
    "batt_v", "comp_on", "fan_on", "door_open", "power_w",
    "compliance_pct", "energy_total_wh", "food_loss_avoided_kg_est", "co2e_avoided_g_est",
]


def render(s, sess: ColdRoomSession) -> str:
    pwr = "n/a" if s.power_w is None else f"{s.power_w:.0f} W"
    return (
        f"\x1b[2J\x1b[H"
        f"ColdRoom {s.state:<9} {s.fault}\n"
        f"Room {s.room_c:5.1f} C  Coil {s.coil_c:5.1f} C  PCM {s.pcm_c:5.1f} C  Tgt {s.target_c:4.1f} C\n"
        f"Batt {s.batt_v:5.1f} V  Comp {'ON' if s.comp_on else 'OFF'}  Fan {'ON' if s.fan_on else 'OFF'}  Door {'OPEN' if s.door_open else 'SHUT'}  Pwr {pwr}\n"
        f"Compliance {sess.compliance_pct():5.1f}%  Energy {sess.energy_total_wh:6.1f} Wh\n"
        f"Est. food saved {sess.food_loss_avoided_kg():6.1f} kg  CO2e {sess.co2e_avoided_g() / 1000:6.2f} kg\n"
    )


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", default="/dev/serial0")
    ap.add_argument("--baud", type=int, default=115200)
    ap.add_argument("--log", default="sessions")
    ap.add_argument("--stored-kg", type=float, default=0.0)
    ap.add_argument("--max-safe-c", type=float, default=8.0)
    ap.add_argument("--solar-share", type=float, default=1.0)
    ap.add_argument("--diesel-displaced-share", type=float, default=0.0)
    a = ap.parse_args(argv)

    import serial  # pyserial; imported here so unit tests do not require hardware

    os.makedirs(a.log, exist_ok=True)
    stamp = time.strftime("%Y%m%d-%H%M%S")
    csv_path = os.path.join(a.log, f"coldroom-{stamp}.csv")
    json_path = os.path.join(a.log, f"coldroom-{stamp}-sdg.json")
    start_utc = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    sess = ColdRoomSession(
        max_safe_c=a.max_safe_c,
        stored_kg=a.stored_kg,
        solar_share=a.solar_share,
        diesel_displaced_share=a.diesel_displaced_share,
    )

    try:
        with serial.Serial(a.port, a.baud, timeout=2) as port, open(csv_path, "w", newline="") as fh:
            w = csv.writer(fh)
            w.writerow(FIELDS)
            while True:
                s = parse(port.read_until(expected=b"\n", size=192).decode("ascii", "replace"))
                if s is None:
                    continue
                sess.add(s.ms, s.room_c, s.door_open, s.power_w)
                w.writerow([
                    s.ms, s.state, s.fault, s.room_c, s.coil_c, s.pcm_c, s.target_c,
                    s.batt_v, int(s.comp_on), int(s.fan_on), int(s.door_open),
                    "" if s.power_w is None else s.power_w,
                    round(sess.compliance_pct(), 2),
                    round(sess.energy_total_wh, 2),
                    round(sess.food_loss_avoided_kg(), 2),
                    round(sess.co2e_avoided_g(), 1),
                ])
                fh.flush()
                sys.stdout.write(render(s, sess))
                sys.stdout.flush()
    except KeyboardInterrupt:
        end_utc = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        with open(json_path, "w", encoding="utf-8") as jh:
            json.dump(sess.sdg_summary(period_start_utc=start_utc, period_end_utc=end_utc), jh, indent=2)
    return 0


if __name__ == "__main__":
    sys.exit(main())

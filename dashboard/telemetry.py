# SPDX-License-Identifier: MIT
"""Parser for the $SCR,1 UART telemetry line (docs/TELEMETRY.md)."""
from dataclasses import dataclass
from typing import Optional

STATES = ["OFF", "IDLE", "COOL", "SOLAR_PCM", "DEFROST", "FAULT"]
FAULTS = ["", "SENSOR_ROOM", "SENSOR_COIL", "SENSOR_PCM", "LOW_BATT", "OVER_TEMP"]


@dataclass
class Sample:
    ms: int
    state: str
    fault: str
    room_c: float
    coil_c: float
    pcm_c: float
    target_c: float
    batt_v: float
    comp_on: bool
    fan_on: bool
    door_open: bool
    power_w: Optional[float]  # None = not measured


def checksum(body: str) -> int:
    c = 0
    for ch in body.encode("ascii"):
        c ^= ch
    return c


def parse(line: str) -> Optional[Sample]:
    """Return a Sample, or None for malformed framing, checksum, version, or field values."""
    line = line.strip()
    if not line.startswith("$") or "*" not in line:
        return None
    body, _, cs = line[1:].rpartition("*")
    try:
        if int(cs, 16) != checksum(body):
            return None
        f = body.split(",")
        if len(f) != 14 or f[0] != "SCR" or f[1] != "1":
            return None
        state, fault = int(f[3]), int(f[4])
        if not (0 <= state < len(STATES)) or not (0 <= fault < len(FAULTS)):
            return None
        comp, fan, door = int(f[10]), int(f[11]), int(f[12])
        if comp not in (0, 1) or fan not in (0, 1) or door not in (0, 1):
            return None
        power_w = int(f[13])
        return Sample(
            ms=int(f[2]),
            state=STATES[state],
            fault=FAULTS[fault],
            room_c=int(f[5]) / 10.0,
            coil_c=int(f[6]) / 10.0,
            pcm_c=int(f[7]) / 10.0,
            target_c=int(f[8]) / 10.0,
            batt_v=int(f[9]) / 10.0,
            comp_on=bool(comp),
            fan_on=bool(fan),
            door_open=bool(door),
            power_w=None if power_w < 0 else float(power_w),
        )
    except ValueError:
        return None

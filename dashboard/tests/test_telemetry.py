from telemetry import checksum, parse


def frame(body: str) -> str:
    return f"${body}*{checksum(body):02X}\n"


def test_parses_solar_pcm_line():
    s = parse(frame("SCR,1,305000,3,0,38,14,-12,20,542,1,1,0,420"))
    assert s is not None
    assert s.ms == 305000 and s.state == "SOLAR_PCM" and s.fault == ""
    assert s.room_c == 3.8 and s.coil_c == 1.4 and s.pcm_c == -1.2
    assert s.target_c == 2.0 and s.batt_v == 54.2
    assert s.comp_on is True and s.fan_on is True and s.door_open is False
    assert s.power_w == 420.0


def test_parses_fault_and_unmeasured_power():
    s = parse(frame("SCR,1,5000,5,2,65,-1270,10,40,485,0,0,1,-1"))
    assert s is not None
    assert s.state == "FAULT" and s.fault == "SENSOR_COIL"
    assert s.door_open is True and s.power_w is None


def test_rejects_bad_checksum_and_malformed():
    good = frame("SCR,1,1000,1,0,40,30,10,40,510,0,0,0,-1")
    assert parse(good) is not None
    assert parse(good.replace("510", "520")) is None
    for bad in [
        "",
        "garbage",
        frame("SCR,2,1000,1,0,40,30,10,40,510,0,0,0,-1"),
        frame("SCR,1,1000,9,0,40,30,10,40,510,0,0,0,-1"),
        frame("SCR,1,1000,1,0,40,30,10,40,510,2,0,0,-1"),
    ]:
        assert parse(bad) is None

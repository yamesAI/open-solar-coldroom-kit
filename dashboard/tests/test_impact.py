import pytest

from impact import ColdRoomSession


def test_session_compliance_and_energy():
    sess = ColdRoomSession(max_safe_c=8.0, stored_kg=500.0, solar_share=1.0)
    # 1 hour of 10-second steps at 4.0 C, 300 W power
    for i in range(361):
        sess.add(i * 10_000, room_c=4.0, door_open=(i < 6), power_w=300.0)
    assert sess.compliance_pct() == pytest.approx(100.0, abs=0.01)
    assert sess.energy_total_wh == pytest.approx(300.0, rel=1e-3)
    # 500 kg * (0.35 - 0.05) * 1.0 = 150 kg avoided
    assert sess.food_loss_avoided_kg() == pytest.approx(150.0, abs=0.1)


def test_ignores_large_gaps_and_zero_stored_kg():
    sess = ColdRoomSession(stored_kg=0.0, solar_share=0.0)
    sess.add(0, room_c=4.0, door_open=False, power_w=400.0)
    sess.add(60_000, room_c=4.0, door_open=False, power_w=400.0)  # 60 s gap ignored
    assert sess.runtime_s == 0.0
    assert sess.food_loss_avoided_kg() == 0.0


def test_sdg_summary_schema():
    sess = ColdRoomSession(max_safe_c=8.0, stored_kg=200.0, solar_share=1.0)
    sess.add(0, room_c=4.0, door_open=False, power_w=360.0)
    sess.add(10_000, room_c=4.0, door_open=False, power_w=360.0)
    summary = sess.sdg_summary(
        period_start_utc="2026-12-23T06:00:00Z",
        period_end_utc="2026-12-23T06:00:10Z",
    )
    assert summary["schema_version"] == "sdg-impact-v1"
    assert summary["kit_id"] == "open-solar-coldroom-kit"
    assert "12.3" in summary["sdg_targets"]
    assert summary["measured"]["cold_chain_compliance_pct"] == 100.0
    assert summary["estimates"]["food_loss_avoided_kg"] == pytest.approx(60.0, abs=0.1)
    assert summary["assumptions"]["verified"] is False

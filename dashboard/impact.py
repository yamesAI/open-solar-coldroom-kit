# SPDX-License-Identifier: MIT
"""Cold-chain compliance & SDG impact ESTIMATE tracker (docs/TELEMETRY.md).
All food-loss and CO2e figures are unverified estimates, never certified credits.
"""
from dataclasses import dataclass, field
from typing import Any, Dict, Optional

SDG_SCHEMA_VERSION = "sdg-impact-v1"
SDG_TARGETS = ("1.4", "2.1", "2.3", "7.1", "7.2", "12.3", "12.5", "13.2")

DEFAULT_BASELINE_LOSS_SHARE = 0.35   # Reference smallholder ambient spoilage share (35%)
DEFAULT_COLD_ROOM_LOSS_SHARE = 0.05  # Reference residual loss with cold room (5%)
DEFAULT_FOOD_CO2E_G_PER_KG = 500.0   # Conservative farm-gate fresh produce factor (g CO2e/kg)
DEFAULT_DIESEL_G_PER_WH = 0.85       # Small off-grid diesel generator reference (UNVERIFIED)
DEFAULT_GRID_G_PER_WH = 0.444        # Grid electricity factor reference (user-settable)


@dataclass
class ColdRoomSession:
    """Integrates cold-chain compliance, door-open time, energy, and SDG impact estimates."""
    max_safe_c: float = 8.0
    stored_kg: float = 0.0
    baseline_loss_share: float = DEFAULT_BASELINE_LOSS_SHARE
    cold_room_loss_share: float = DEFAULT_COLD_ROOM_LOSS_SHARE
    solar_share: float = 1.0
    diesel_displaced_share: float = 0.0
    food_co2e_g_per_kg: float = DEFAULT_FOOD_CO2E_G_PER_KG
    diesel_g_per_wh: float = DEFAULT_DIESEL_G_PER_WH
    grid_g_per_wh: float = DEFAULT_GRID_G_PER_WH

    runtime_s: float = 0.0
    compliant_s: float = 0.0
    door_open_s: float = 0.0
    energy_total_wh: float = 0.0
    _last_ms: Optional[int] = field(default=None, repr=False)

    def add(self, ms: int, room_c: float, door_open: bool, power_w: Optional[float] = None) -> None:
        if self._last_ms is not None and ms > self._last_ms:
            dt_s = (ms - self._last_ms) / 1000.0
            if dt_s <= 15.0:  # Ignore link gaps > 15 s
                self.runtime_s += dt_s
                if room_c <= self.max_safe_c:
                    self.compliant_s += dt_s
                if door_open:
                    self.door_open_s += dt_s
                if power_w is not None and power_w > 0.0:
                    self.energy_total_wh += power_w * (dt_s / 3600.0)
        self._last_ms = ms

    def compliance_pct(self) -> float:
        if self.runtime_s <= 0.0:
            return 0.0
        return (self.compliant_s / self.runtime_s) * 100.0

    def food_loss_avoided_kg(self) -> float:
        net_loss_delta = max(self.baseline_loss_share - self.cold_room_loss_share, 0.0)
        return max(self.stored_kg, 0.0) * net_loss_delta * (self.compliance_pct() / 100.0)

    def co2e_avoided_g(self) -> float:
        solar_wh = self.energy_total_wh * self.solar_share
        grid_wh = self.energy_total_wh * max(1.0 - self.solar_share, 0.0)
        avoided_diesel_g = solar_wh * self.diesel_displaced_share * self.diesel_g_per_wh
        avoided_food_g = self.food_loss_avoided_kg() * self.food_co2e_g_per_kg
        grid_emissions_g = grid_wh * self.grid_g_per_wh
        return avoided_diesel_g + avoided_food_g - grid_emissions_g

    def sdg_summary(
        self,
        period_start_utc: Optional[str] = None,
        period_end_utc: Optional[str] = None,
        kit_id: str = "open-solar-coldroom-kit",
    ) -> Dict[str, Any]:
        """Export an unverified sdg-impact-v1 JSON-serializable summary."""
        solar_wh = self.energy_total_wh * self.solar_share
        return {
            "schema_version": SDG_SCHEMA_VERSION,
            "kit_id": kit_id,
            "period_start_utc": period_start_utc,
            "period_end_utc": period_end_utc,
            "sdg_targets": list(SDG_TARGETS),
            "measured": {
                "runtime_hours": round(self.runtime_s / 3600.0, 4),
                "cold_chain_compliance_pct": round(self.compliance_pct(), 2),
                "energy_total_wh": round(self.energy_total_wh, 2),
                "energy_solar_wh": round(solar_wh, 2),
                "door_open_minutes": round(self.door_open_s / 60.0, 2),
            },
            "estimates": {
                "food_loss_avoided_kg": round(self.food_loss_avoided_kg(), 2),
                "co2e_avoided_g": round(self.co2e_avoided_g(), 1),
            },
            "assumptions": {
                "stored_kg": self.stored_kg,
                "baseline_loss_share": self.baseline_loss_share,
                "cold_room_loss_share": self.cold_room_loss_share,
                "solar_share": self.solar_share,
                "diesel_displaced_share": self.diesel_displaced_share,
                "food_co2e_g_per_kg": self.food_co2e_g_per_kg,
                "methodology_ref": "docs/TELEMETRY.md",
                "verified": False,
            },
        }

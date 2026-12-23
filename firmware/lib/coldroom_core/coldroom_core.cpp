// SPDX-License-Identifier: MIT
#include "coldroom_core.h"

#include <cmath>
#include <cstdio>

namespace coldroom {

Controller::Controller(const Config& cfg) : cfg_(cfg) {}

void Controller::set_config(const Config& cfg) {
  cfg_ = cfg;
}

void Controller::set_target_c(float target_c) {
  if (!std::isnan(target_c) && !std::isinf(target_c)) {
    if (target_c < 0.0f) target_c = 0.0f;
    if (target_c > 20.0f) target_c = 20.0f;
    cfg_.target_c = target_c;
  }
}

bool Controller::valid_temp(float t) const {
  return !std::isnan(t) && !std::isinf(t) && t >= cfg_.sensor_min_c && t <= cfg_.sensor_max_c;
}

bool Controller::valid_voltage(float v) const {
  return !std::isnan(v) && !std::isinf(v) && v >= 0.0f && v <= 120.0f;
}

bool Controller::lockout_active(uint32_t now_ms) const {
  if (comp_on_) return false;
  if (boot_lockout_armed_) {
    return now_ms < cfg_.min_off_ms;
  }
  return (now_ms - last_comp_off_ms_) < cfg_.min_off_ms;
}

Outputs Controller::step(const Inputs& in) {
  Outputs out;
  out.active_target_c = cfg_.target_c;

  // Track continuous door-open duration for alarm.
  if (in.door_open) {
    if (!door_was_open_) {
      door_was_open_ = true;
      door_open_since_ms_ = in.now_ms;
    }
  } else {
    door_was_open_ = false;
  }
  const bool door_alarm = in.door_open && ((in.now_ms - door_open_since_ms_) >= cfg_.door_alarm_ms);

  auto set_compressor = [&](bool want_on) {
    if (comp_on_ && !want_on) {
      comp_on_ = false;
      boot_lockout_armed_ = false;
      last_comp_off_ms_ = in.now_ms;
    } else if (!comp_on_ && want_on && !lockout_active(in.now_ms)) {
      comp_on_ = true;
      boot_lockout_armed_ = false;
    }
  };

  if (!in.power_on) {
    set_compressor(false);
    state_ = ST_OFF;
    fault_ = FLT_NONE;
    out.state = state_;
    out.fault = fault_;
    out.compressor_on = false;
    out.fan_on = false;
    out.alarm_on = false;
    return out;
  }

  // 1. Hard sensor sanity checks -> immediate safe FAULT shutdown.
  if (!valid_temp(in.room_c)) {
    set_compressor(false);
    state_ = ST_FAULT;
    fault_ = FLT_SENSOR_ROOM;
  } else if (!valid_temp(in.coil_c)) {
    set_compressor(false);
    state_ = ST_FAULT;
    fault_ = FLT_SENSOR_COIL;
  } else if (!valid_temp(in.pcm_c)) {
    set_compressor(false);
    state_ = ST_FAULT;
    fault_ = FLT_SENSOR_PCM;
  } else if (!valid_voltage(in.batt_v) || in.batt_v < cfg_.v_batt_cut ||
             (fault_ == FLT_LOW_BATT && in.batt_v < cfg_.v_batt_recover)) {
    set_compressor(false);
    state_ = ST_FAULT;
    fault_ = FLT_LOW_BATT;
  } else {
    // Clear recoverable faults once inputs return to valid range.
    if (state_ == ST_FAULT) {
      state_ = ST_IDLE;
      fault_ = FLT_NONE;
    }

    // 2. Anti-freeze evaporator coil defrost takes priority over cooling.
    if (state_ == ST_DEFROST) {
      set_compressor(false);
      const bool coil_warm = in.coil_c >= cfg_.coil_defrost_exit_c;
      const bool defrost_expired = (in.now_ms - defrost_start_ms_) >= cfg_.max_defrost_ms;
      if (coil_warm || defrost_expired) {
        state_ = ST_IDLE;
      }
    } else if (in.coil_c <= cfg_.coil_defrost_enter_c) {
      set_compressor(false);
      state_ = ST_DEFROST;
      defrost_start_ms_ = in.now_ms;
    } else {
      // 3. Determine active setpoint (normal vs daytime solar-surplus PCM charging).
      const bool solar_surplus = in.batt_v >= cfg_.v_solar_surplus;
      const bool pcm_needs_charge = in.pcm_c > cfg_.pcm_charged_c;
      const float effective_solar_floor =
          (cfg_.solar_pcm_target_c < cfg_.target_c) ? cfg_.solar_pcm_target_c : cfg_.target_c;

      const bool want_solar_pcm = solar_surplus && pcm_needs_charge;
      out.active_target_c = want_solar_pcm ? effective_solar_floor : cfg_.target_c;

      bool want_comp = comp_on_;
      if (want_solar_pcm) {
        // Pack latent cold into PCM without freezing produce below solar_pcm_target_c.
        if (!comp_on_ && in.room_c >= (effective_solar_floor + 0.5f)) {
          want_comp = true;
        } else if (comp_on_ && in.room_c <= effective_solar_floor) {
          want_comp = false;
        }
      } else {
        if (!comp_on_ && in.room_c >= (cfg_.target_c + cfg_.hysteresis_c)) {
          want_comp = true;
        } else if (comp_on_ && in.room_c <= cfg_.target_c) {
          want_comp = false;
        }
      }

      set_compressor(want_comp);
      if (comp_on_) {
        state_ = want_solar_pcm ? ST_SOLAR_PCM : ST_COOL;
      } else {
        state_ = ST_IDLE;
      }
    }

    // Non-fatal high-temperature spoilage warning flag.
    if (in.room_c >= cfg_.over_temp_c) {
      fault_ = FLT_OVER_TEMP;
    } else if (fault_ == FLT_OVER_TEMP) {
      fault_ = FLT_NONE;
    }
  }

  // Evaporator fan runs during cooling or air-defrost, but pauses when door is open.
  const bool want_fan =
      !in.door_open && (comp_on_ || state_ == ST_DEFROST);

  out.state = state_;
  out.fault = fault_;
  out.compressor_on = comp_on_;
  out.fan_on = want_fan;
  out.alarm_on = (state_ == ST_FAULT) || (fault_ == FLT_OVER_TEMP) || door_alarm;
  return out;
}

uint8_t nmea_checksum(const char* body) {
  uint8_t cs = 0;
  for (const char* p = body; p && *p; ++p) {
    cs ^= static_cast<uint8_t>(*p);
  }
  return cs;
}

static int32_t to_tenths(float v) {
  if (std::isnan(v) || std::isinf(v)) return -9999;
  const float scaled = v * 10.0f;
  return static_cast<int32_t>(scaled >= 0.0f ? (scaled + 0.5f) : (scaled - 0.5f));
}

size_t format_telemetry_line(char* buf, size_t buf_len, const Inputs& in, const Outputs& out) {
  if (!buf || buf_len < 16) return 0;
  char body[128];
  const int n = std::snprintf(
      body, sizeof(body),
      "SCR,1,%lu,%u,%u,%ld,%ld,%ld,%ld,%ld,%u,%u,%u,%ld",
      static_cast<unsigned long>(in.now_ms),
      static_cast<unsigned int>(out.state),
      static_cast<unsigned int>(out.fault),
      static_cast<long>(to_tenths(in.room_c)),
      static_cast<long>(to_tenths(in.coil_c)),
      static_cast<long>(to_tenths(in.pcm_c)),
      static_cast<long>(to_tenths(out.active_target_c)),
      static_cast<long>(to_tenths(in.batt_v)),
      out.compressor_on ? 1U : 0U,
      out.fan_on ? 1U : 0U,
      in.door_open ? 1U : 0U,
      static_cast<long>(in.power_w));
  if (n < 0 || static_cast<size_t>(n) >= sizeof(body)) return 0;

  const uint8_t cs = nmea_checksum(body);
  const int total = std::snprintf(buf, buf_len, "$%s*%02X\n", body, static_cast<unsigned int>(cs));
  if (total < 0 || static_cast<size_t>(total) >= buf_len) return 0;
  return static_cast<size_t>(total);
}

}  // namespace coldroom

// SPDX-License-Identifier: MIT
#ifndef COLDROOM_CORE_H
#define COLDROOM_CORE_H

#include <stddef.h>
#include <stdint.h>

namespace coldroom {

enum State : uint8_t {
  ST_OFF = 0,
  ST_IDLE = 1,
  ST_COOL = 2,
  ST_SOLAR_PCM = 3,
  ST_DEFROST = 4,
  ST_FAULT = 5
};

enum Fault : uint8_t {
  FLT_NONE = 0,
  FLT_SENSOR_ROOM = 1,
  FLT_SENSOR_COIL = 2,
  FLT_SENSOR_PCM = 3,
  FLT_LOW_BATT = 4,
  FLT_OVER_TEMP = 5
};

struct Config {
  float target_c = 4.0f;               // Normal room setpoint (°C)
  float hysteresis_c = 1.5f;           // Compressor cuts IN at target + hysteresis
  float solar_pcm_target_c = 1.5f;     // Lower room floor while charging PCM during peak sun
  float pcm_charged_c = -1.0f;         // PCM fully frozen/charged threshold (°C)
  float coil_defrost_enter_c = 0.5f;   // Enter anti-freeze defrost at/below this coil temp
  float coil_defrost_exit_c = 4.0f;    // Exit defrost at/above this coil temp
  float v_batt_cut = 44.0f;            // Low-battery cutout (48 V LFP default)
  float v_batt_recover = 47.0f;        // Low-battery recovery hysteresis
  float v_solar_surplus = 53.2f;       // Bus voltage indicating strong daytime solar surplus
  float over_temp_c = 12.0f;           // High-temp spoilage alarm threshold
  float sensor_min_c = -40.0f;         // Valid DS18B20 sanity lower bound
  float sensor_max_c = 85.0f;          // Valid DS18B20 sanity upper bound
  uint32_t min_off_ms = 300000UL;      // Mandatory 5-min anti-short-cycle lockout
  uint32_t max_defrost_ms = 1200000UL; // 20-min defrost safety cap
  uint32_t door_alarm_ms = 60000UL;    // Sound door-open alarm after 60 s
};

struct Inputs {
  uint32_t now_ms = 0;
  bool power_on = true;
  float room_c = 4.0f;
  float coil_c = 4.0f;
  float pcm_c = 2.0f;
  float batt_v = 51.2f;
  bool door_open = false;              // True when NC magnetic door contact opens
  int32_t power_w = -1;                // -1 = not measured
};

struct Outputs {
  State state = ST_OFF;
  Fault fault = FLT_NONE;
  bool compressor_on = false;
  bool fan_on = false;
  bool alarm_on = false;
  float active_target_c = 4.0f;
};

class Controller {
 public:
  explicit Controller(const Config& cfg = Config());

  void set_config(const Config& cfg);
  const Config& config() const { return cfg_; }
  void set_target_c(float target_c);

  Outputs step(const Inputs& in);
  bool lockout_active(uint32_t now_ms) const;

 private:
  bool valid_temp(float t) const;
  bool valid_voltage(float v) const;

  Config cfg_;
  State state_ = ST_OFF;
  Fault fault_ = FLT_NONE;
  bool comp_on_ = false;
  uint32_t last_comp_off_ms_ = 0;
  bool boot_lockout_armed_ = true;
  uint32_t defrost_start_ms_ = 0;
  bool door_was_open_ = false;
  uint32_t door_open_since_ms_ = 0;
};

uint8_t nmea_checksum(const char* body);

// Writes a NMEA-framed "$SCR,1,...*HH\n" line into buf. Returns length written (0 on truncation).
size_t format_telemetry_line(char* buf, size_t buf_len, const Inputs& in, const Outputs& out);

}  // namespace coldroom

#endif  // COLDROOM_CORE_H

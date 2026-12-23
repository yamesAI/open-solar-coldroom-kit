// SPDX-License-Identifier: MIT
#include <unity.h>
#include <cmath>
#include <cstring>

#include "coldroom_core.h"

using namespace coldroom;

static Inputs make_nominal(uint32_t now_ms = 400000UL) {
  Inputs in;
  in.now_ms = now_ms;
  in.power_on = true;
  in.room_c = 4.5f;
  in.coil_c = 3.0f;
  in.pcm_c = 1.0f;
  in.batt_v = 51.2f;
  in.door_open = false;
  in.power_w = -1;
  return in;
}

void test_boot_lockout_prevents_immediate_compressor_start() {
  Controller c;
  Inputs in = make_nominal(1000UL);
  in.room_c = 10.0f;  // Warm room, but inside 300 s boot lockout
  Outputs out = c.step(in);
  TEST_ASSERT_FALSE(out.compressor_on);
  TEST_ASSERT_EQUAL(ST_IDLE, out.state);
  TEST_ASSERT_TRUE(c.lockout_active(1000UL));
}

void test_cools_after_lockout_and_respects_hysteresis() {
  Controller c;
  Inputs in = make_nominal(301000UL);
  in.room_c = 6.0f;  // >= target (4.0) + hysteresis (1.5)
  Outputs out = c.step(in);
  TEST_ASSERT_TRUE(out.compressor_on);
  TEST_ASSERT_TRUE(out.fan_on);
  TEST_ASSERT_EQUAL(ST_COOL, out.state);

  // Still cooling at 4.5 C (above target 4.0)
  in.now_ms = 310000UL;
  in.room_c = 4.5f;
  out = c.step(in);
  TEST_ASSERT_TRUE(out.compressor_on);

  // Stops at target 4.0 C and arms 300 s anti-short-cycle lockout
  in.now_ms = 320000UL;
  in.room_c = 4.0f;
  out = c.step(in);
  TEST_ASSERT_FALSE(out.compressor_on);
  TEST_ASSERT_EQUAL(ST_IDLE, out.state);

  // Immediate warm spike must NOT short-cycle compressor
  in.now_ms = 350000UL;
  in.room_c = 8.0f;
  out = c.step(in);
  TEST_ASSERT_FALSE(out.compressor_on);

  // After 300 s off, compressor may restart
  in.now_ms = 621000UL;
  out = c.step(in);
  TEST_ASSERT_TRUE(out.compressor_on);
}

void test_solar_surplus_charges_pcm_to_lower_target() {
  Controller c;
  Inputs in = make_nominal(400000UL);
  in.batt_v = 54.0f;  // Above v_solar_surplus (53.2 V)
  in.pcm_c = 1.5f;    // PCM not yet frozen (target <= -1.0 C)
  in.room_c = 3.0f;   // Below normal 4.0 C target, but above solar floor (1.5 C + 0.5)
  Outputs out = c.step(in);
  TEST_ASSERT_TRUE(out.compressor_on);
  TEST_ASSERT_EQUAL(ST_SOLAR_PCM, out.state);
  TEST_ASSERT_FLOAT_WITHIN(0.01f, 1.5f, out.active_target_c);

  // Once room hits solar floor (1.5 C), compressor pauses to avoid freezing produce
  in.now_ms = 410000UL;
  in.room_c = 1.5f;
  out = c.step(in);
  TEST_ASSERT_FALSE(out.compressor_on);
}

void test_evaporator_antifreeze_defrost_cycle() {
  Controller c;
  Inputs in = make_nominal(400000UL);
  in.room_c = 7.0f;
  in.coil_c = 2.0f;
  Outputs out = c.step(in);
  TEST_ASSERT_TRUE(out.compressor_on);

  // Coil frosts to 0.4 C -> immediate defrost, compressor OFF, fan ON
  in.now_ms = 410000UL;
  in.coil_c = 0.4f;
  out = c.step(in);
  TEST_ASSERT_FALSE(out.compressor_on);
  TEST_ASSERT_TRUE(out.fan_on);
  TEST_ASSERT_EQUAL(ST_DEFROST, out.state);

  // Stays in defrost at 2.5 C
  in.now_ms = 450000UL;
  in.coil_c = 2.5f;
  out = c.step(in);
  TEST_ASSERT_EQUAL(ST_DEFROST, out.state);
  TEST_ASSERT_FALSE(out.compressor_on);

  // Exits defrost once coil reaches 4.0 C
  in.now_ms = 500000UL;
  in.coil_c = 4.1f;
  out = c.step(in);
  TEST_ASSERT_EQUAL(ST_IDLE, out.state);
}

void test_sensor_disconnect_and_nan_fault_cuts_compressor() {
  Controller c;
  Inputs in = make_nominal(400000UL);
  in.room_c = 7.0f;
  TEST_ASSERT_TRUE(c.step(in).compressor_on);

  // DS18B20 disconnect returns -127 C -> immediate FAULT
  in.now_ms = 405000UL;
  in.coil_c = -127.0f;
  Outputs out = c.step(in);
  TEST_ASSERT_EQUAL(ST_FAULT, out.state);
  TEST_ASSERT_EQUAL(FLT_SENSOR_COIL, out.fault);
  TEST_ASSERT_FALSE(out.compressor_on);
  TEST_ASSERT_TRUE(out.alarm_on);

  // NaN on room sensor -> FAULT
  in.now_ms = 406000UL;
  in.coil_c = 3.0f;
  in.room_c = NAN;
  out = c.step(in);
  TEST_ASSERT_EQUAL(ST_FAULT, out.state);
  TEST_ASSERT_EQUAL(FLT_SENSOR_ROOM, out.fault);
  TEST_ASSERT_FALSE(out.compressor_on);
}

void test_low_battery_cutout_and_hysteresis_recovery() {
  Controller c;
  Inputs in = make_nominal(400000UL);
  in.room_c = 8.0f;
  TEST_ASSERT_TRUE(c.step(in).compressor_on);

  in.now_ms = 410000UL;
  in.batt_v = 43.5f;  // Below 44.0 V cutout
  Outputs out = c.step(in);
  TEST_ASSERT_EQUAL(ST_FAULT, out.state);
  TEST_ASSERT_EQUAL(FLT_LOW_BATT, out.fault);
  TEST_ASSERT_FALSE(out.compressor_on);

  // 45.5 V is still below 47.0 V recovery -> stays faulted
  in.now_ms = 420000UL;
  in.batt_v = 45.5f;
  out = c.step(in);
  TEST_ASSERT_EQUAL(ST_FAULT, out.state);
  TEST_ASSERT_EQUAL(FLT_LOW_BATT, out.fault);

  // 48.0 V recovers to IDLE (still respecting 300 s lockout before restarting)
  in.now_ms = 430000UL;
  in.batt_v = 48.0f;
  out = c.step(in);
  TEST_ASSERT_EQUAL(ST_IDLE, out.state);
  TEST_ASSERT_FALSE(out.compressor_on);
}

void test_door_open_pauses_fan_and_alarms_after_timeout() {
  Controller c;
  Inputs in = make_nominal(400000UL);
  in.room_c = 7.0f;
  TEST_ASSERT_TRUE(c.step(in).fan_on);

  in.now_ms = 410000UL;
  in.door_open = true;
  Outputs out = c.step(in);
  TEST_ASSERT_FALSE(out.fan_on);
  TEST_ASSERT_FALSE(out.alarm_on);  // Not yet past 60 s

  in.now_ms = 471000UL;  // 61 s open
  out = c.step(in);
  TEST_ASSERT_FALSE(out.fan_on);
  TEST_ASSERT_TRUE(out.alarm_on);
}

void test_over_temp_alarm_and_power_off() {
  Controller c;
  Inputs in = make_nominal(400000UL);
  in.room_c = 13.5f;
  Outputs out = c.step(in);
  TEST_ASSERT_EQUAL(FLT_OVER_TEMP, out.fault);
  TEST_ASSERT_TRUE(out.alarm_on);
  TEST_ASSERT_TRUE(out.compressor_on);  // Continues cooling to save produce

  in.now_ms = 405000UL;
  in.power_on = false;
  out = c.step(in);
  TEST_ASSERT_EQUAL(ST_OFF, out.state);
  TEST_ASSERT_FALSE(out.compressor_on);
  TEST_ASSERT_FALSE(out.fan_on);
  TEST_ASSERT_FALSE(out.alarm_on);
}

void test_telemetry_line_format_and_checksum() {
  Inputs in = make_nominal(305000UL);
  in.room_c = 3.8f;
  in.coil_c = 1.4f;
  in.pcm_c = -1.2f;
  in.batt_v = 54.2f;
  in.power_w = 420;

  Outputs out;
  out.state = ST_SOLAR_PCM;
  out.fault = FLT_NONE;
  out.compressor_on = true;
  out.fan_on = true;
  out.active_target_c = 2.0f;

  char buf[160];
  size_t len = format_telemetry_line(buf, sizeof(buf), in, out);
  TEST_ASSERT_GREATER_THAN(10, len);
  TEST_ASSERT_EQUAL_CHAR('$', buf[0]);
  TEST_ASSERT_EQUAL_CHAR('\n', buf[len - 1]);
  TEST_ASSERT_NOT_NULL(strstr(buf, "$SCR,1,305000,3,0,38,14,-12,20,542,1,1,0,420*"));
}

int main() {
  UNITY_BEGIN();
  RUN_TEST(test_boot_lockout_prevents_immediate_compressor_start);
  RUN_TEST(test_cools_after_lockout_and_respects_hysteresis);
  RUN_TEST(test_solar_surplus_charges_pcm_to_lower_target);
  RUN_TEST(test_evaporator_antifreeze_defrost_cycle);
  RUN_TEST(test_sensor_disconnect_and_nan_fault_cuts_compressor);
  RUN_TEST(test_low_battery_cutout_and_hysteresis_recovery);
  RUN_TEST(test_door_open_pauses_fan_and_alarms_after_timeout);
  RUN_TEST(test_over_temp_alarm_and_power_off);
  RUN_TEST(test_telemetry_line_format_and_checksum);
  return UNITY_END();
}

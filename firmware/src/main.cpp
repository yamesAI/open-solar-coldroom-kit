// SPDX-License-Identifier: MIT
// Open Solar Cold Room Kit (v1) — ESP32 / Raspberry Pi Pico 2 (RP2350) firmware entrypoint.
// Safety: COMP_EN requires an external 10 kOhm pull-down to GND. Read SAFETY.md before energizing.

#include <Arduino.h>
#include <DallasTemperature.h>
#include <OneWire.h>
#include <U8g2lib.h>
#include <Wire.h>

#include "coldroom_core.h"

#if defined(ARDUINO_ARCH_ESP32)
  #include <esp_task_wdt.h>
  constexpr int PIN_ONEWIRE = 4;
  constexpr int PIN_DOOR_NC = 16;
  constexpr int PIN_COMP_EN = 25;
  constexpr int PIN_FAN_EN = 26;
  constexpr int PIN_BUZZER_EN = 27;
  constexpr int PIN_BATT_ADC = 34;
  constexpr int PIN_BTN_UP = 32;
  constexpr int PIN_BTN_DOWN = 33;
  constexpr int PIN_BTN_MODE = 14;
  constexpr int PIN_UART_TX = 17;
  constexpr float ADC_MAX = 4095.0f;
#elif defined(ARDUINO_ARCH_RP2040)
  constexpr int PIN_ONEWIRE = 4;
  constexpr int PIN_DOOR_NC = 16;
  constexpr int PIN_COMP_EN = 10;
  constexpr int PIN_FAN_EN = 11;
  constexpr int PIN_BUZZER_EN = 12;
  constexpr int PIN_BATT_ADC = 26;
  constexpr int PIN_BTN_UP = 18;
  constexpr int PIN_BTN_DOWN = 19;
  constexpr int PIN_BTN_MODE = 20;
  constexpr float ADC_MAX = 4095.0f;
#else
  #error "Unsupported board: select esp32dev or pico2 in platformio.ini"
#endif

// Voltage divider scale: e.g., 100 kOhm / 4.7 kOhm -> (104.7 / 4.7) = 22.2766
constexpr float BATT_DIVIDER_RATIO = 22.2766f;
constexpr float ADC_VREF = 3.3f;

static OneWire one_wire(PIN_ONEWIRE);
static DallasTemperature sensors(&one_wire);
static U8G2_SH1106_128X64_NONAME_F_HW_I2C oled(U8G2_R0, U8X8_PIN_NONE);
static coldroom::Controller controller;

static uint32_t last_step_ms = 0;
static bool system_power_on = true;

static float read_battery_voltage() {
  const int raw = analogRead(PIN_BATT_ADC);
  return (static_cast<float>(raw) / ADC_MAX) * ADC_VREF * BATT_DIVIDER_RATIO;
}

static void render_oled(const coldroom::Inputs& in, const coldroom::Outputs& out) {
  static const char* STATE_NAMES[] = {"OFF", "IDLE", "COOL", "SOLAR", "DFRST", "FAULT"};
  char line[32];
  oled.clearBuffer();
  oled.setFont(u8g2_font_6x12_tf);
  snprintf(line, sizeof(line), "SCR %-5s Tgt:%.1fC", STATE_NAMES[out.state], out.active_target_c);
  oled.drawStr(0, 12, line);
  snprintf(line, sizeof(line), "Rm:%.1f Cl:%.1f PCM:%.1f", in.room_c, in.coil_c, in.pcm_c);
  oled.drawStr(0, 28, line);
  snprintf(line, sizeof(line), "Bat:%.1fV %s %s", in.batt_v,
           out.compressor_on ? "CMP:ON" : "CMP:OFF",
           in.door_open ? "DOOR!" : "");
  oled.drawStr(0, 44, line);
  snprintf(line, sizeof(line), "Flt:%u Fan:%u Alm:%u",
           static_cast<unsigned>(out.fault), out.fan_on ? 1U : 0U, out.alarm_on ? 1U : 0U);
  oled.drawStr(0, 60, line);
  oled.sendBuffer();
}

void setup() {
  pinMode(PIN_COMP_EN, OUTPUT);
  digitalWrite(PIN_COMP_EN, LOW);  // Safe default OFF
  pinMode(PIN_FAN_EN, OUTPUT);
  digitalWrite(PIN_FAN_EN, LOW);
  pinMode(PIN_BUZZER_EN, OUTPUT);
  digitalWrite(PIN_BUZZER_EN, LOW);

  pinMode(PIN_DOOR_NC, INPUT_PULLUP);
  pinMode(PIN_BTN_UP, INPUT_PULLUP);
  pinMode(PIN_BTN_DOWN, INPUT_PULLUP);
  pinMode(PIN_BTN_MODE, INPUT_PULLUP);

  Serial.begin(115200);
#if defined(ARDUINO_ARCH_ESP32)
  Serial2.begin(115200, SERIAL_8N1, -1, PIN_UART_TX);
  {
    esp_task_wdt_config_t wdt = {
      .timeout_ms = 5000,
      .idle_core_mask = 0,
      .trigger_panic = true,
    };
    if (esp_task_wdt_reconfigure(&wdt) != ESP_OK) esp_task_wdt_init(&wdt);
    esp_task_wdt_add(nullptr);
  }
#elif defined(ARDUINO_ARCH_RP2040)
  analogReadResolution(12);
  Serial1.begin(115200);
  rp2040.wdt_begin(5000);
#endif

  sensors.begin();
  oled.begin();
}

void loop() {
#if defined(ARDUINO_ARCH_ESP32)
  esp_task_wdt_reset();
#elif defined(ARDUINO_ARCH_RP2040)
  rp2040.wdt_reset();
#endif

  const uint32_t now = millis();
  if (now - last_step_ms < 1000UL) {
    delay(20);
    return;
  }
  last_step_ms = now;

  // Simple button handling for target setpoint adjustments.
  if (digitalRead(PIN_BTN_UP) == LOW) {
    controller.set_target_c(controller.config().target_c + 0.5f);
  } else if (digitalRead(PIN_BTN_DOWN) == LOW) {
    controller.set_target_c(controller.config().target_c - 0.5f);
  } else if (digitalRead(PIN_BTN_MODE) == LOW) {
    system_power_on = !system_power_on;
  }

  sensors.requestTemperatures();
  coldroom::Inputs in;
  in.now_ms = now;
  in.power_on = system_power_on;
  in.room_c = sensors.getTempCByIndex(0);
  in.coil_c = sensors.getTempCByIndex(1);
  in.pcm_c = sensors.getTempCByIndex(2);
  in.batt_v = read_battery_voltage();
  in.door_open = (digitalRead(PIN_DOOR_NC) == HIGH);  // NC switch opens -> HIGH = door open
  in.power_w = -1;

  const coldroom::Outputs out = controller.step(in);

  digitalWrite(PIN_COMP_EN, out.compressor_on ? HIGH : LOW);
  digitalWrite(PIN_FAN_EN, out.fan_on ? HIGH : LOW);
  digitalWrite(PIN_BUZZER_EN, out.alarm_on ? HIGH : LOW);

  render_oled(in, out);

  char line[160];
  if (coldroom::format_telemetry_line(line, sizeof(line), in, out) > 0) {
    Serial.print(line);
#if defined(ARDUINO_ARCH_ESP32)
    Serial2.print(line);
#elif defined(ARDUINO_ARCH_RP2040)
    Serial1.print(line);
#endif
  }
}

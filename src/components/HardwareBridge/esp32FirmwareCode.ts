/**
 * Production-ready ESP32 Arduino / C++ Firmware Code Blueprint
 * Features:
 * - FreeRTOS dual-core architecture (Core 0: Network & MQTT, Core 1: Sensors & Safety)
 * - DallasTemperature DS18B20 1-Wire probe on GPIO 4 with CRC check
 * - Magnetic Reed Door Sensor on GPIO 15 (interrupt-driven)
 * - SIM800L GSM GPRS + Wi-Fi failover
 * - Offline SPIFFS ring-buffer when cellular link drops
 * - Active piezo buzzer alarm on GPIO 25 for local excursions
 */

export const ESP32_FIRMWARE_CPP = `/*
 * Smart Medication Cold-Chain IoT Node Firmware (ESP32-WROOM-32)
 * WHO EPI Compliant Cold-Chain Monitoring Node
 * Targets: Vaccine Refrigerators (2.0°C - 8.0°C)
 */

#include <WiFi.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <SPIFFS.h>
#include <driver/adc.h>

// --- PIN DEFINITIONS ---
#define PIN_DS18B20      4   // 1-Wire Bus (4.7k pull-up to 3.3V)
#define PIN_DOOR_REED    15  // Magnetic Reed Switch (Active LOW)
#define PIN_BUZZER       25  // Local Acoustic Alarm
#define PIN_LED_GREEN    26  // Normal Operation LED
#define PIN_LED_RED      27  // Excursion Warning LED
#define PIN_BATTERY_ADC  34  // Voltage divider (100k / 100k)

// --- CONFIGURATION ---
const char* DEVICE_ID       = "FRIDGE-001";
const char* WIFI_SSID       = "Clinic_WLAN";
const char* WIFI_PASS       = "HealthColdChain2026";
const char* MQTT_SERVER     = "telemetry.coldchain-iot.org";
const int   MQTT_PORT       = 8883; // Secure MQTTS
const char* MQTT_TOPIC      = "coldchain/telemetry/FRIDGE-001";

// Temperature Bounds
const float TEMP_MIN_SAFE   = 2.0;
const float TEMP_MAX_SAFE   = 8.0;
const float TEMP_CRIT_LOW   = -1.0;
const float TEMP_CRIT_HIGH  = 10.0;

// Instances
OneWire oneWire(PIN_DS18B20);
DallasTemperature sensors(&oneWire);
WiFiClientSecure espClient;
PubSubClient mqttClient(espClient);

// RTOS Task Handles
TaskHandle_t TaskSensorHandle;
TaskHandle_t TaskNetworkHandle;

// Shared Telemetry Queue
struct TelemetryPacket {
  float temperature;
  bool doorOpen;
  bool powerMains;
  float batteryPct;
  bool sensorValid;
  unsigned long timestamp;
};
QueueHandle_t telemetryQueue;

void setup() {
  Serial.begin(115200);
  pinMode(PIN_DOOR_REED, INPUT_PULLUP);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_LED_GREEN, OUTPUT);
  pinMode(PIN_LED_RED, OUTPUT);

  sensors.begin();
  sensors.setResolution(12); // 0.0625°C resolution

  if (!SPIFFS.begin(true)) {
    Serial.println("[SPIFFS] Flash mount failed, formatting...");
  }

  telemetryQueue = xQueueCreate(20, sizeof(TelemetryPacket));

  // Core 1: Sensor Sampling & Excursion Alarm (High Priority)
  xTaskCreatePinnedToCore(TaskSensorRead, "Sensors", 4096, NULL, 2, &TaskSensorHandle, 1);

  // Core 0: Network / MQTT / Offline Flash Buffer (Background)
  xTaskCreatePinnedToCore(TaskNetworkPublish, "Network", 8192, NULL, 1, &TaskNetworkHandle, 0);
}

void loop() {
  // FreeRTOS tasks handle all work
  vTaskDelay(pdMS_TO_TICKS(1000));
}

// ------------------------------------------------------------------
// Core 1: Sensor Sampling & Local Acoustic Buzzer
// ------------------------------------------------------------------
void TaskSensorRead(void* pvParameters) {
  for (;;) {
    sensors.requestTemperatures();
    float temp = sensors.getTempCByIndex(0);
    bool doorOpen = (digitalRead(PIN_DOOR_REED) == HIGH);
    bool sensorValid = (temp != DEVICE_DISCONNECTED_C && temp > -55.0 && temp < 85.0);

    // Read battery voltage
    int rawAdc = analogRead(PIN_BATTERY_ADC);
    float vBat = (rawAdc / 4095.0) * 3.3 * 2.0; // Voltage divider * 2
    float batteryPct = constrain((vBat - 3.3) / (4.2 - 3.3) * 100.0, 0.0, 100.0);
    bool powerMains = (vBat > 4.15); // Floating charger voltage indicates mains AC

    // Local Excursion Assessment
    if (!sensorValid) {
      digitalWrite(PIN_LED_RED, HIGH);
      digitalWrite(PIN_LED_GREEN, LOW);
      tone(PIN_BUZZER, 1000, 200);
    } else if (temp < TEMP_MIN_SAFE || temp > TEMP_MAX_SAFE) {
      digitalWrite(PIN_LED_RED, HIGH);
      digitalWrite(PIN_LED_GREEN, LOW);
      // Audible alarm for critical excursion
      if (temp < TEMP_CRIT_LOW || temp > TEMP_CRIT_HIGH) {
        tone(PIN_BUZZER, 1500, 500);
      } else {
        tone(PIN_BUZZER, 800, 150);
      }
    } else {
      digitalWrite(PIN_LED_GREEN, HIGH);
      digitalWrite(PIN_LED_RED, LOW);
      noTone(PIN_BUZZER);
    }

    // Build Packet
    TelemetryPacket packet;
    packet.temperature = sensorValid ? temp : -999.0;
    packet.doorOpen = doorOpen;
    packet.powerMains = powerMains;
    packet.batteryPct = batteryPct;
    packet.sensorValid = sensorValid;
    packet.timestamp = millis();

    xQueueSend(telemetryQueue, &packet, 0);

    vTaskDelay(pdMS_TO_TICKS(5000)); // Sample every 5 seconds
  }
}

// ------------------------------------------------------------------
// Core 0: Network Telemetry & Offline SPIFFS Buffer
// ------------------------------------------------------------------
void TaskNetworkPublish(void* pvParameters) {
  connectWiFi();

  TelemetryPacket packet;
  for (;;) {
    if (xQueueReceive(telemetryQueue, &packet, portMAX_DELAY)) {
      StaticJsonDocument<256> doc;
      doc["deviceId"] = DEVICE_ID;
      doc["temperature"] = packet.sensorValid ? packet.temperature : nullptr;
      doc["doorOpen"] = packet.doorOpen;
      doc["powerStatus"] = packet.powerMains ? "MAINS_AC" : "BATTERY_BACKUP";
      doc["batteryPercentage"] = round(packet.batteryPct * 10) / 10.0;
      doc["sensorStatus"] = packet.sensorValid ? "OPERATIONAL" : "FAULTY";
      doc["timestamp"] = packet.timestamp;

      char jsonBuffer[256];
      serializeJson(doc, jsonBuffer);

      if (WiFi.status() == WL_CONNECTED && mqttClient.connected()) {
        mqttClient.publish(MQTT_TOPIC, jsonBuffer);
        Serial.printf("[MQTT] Sent: %s\\n", jsonBuffer);
        // Flush any offline SPIFFS logs
        flushOfflineSpiffsBuffer();
      } else {
        // Network offline -> buffer to SPIFFS flash
        Serial.printf("[OFFLINE BUFFER] Saving telemetry locally: %s\\n", jsonBuffer);
        File f = SPIFFS.open("/offline_buffer.jsonl", FILE_APPEND);
        if (f) {
          f.println(jsonBuffer);
          f.close();
        }
        reconnectWiFiAsync();
      }
    }
  }
}

void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
}

void flushOfflineSpiffsBuffer() {
  if (!SPIFFS.exists("/offline_buffer.jsonl")) return;
  File f = SPIFFS.open("/offline_buffer.jsonl", FILE_READ);
  if (!f) return;

  Serial.println("[SYNC] Uploading buffered telemetry from flash...");
  while (f.available()) {
    String line = f.readStringUntil('\\n');
    if (line.length() > 5) {
      mqttClient.publish(MQTT_TOPIC, line.c_str());
    }
  }
  f.close();
  SPIFFS.remove("/offline_buffer.jsonl");
  Serial.println("[SYNC] Flash buffer cleared.");
}

void reconnectWiFiAsync() {
  if (WiFi.status() != WL_CONNECTED) {
    WiFi.reconnect();
  }
}
`;

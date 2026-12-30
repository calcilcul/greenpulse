/**
 * Greenpulse v2 — Wokwi ESP32 Smart Watering Sensor Node
 *
 * Reads:
 *   - Soil Moisture (simulated via potentiometer on GPIO 34, mapped to 320..980 raw scale)
 *   - Temperature & Air Humidity (DHT22 on GPIO 15)
 *
 * Sends HTTP POST to:
 *   POST {API_BASE_URL}/api/v1/iot/ingest
 *   Header: X-Device-Key: {DEVICE_API_KEY}
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include "DHT.h"

// -------- Configuration --------
const char* WIFI_SSID = "Wokwi-GUEST";
const char* WIFI_PASSWORD = "";

// Replace with your deployed FastAPI URL (or ngrok HTTPS tunnel when testing localhost)
const char* INGEST_URL = "https://YOUR-GREENPULSE-API.onrender.com/api/v1/iot/ingest";

// Generate from Greenpulse Web UI (Pick Plant -> Device Key) or POST /api/v1/plants/{id}/device-key
const char* DEVICE_API_KEY = "gp_REPLACE_WITH_YOUR_PLANT_DEVICE_KEY";

const int SOIL_ADC_PIN = 34;
const int DHT_PIN = 15;
const int LED_HEALTHY_PIN = 2;
const int LED_WATER_PIN = 4;

const unsigned long SEND_INTERVAL_MS = 10000;

DHT dht(DHT_PIN, DHT22);
unsigned long lastSend = 0;

void setup() {
  Serial.begin(115200);
  pinMode(LED_HEALTHY_PIN, OUTPUT);
  pinMode(LED_WATER_PIN, OUTPUT);
  digitalWrite(LED_HEALTHY_PIN, LOW);
  digitalWrite(LED_WATER_PIN, LOW);

  dht.begin();

  Serial.print("Connecting to WiFi");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(400);
    Serial.print(".");
  }
  Serial.println("\nWiFi connected! IP: " + WiFi.localIP().toString());
}

void loop() {
  if (millis() - lastSend < SEND_INTERVAL_MS) {
    delay(200);
    return;
  }
  lastSend = millis();

  // Map ESP32 12-bit ADC (0..4095) into Greenpulse's Mendeley raw calibration scale (320..980)
  int adcValue = analogRead(SOIL_ADC_PIN);
  float soilMoistureRaw = 320.0 + (adcValue / 4095.0) * (980.0 - 320.0);

  float temperatureC = dht.readTemperature();
  float humidityPct = dht.readHumidity();

  if (isnan(temperatureC) || isnan(humidityPct)) {
    Serial.println("[WARN] Failed to read from DHT22 sensor, retrying next cycle.");
    return;
  }

  StaticJsonDocument<256> payloadDoc;
  payloadDoc["soil_moisture_raw"] = round(soilMoistureRaw * 10.0) / 10.0;
  payloadDoc["temperature_c"] = round(temperatureC * 10.0) / 10.0;
  payloadDoc["air_humidity_pct"] = round(humidityPct * 10.0) / 10.0;

  String body;
  serializeJson(payloadDoc, body);
  Serial.println("\n[TX] " + body);

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[ERR] WiFi disconnected.");
    return;
  }

  HTTPClient http;
  http.begin(INGEST_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", DEVICE_API_KEY);

  int statusCode = http.POST(body);
  String response = http.getString();
  http.end();

  Serial.printf("[RX] HTTP %d -> %s\n", statusCode, response.c_str());

  if (statusCode == 201) {
    StaticJsonDocument<1024> respDoc;
    DeserializationError err = deserializeJson(respDoc, response);
    if (!err) {
      bool needWater = respDoc["prediction"]["need_water"] | false;
      float prob = respDoc["prediction"]["ml_probability"] | 0.0;
      float vpd = respDoc["agronomic"]["vpd_kpa"] | 0.0;
      const char* source = respDoc["prediction"]["decision_source"] | "ml_model";

      digitalWrite(LED_WATER_PIN, needWater ? HIGH : LOW);
      digitalWrite(LED_HEALTHY_PIN, needWater ? LOW : HIGH);

      Serial.printf(
        "[AI] %s | prob=%.3f | source=%s | VPD=%.2f kPa\n",
        needWater ? "NEEDS WATERING" : "HEALTHY",
        prob,
        source,
        vpd
      );
    }
  }
}

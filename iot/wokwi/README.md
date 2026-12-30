# Greenpulse v2 — Wokwi ESP32 Simulation (`iot/wokwi/`)

Unlike the semester 3 Arduino Uno simulation (which could not communicate with the web app over HTTP), this **ESP32** simulation sends live telemetry directly to Greenpulse's authenticated cloud endpoint:

```text
ESP32 (DHT22 + Soil Potentiometer) -> POST /api/v1/iot/ingest (X-Device-Key) -> Hybrid ML + PostgreSQL -> Dashboard
```

## Components (`diagram.json`)
- **ESP32 DevKit C v4** (virtual WiFi: `Wokwi-GUEST`)
- **DHT22** (GPIO 15) — air temperature & humidity
- **Potentiometer** (GPIO 34) — simulated capacitive soil moisture sensor
- **Green LED** (GPIO 2) — `Healthy`
- **Blue LED** (GPIO 4) — `Needs Watering`

## How to Run on Wokwi.com
1. Create a free **ESP32** project at https://wokwi.com and copy `diagram.json` and `sketch.ino`.
2. Add the Arduino libraries in Wokwi Library Manager: **`DHT sensor library`** and **`ArduinoJson`**.
3. In Greenpulse (Pick Plant → **Device Key**, or `POST /api/v1/plants/{id}/device-key`), generate a per-plant `X-Device-Key` (`gp_...`).
4. Update `INGEST_URL` (your deployed API URL or an HTTPS tunnel like `ngrok http 8000`) and `DEVICE_API_KEY` inside `sketch.ino`.
5. Click **Start Simulation** and turn the soil potentiometer — watch LEDs switch and readings appear in Greenpulse **History** tagged `Wokwi IoT`.

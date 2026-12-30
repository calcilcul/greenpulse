import { Cpu, ShieldCheck, Sprout, Wind } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";

export function HelpPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111815] sm:text-[30px]">
          Help &amp; Wokwi ESP32 Guide
        </h1>
        <p className="mt-1 text-sm text-[#4A5852]">
          Learn how Greenpulse Hybrid AI evaluates watering needs and how to connect simulated
          ESP32 hardware.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card padding="lg" className="space-y-4">
          <h2 className="text-lg font-bold text-[#111815]">How Hybrid AI Works</h2>
          <div className="space-y-3 text-sm text-[#4A5852]">
            <div className="flex gap-3 rounded-2xl gp-tile-soft p-4">
              <Sprout className="mt-0.5 h-5 w-5 shrink-0 text-[#156239]" />
              <div>
                <p className="font-semibold text-[#111815]">1. Calibration Layer</p>
                <p className="mt-0.5 text-xs">
                  Maps user-friendly percentages (0–100%) to your capacitive sensor&apos;s raw scale
                  using Dry &amp; Wet anchors from <strong>Settings</strong>.
                </p>
              </div>
            </div>

            <div className="flex gap-3 rounded-2xl gp-tile-soft p-4">
              <Cpu className="mt-0.5 h-5 w-5 shrink-0 text-[#156239]" />
              <div>
                <p className="font-semibold text-[#111815]">2. Versioned ML Inference</p>
                <p className="mt-0.5 text-xs">
                  Runs the audited Logistic Regression pipeline with locked feature ordering and
                  compares probability against your <strong>Decision Sensitivity</strong> threshold.
                </p>
              </div>
            </div>

            <div className="flex gap-3 rounded-2xl gp-tile-soft p-4">
              <Wind className="mt-0.5 h-5 w-5 shrink-0 text-[#156239]" />
              <div>
                <p className="font-semibold text-[#111815]">3. Agronomic VPD Context</p>
                <p className="mt-0.5 text-xs">
                  Computes Vapor Pressure Deficit (kPa) from temperature &amp; humidity to explain
                  evaporative stress honestly.
                </p>
              </div>
            </div>

            <div className="flex gap-3 rounded-2xl gp-tile-soft p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#156239]" />
              <div>
                <p className="font-semibold text-[#111815]">4. Per-Plant Safety Guardrail</p>
                <p className="mt-0.5 text-xs">
                  If soil moisture drops below a plant&apos;s minimum floor, Greenpulse transparently
                  flags <strong>Emergency Guardrail</strong> instead of hiding the ML probability.
                </p>
              </div>
            </div>
          </div>

          <Link to="/control">
            <Button variant="outline">Try AI Simulation Mode →</Button>
          </Link>
        </Card>

        <Card padding="lg" className="space-y-4">
          <h2 className="text-lg font-bold text-[#111815]">Connect Wokwi ESP32 Simulation</h2>
          <ol className="list-decimal space-y-2.5 pl-5 text-sm text-[#4A5852]">
            <li>
              Open <strong>Settings → IoT Device Keys</strong> (or <strong>Pick Plant</strong>) and
              generate a per-plant <code className="font-mono text-xs">X-Device-Key</code>.
            </li>
            <li>
              Load <code className="font-mono text-xs">iot/wokwi/diagram.json</code> and{" "}
              <code className="font-mono text-xs">sketch.ino</code> into Wokwi.com (ESP32 DevKit
              project with DHT22 &amp; ArduinoJson libraries).
            </li>
            <li>
              Set <code className="font-mono text-xs">INGEST_URL</code> to your deployed API (or an
              HTTPS tunnel like ngrok) and paste your key into{" "}
              <code className="font-mono text-xs">DEVICE_API_KEY</code>.
            </li>
            <li>
              Start simulation — readings automatically appear in <strong>History</strong> tagged{" "}
              <strong>Wokwi IoT</strong>!
            </li>
          </ol>

          <pre className="overflow-x-auto rounded-2xl bg-[#071B11] p-4 font-mono text-xs leading-relaxed text-[#B7F0CF]">
{`POST /api/v1/iot/ingest
Header: X-Device-Key: gp_your_plant_key
Content-Type: application/json

{
  "soil_moisture_raw": 450,
  "temperature_c": 28.5,
  "air_humidity_pct": 58.0
}`}
          </pre>

          <Link to="/settings">
            <Button>Manage Device Keys →</Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}

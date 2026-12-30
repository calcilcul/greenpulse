import { Droplets, Wind } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

interface MoistureDonutGaugeProps {
  moisturePct: number | null;
  humidityPct: number | null;
  minGuardrail: number;
  needsWater: boolean;
}

export function MoistureDonutGauge({
  moisturePct,
  humidityPct,
  minGuardrail,
  needsWater,
}: MoistureDonutGaugeProps) {
  const value = moisturePct === null ? 0 : Math.max(0, Math.min(100, moisturePct));
  const data = [
    { name: "Moisture", value },
    { name: "Remaining", value: Math.max(0, 100 - value) },
  ];

  const primaryFill = needsWater ? "url(#gpGaugeAmber)" : "url(#gpGaugeEmerald)";

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-[220px] w-full max-w-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <defs>
              <linearGradient id="gpGaugeEmerald" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0C3B22" />
                <stop offset="55%" stopColor="#156239" />
                <stop offset="100%" stopColor="#289E5D" />
              </linearGradient>
              <linearGradient id="gpGaugeAmber" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#B45309" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              startAngle={220}
              endAngle={-40}
              innerRadius={70}
              outerRadius={96}
              paddingAngle={moisturePct !== null && value > 0 && value < 100 ? 3 : 0}
              cornerRadius={12}
              dataKey="value"
              stroke="none"
            >
              <Cell fill={moisturePct === null ? "#DCE5DF" : primaryFill} />
              <Cell fill="#E6ECE9" />
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-2">
          <span className="text-4xl font-bold tracking-tight tabular-nums text-[#111815]">
            {moisturePct === null ? "—" : `${value.toFixed(0)}%`}
          </span>
          <span className="mt-1 text-xs font-medium text-[#64746D]">
            Min guardrail {minGuardrail}%
          </span>
        </div>
      </div>

      <div className="mt-2 flex w-full max-w-sm items-center justify-around gap-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full gp-gradient-emerald text-white shadow-[0_8px_16px_-6px_rgba(12,59,34,0.45)]">
            <Droplets className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] text-[#64746D]">Soil moisture</p>
            <p className="text-sm font-bold tabular-nums text-[#111815]">
              {moisturePct === null ? "—" : `${moisturePct.toFixed(1)}%`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full gp-gradient-emerald text-white shadow-[0_8px_16px_-6px_rgba(12,59,34,0.45)]">
            <Wind className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] text-[#64746D]">Air humidity</p>
            <p className="text-sm font-bold tabular-nums text-[#111815]">
              {humidityPct === null ? "—" : `${humidityPct.toFixed(1)}%`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

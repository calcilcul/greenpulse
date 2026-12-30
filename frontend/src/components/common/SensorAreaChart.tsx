import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface ChartPoint {
  label: string;
  value: number;
  fullTime?: string;
  source?: string;
}

interface SensorAreaChartProps {
  data: ChartPoint[];
  unit: string;
  height?: number;
  color?: string;
  referenceValue?: number | null;
  referenceLabel?: string;
  domain?: [number | "auto", number | "auto"];
}

export function SensorAreaChart({
  data,
  unit,
  height = 280,
  color = "#156239",
  referenceValue = null,
  referenceLabel,
  domain = ["auto", "auto"],
}: SensorAreaChartProps) {
  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-2xl gp-tile-soft text-sm text-[#64746D]"
        style={{ height }}
      >
        Not enough readings yet to plot a trend chart.
      </div>
    );
  }

  const gradientId = `gpArea_${unit.replace(/[^a-zA-Z0-9]/g, "")}_${color.replace("#", "")}`;

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 14, right: 16, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.42} />
              <stop offset="95%" stopColor={color} stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 4" stroke="#DCE5DF" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#64746D" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={domain}
            tick={{ fontSize: 11, fill: "#64746D" }}
            axisLine={false}
            tickLine={false}
            width={44}
            tickFormatter={(v) => `${v}${unit === "kPa" ? "" : unit}`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "none",
              borderRadius: "16px",
              boxShadow: "0 16px 34px -10px rgba(12, 59, 34, 0.22)",
              fontSize: "12px",
              color: "#111815",
            }}
            formatter={(val: number) => [`${val.toFixed(unit === "kPa" ? 2 : 1)}${unit === "kPa" ? " kPa" : unit}`, "Value"]}
            labelFormatter={(_, payload) => {
              const item = payload?.[0]?.payload as ChartPoint | undefined;
              return item?.fullTime || item?.label || "";
            }}
          />
          {referenceValue !== null && referenceValue !== undefined && (
            <ReferenceLine
              y={referenceValue}
              stroke="#B02A37"
              strokeDasharray="6 4"
              strokeWidth={1.5}
              label={
                referenceLabel
                  ? {
                      value: referenceLabel,
                      position: "insideTopRight",
                      fill: "#842029",
                      fontSize: 11,
                      fontWeight: 600,
                    }
                  : undefined
              }
            />
          )}
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2.5}
            fill={`url(#${gradientId})`}
            dot={{ r: 3.5, fill: "#FFFFFF", stroke: color, strokeWidth: 2 }}
            activeDot={{ r: 5.5, fill: color, stroke: "#FFFFFF", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

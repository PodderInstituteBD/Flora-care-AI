import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { format, formatDistanceToNow } from "date-fns";
import {
  Cpu, Droplets, Power, Wifi, WifiOff, Copy, Check, Sparkles,
  Zap, Clock, RefreshCw, History, ChevronRight, Radio, FlaskConical,
  Thermometer, Wind
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis,
  Tooltip as RTooltip, ReferenceLine
} from "recharts";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface DeviceStatus {
  id: number;
  deviceKey: string;
  deviceName: string | null;
  lastMoisture: number | null;
  lastTemperature: string | null;
  lastHumidity: string | null;
  lastPumpStatus: string | null;
  lastSeen: string | null;
  pendingCommand: string | null;
  autoWaterThreshold: number | null;
  connected: boolean;
  mode: "real" | "demo";
}

interface Reading {
  id: number;
  moistureValue: number;
  pumpStatus: string;
  triggerSource: string | null;
  timestamp: string;
}

const TRIGGER_LABEL: Record<string, { label: string; cls: string }> = {
  sensor:      { label: "SENSOR",  cls: "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400" },
  command:     { label: "MANUAL",  cls: "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400" },
  demo:        { label: "DEMO",    cls: "bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-400" },
  demo_auto:   { label: "AUTO 💧", cls: "bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-400" },
  demo_manual: { label: "MANUAL 💧", cls: "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400" },
};

export function IotRealDevice() {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [pumpAnimating, setPumpAnimating] = useState(false);

  const { data: status, isLoading } = useQuery<DeviceStatus>({
    queryKey: ["/api/iot-device/status"],
    refetchInterval: 3000,
  });

  const { data: history } = useQuery<Reading[]>({
    queryKey: ["/api/iot-device/history"],
    refetchInterval: 5000,
  });

  const isDemo = status?.mode === "demo";

  const waterMutation = useMutation({
    mutationFn: async (): Promise<{ command: string; mode: "real" | "demo"; moisture?: number; from?: number }> => {
      const r = await apiRequest("POST", "/api/water-now");
      return r.json();
    },
    onSuccess: (data) => {
      if (data.mode === "demo") {
        setPumpAnimating(true);
        setTimeout(() => setPumpAnimating(false), 5000);
        toast({
          title: "💧 Demo Pump Activated",
          description: `Simulated watering: ${data.from}% → ${data.moisture}% (pump runs 5s)`,
        });
      } else {
        setPumpAnimating(true);
        setTimeout(() => setPumpAnimating(false), 5000);
        toast({
          title: "💧 Watering Command Sent",
          description: "Your NodeMCU will activate the pump on its next poll (within 5s).",
        });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/iot-device/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/iot-device/history"] });
    },
    onError: () =>
      toast({ title: "Failed to send command", variant: "destructive" }),
  });

  // Force "disconnected" recompute every 5s even between polls
  const [, force] = useState(0);
  useEffect(() => {
    const t = setInterval(() => force((x) => x + 1), 5000);
    return () => clearInterval(t);
  }, []);

  if (isLoading || !status) {
    return <Skeleton className="h-64 rounded-3xl" />;
  }

  const moisture = status.lastMoisture ?? 0;
  const moistureColor =
    moisture < 30 ? "from-rose-500 to-orange-500"
    : moisture > 70 ? "from-blue-500 to-cyan-500"
    : "from-emerald-500 to-teal-500";
  const moistureLabel =
    moisture < 30 ? "Dry — needs water"
    : moisture > 70 ? "Saturated"
    : "Healthy";

  const lastSeenText = status.lastSeen
    ? formatDistanceToNow(new Date(status.lastSeen), { addSuffix: true })
    : "Never";

  const copyKey = async () => {
    await navigator.clipboard.writeText(status.deviceKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // Build chart data — newest readings first from API; reverse for chronological X axis
  const chartData = (history ?? [])
    .slice(0, 30)
    .map((r) => ({
      time: format(new Date(r.timestamp), "HH:mm:ss"),
      moisture: r.moistureValue,
      pump: r.pumpStatus === "ON" ? 1 : 0,
    }))
    .reverse();

  // Hero gradient adapts to mode
  const heroGradient = isDemo
    ? "from-orange-900 via-amber-900 to-orange-800"
    : "from-slate-900 via-slate-800 to-emerald-900";

  return (
    <div className="space-y-4" data-testid="iot-real-device">
      {/* HERO LIVE CARD */}
      <Card className={`rounded-3xl border-none overflow-hidden bg-gradient-to-br ${heroGradient} text-white shadow-xl transition-all duration-500`}>
        <div className="p-6 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="bg-white/10 p-2.5 rounded-xl backdrop-blur-sm">
                {isDemo ? <FlaskConical className="h-5 w-5" /> : <Cpu className="h-5 w-5" />}
              </div>
              <div>
                <h2 className="font-display font-bold text-lg flex items-center gap-2 flex-wrap">
                  {status.deviceName ?? "NodeMCU ESP8266"}
                  {isDemo ? (
                    <Badge className="bg-orange-400 text-orange-950 border-none text-[10px] px-1.5 py-0 font-bold animate-pulse">
                      DEMO MODE
                    </Badge>
                  ) : (
                    <Badge className="bg-amber-400 text-amber-950 border-none text-[10px] px-1.5 py-0 font-bold">
                      REAL SENSOR
                    </Badge>
                  )}
                </h2>
                <p className="text-xs text-white/60">
                  {isDemo ? "Simulated data — connect hardware to go live" : "Hardware-connected device"}
                </p>
              </div>
            </div>
            {isDemo
              ? <DemoPill />
              : <ConnectionPill connected={status.connected} />}
          </div>

          {/* Live Moisture Gauge */}
          <div className="bg-white/5 rounded-2xl p-5 backdrop-blur-sm border border-white/10">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-white/80 text-sm">
                <Droplets className="h-4 w-4" />
                <span>{isDemo ? "Simulated Soil Moisture" : "Live Soil Moisture"}</span>
              </div>
              <Badge className="bg-white/10 text-white/90 border-white/20 text-[10px]" data-testid="badge-moisture-status">
                {moistureLabel}
              </Badge>
            </div>
            <div className="flex items-baseline gap-1 mb-3">
              <span className="text-5xl font-display font-bold tabular-nums" data-testid="text-live-moisture">
                {moisture}
              </span>
              <span className="text-xl text-white/60">%</span>
              <span className={`ml-3 inline-flex items-center gap-1 text-xs ${isDemo ? "text-orange-300" : "text-emerald-300"}`}>
                <Radio className="h-3 w-3 animate-pulse" /> {isDemo ? "simulating" : "live"}
              </span>
            </div>
            <div className="h-3 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full bg-gradient-to-r ${moistureColor} transition-all duration-1000`}
                style={{ width: `${Math.max(2, moisture)}%` }}
              />
            </div>
            <p className="text-[11px] text-white/50 mt-2">
              {isDemo ? "Demo simulator " : "Auto-water "}
              triggers below {status.autoWaterThreshold ?? 40}%
            </p>
          </div>

          {/* Animated chart */}
          {chartData.length > 1 && (
            <div className="bg-white/5 rounded-2xl p-4 backdrop-blur-sm border border-white/10">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-white/70 font-medium">Moisture trend (last {chartData.length})</p>
                <span className="text-[10px] text-white/40">updates every 5s</span>
              </div>
              <div className="h-32 -mx-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
                    <defs>
                      <linearGradient id="moistureFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"   stopColor={isDemo ? "#fb923c" : "#10b981"} stopOpacity={0.7} />
                        <stop offset="100%" stopColor={isDemo ? "#fb923c" : "#10b981"} stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="time" tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 9 }} interval="preserveStartEnd" />
                    <YAxis domain={[0, 100]} tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 9 }} ticks={[0, 50, 100]} />
                    <RTooltip
                      contentStyle={{ background: "rgba(0,0,0,0.85)", border: "none", borderRadius: 8, fontSize: 11 }}
                      labelStyle={{ color: "rgba(255,255,255,0.6)" }}
                      itemStyle={{ color: "#fff" }}
                      formatter={(v: number) => [`${v}%`, "moisture"]}
                    />
                    <ReferenceLine
                      y={status.autoWaterThreshold ?? 40}
                      stroke="rgba(251, 146, 60, 0.6)"
                      strokeDasharray="3 3"
                      label={{ value: "threshold", fill: "rgba(255,255,255,0.5)", fontSize: 9, position: "left" }}
                    />
                    <Area
                      type="monotone"
                      dataKey="moisture"
                      stroke={isDemo ? "#fb923c" : "#10b981"}
                      strokeWidth={2}
                      fill="url(#moistureFill)"
                      isAnimationActive
                      animationDuration={800}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Status grid */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <StatTile
              icon={Power}
              label="Pump"
              value={pumpAnimating ? "ON" : (status.lastPumpStatus ?? "OFF")}
              accent={(pumpAnimating || status.lastPumpStatus === "ON") ? "text-emerald-300" : "text-white/70"}
              testid="text-pump-status"
              sub={pumpAnimating ? "running 5s" : undefined}
            />
            <StatTile
              icon={Thermometer}
              label="Temperature"
              value={status.lastTemperature === null ? "—" : `${Number(status.lastTemperature).toFixed(1)}°C`}
              testid="text-device-temperature"
            />
            <StatTile
              icon={Wind}
              label="Humidity"
              value={status.lastHumidity === null ? "—" : `${Number(status.lastHumidity).toFixed(1)}%`}
              testid="text-device-humidity"
            />
            <StatTile
              icon={Clock}
              label="Last Update"
              value={status.lastSeen ? format(new Date(status.lastSeen), "HH:mm:ss") : "—"}
              testid="text-last-seen"
              sub={lastSeenText}
            />
            <StatTile
              icon={isDemo ? Sparkles : Zap}
              label="Mode"
              value={isDemo ? "DEMO" : "REAL"}
              accent={isDemo ? "text-orange-300" : "text-amber-300"}
              sub={isDemo ? "simulated" : "hardware"}
              testid="text-mode"
            />
          </div>

          {/* Action */}
          <Button
            size="lg"
            onClick={() => waterMutation.mutate()}
            disabled={waterMutation.isPending || pumpAnimating}
            className={`w-full h-12 rounded-xl font-bold text-base shadow-lg transition-all ${
              isDemo
                ? "bg-orange-500 hover:bg-orange-400 text-white shadow-orange-500/30"
                : "bg-emerald-500 hover:bg-emerald-400 text-white shadow-emerald-500/30"
            } disabled:opacity-60`}
            data-testid="button-water-now"
          >
            {waterMutation.isPending ? (
              <><RefreshCw className="h-5 w-5 mr-2 animate-spin" /> Sending command…</>
            ) : pumpAnimating ? (
              <><Droplets className="h-5 w-5 mr-2 animate-bounce" /> Pump running… (5s)</>
            ) : (
              <><Droplets className="h-5 w-5 mr-2" /> WATER NOW {isDemo && "(SIMULATED)"}</>
            )}
          </Button>
          {isDemo && (
            <p className="text-[11px] text-orange-200/80 text-center -mt-2 flex items-center justify-center gap-1">
              <FlaskConical className="h-3 w-3" />
              No hardware detected — running on simulated data. Plug in a NodeMCU to switch to real mode automatically.
            </p>
          )}
        </div>
      </Card>

      {/* SETUP / DEVICE KEY */}
      <Card className="p-4 rounded-2xl border-border/50">
        <button
          className="w-full flex items-center justify-between text-left"
          onClick={() => setShowSetup((s) => !s)}
          data-testid="button-toggle-setup"
        >
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-primary" />
            <span className="font-semibold text-sm">Hardware Setup — Device Key</span>
          </div>
          <ChevronRight className={`h-4 w-4 text-muted-foreground transition-transform ${showSetup ? "rotate-90" : ""}`} />
        </button>

        {showSetup && (
          <div className="mt-4 space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="bg-muted/50 rounded-xl p-3 flex items-center gap-2 font-mono text-xs">
              <code className="flex-1 truncate text-foreground" data-testid="text-device-key">{status.deviceKey}</code>
              <Button size="sm" variant="ghost" onClick={copyKey} className="h-7 rounded-lg" data-testid="button-copy-key">
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
            </div>
            <div className="text-[11px] text-muted-foreground space-y-2">
              <p>Flash this key onto your NodeMCU sketch. Send sensor readings to:</p>
              <pre className="bg-muted/40 rounded-lg p-2 overflow-x-auto whitespace-pre">
{`POST /api/iot-data
Content-Type: application/json
{
  "deviceKey": "${status.deviceKey}",
  "soilMoisture": 35,
  "temperature": 24.5,
  "humidity": 62
}`}
              </pre>
              <p>And poll for commands every 5s:</p>
              <pre className="bg-muted/40 rounded-lg p-2 overflow-x-auto whitespace-pre">
{`GET /api/water-now/${status.deviceKey}
→ { "command": "WATER_PLANT" | "NONE" }`}
              </pre>
            </div>
          </div>
        )}
      </Card>

      {/* WATERING HISTORY */}
      <Card className="p-5 rounded-2xl border-border/50">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            Recent Activity
          </h3>
          <span className="text-xs text-muted-foreground">{history?.length ?? 0} events</span>
        </div>
        {!history || history.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            No readings yet. Demo simulator will start within 10 seconds.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-72 overflow-y-auto">
            {history.slice(0, 20).map((r) => {
              const tag = TRIGGER_LABEL[r.triggerSource ?? "sensor"] ?? TRIGGER_LABEL.sensor;
              return (
                <div
                  key={r.id}
                  className="flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-muted/50 transition-colors"
                  data-testid={`history-row-${r.id}`}
                >
                  <div className={`h-2 w-2 rounded-full shrink-0 ${
                    r.pumpStatus === "ON" ? "bg-emerald-500 animate-pulse" :
                    r.moistureValue < 30 ? "bg-rose-500" :
                    r.moistureValue > 70 ? "bg-blue-500" : "bg-emerald-400"
                  }`} />
                  <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap text-sm">
                    <span className="font-semibold text-foreground tabular-nums">{r.moistureValue}%</span>
                    <span className="text-muted-foreground -ml-1">moisture</span>
                    {r.pumpStatus === "ON" && (
                      <Badge className="bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 border-none text-[9px] py-0 px-1.5">
                        PUMP ON
                      </Badge>
                    )}
                    <Badge className={`border-none text-[9px] py-0 px-1.5 ${tag.cls}`}>
                      {tag.label}
                    </Badge>
                  </div>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {format(new Date(r.timestamp), "HH:mm:ss")}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

function ConnectionPill({ connected }: { connected: boolean }) {
  return connected ? (
    <div className="flex items-center gap-1.5 bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-1 rounded-full" data-testid="pill-connected">
      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shadow-lg shadow-emerald-400/50" />
      <span className="text-[11px] font-semibold text-emerald-200">IoT Device Connected</span>
      <Wifi className="h-3 w-3 text-emerald-300" />
    </div>
  ) : (
    <div className="flex items-center gap-1.5 bg-rose-500/20 border border-rose-400/30 px-2.5 py-1 rounded-full" data-testid="pill-disconnected">
      <span className="h-2 w-2 rounded-full bg-rose-400" />
      <span className="text-[11px] font-semibold text-rose-200">Disconnected</span>
      <WifiOff className="h-3 w-3 text-rose-300" />
    </div>
  );
}

function DemoPill() {
  return (
    <div className="flex items-center gap-1.5 bg-orange-500/25 border border-orange-400/40 px-2.5 py-1 rounded-full" data-testid="pill-demo">
      <span className="h-2 w-2 rounded-full bg-orange-400 animate-pulse shadow-lg shadow-orange-400/50" />
      <span className="text-[11px] font-semibold text-orange-100">Demo Mode – Simulated Data</span>
      <FlaskConical className="h-3 w-3 text-orange-200" />
    </div>
  );
}

function StatTile({
  icon: Icon, label, value, accent = "text-white", sub, testid,
}: { icon: any; label: string; value: string; accent?: string; sub?: string; testid?: string }) {
  return (
    <div className="bg-white/5 rounded-xl p-3 border border-white/10">
      <div className="flex items-center gap-1.5 text-[10px] text-white/60 mb-1 uppercase tracking-wide">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p className={`font-display font-bold text-lg ${accent}`} data-testid={testid}>{value}</p>
      {sub && <p className="text-[10px] text-white/40 mt-0.5 truncate">{sub}</p>}
    </div>
  );
}

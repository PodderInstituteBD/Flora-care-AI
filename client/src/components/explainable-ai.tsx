import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Brain, TrendingUp, TrendingDown, Minus, Lightbulb, Clock } from "lucide-react";

interface ExplainedReason {
  factor: string;
  value: string;
  impact: "positive" | "negative" | "neutral";
  explanation: string;
}

interface ExplainedRecommendation {
  action: string;
  confidence: number;
  reasons: ExplainedReason[];
  summary: string;
  nextCheckIn: string;
}

export function ExplainableAI({
  plantId,
  lat,
  lon,
}: { plantId: number; lat?: number; lon?: number }) {
  const params = new URLSearchParams();
  if (lat !== undefined) params.set("lat", String(lat));
  if (lon !== undefined) params.set("lon", String(lon));
  const qs = params.toString() ? `?${params.toString()}` : "";

  const { data, isLoading } = useQuery<ExplainedRecommendation>({
    queryKey: ["/api/plants", plantId, "explain", lat, lon],
    queryFn: async () => {
      const res = await fetch(`/api/plants/${plantId}/explain${qs}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load explanation");
      return res.json();
    },
    staleTime: 60_000,
  });

  if (isLoading || !data) {
    return (
      <Card className="p-4 rounded-xl border-border/50">
        <Skeleton className="h-5 w-32 mb-2" />
        <Skeleton className="h-16 w-full" />
      </Card>
    );
  }

  return (
    <Card className="p-4 rounded-xl border-border/50 bg-gradient-to-br from-indigo-50/50 to-transparent dark:from-indigo-950/20" data-testid={`explain-${plantId}`}>
      <div className="flex items-center gap-2 mb-3">
        <div className="bg-indigo-100 dark:bg-indigo-900/30 p-1.5 rounded-lg">
          <Brain className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
        </div>
        <h4 className="font-semibold text-sm text-foreground">AI Reasoning</h4>
        <Badge variant="outline" className="ml-auto text-[10px] border-indigo-300 text-indigo-700 dark:text-indigo-300">
          {data.confidence}% confident
        </Badge>
      </div>

      <div className="bg-indigo-50/60 dark:bg-indigo-950/30 rounded-lg p-3 mb-3">
        <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200 uppercase tracking-wide mb-1">
          Recommended Action
        </p>
        <p className="text-sm font-medium text-foreground" data-testid={`action-${plantId}`}>{data.action}</p>
        <p className="text-xs text-muted-foreground mt-1">{data.summary}</p>
      </div>

      <div className="space-y-1.5">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
          <Lightbulb className="h-3 w-3" /> Why this recommendation
        </p>
        {data.reasons.map((r, i) => {
          const Icon = r.impact === "positive" ? TrendingUp : r.impact === "negative" ? TrendingDown : Minus;
          const iconColor = r.impact === "positive" ? "text-emerald-500" : r.impact === "negative" ? "text-rose-500" : "text-muted-foreground";
          return (
            <div key={i} className="flex items-start gap-2 text-xs py-1.5 px-2 rounded-lg bg-muted/30">
              <Icon className={`h-3.5 w-3.5 mt-0.5 shrink-0 ${iconColor}`} />
              <div className="flex-1 min-w-0">
                <p className="text-foreground">
                  <span className="font-semibold">{r.factor}:</span>{" "}
                  <span className="text-muted-foreground">{r.value}</span>
                </p>
                <p className="text-[11px] text-muted-foreground leading-snug">{r.explanation}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 pt-2 border-t border-border/40 flex items-center gap-1.5 text-[10px] text-muted-foreground">
        <Clock className="h-3 w-3" /> Re-check {data.nextCheckIn}
      </div>
    </Card>
  );
}

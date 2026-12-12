import { useAutomationStatus } from "@/hooks/use-automation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Bot, Zap, Database, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const JOB_LABELS: Record<string, { label: string; icon: any; color: string }> = {
  "hourly-weather-refresh": { label: "Weather Refresh",         icon: Zap,      color: "text-amber-600 bg-amber-100 dark:bg-amber-900/30" },
  "watering-suggestions":   { label: "Watering Suggestions",    icon: Bot,      color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30" },
  "health-score-update":    { label: "Health Score Update",     icon: CheckCircle2, color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30" },
};

export function AutomationPanel() {
  const { data, isLoading } = useAutomationStatus();

  if (isLoading || !data) {
    return (
      <Card className="p-5 rounded-2xl border-border/50">
        <Skeleton className="h-6 w-48 mb-4" />
        <Skeleton className="h-32 w-full" />
      </Card>
    );
  }

  return (
    <Card className="p-5 rounded-2xl border-border/50" data-testid="card-automation">
      <div className="flex items-center gap-2 mb-4">
        <div className="bg-violet-100 dark:bg-violet-900/30 p-2 rounded-xl">
          <Bot className="h-4 w-4 text-violet-600 dark:text-violet-400" />
        </div>
        <h3 className="font-display font-semibold text-foreground">Automation Engine</h3>
        <Badge className="ml-auto bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border-none">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse" />
          Live
        </Badge>
      </div>

      <p className="text-xs text-muted-foreground mb-4">
        Background jobs auto-update weather, watering plans, and plant health every hour.
      </p>

      <div className="space-y-2.5">
        {data.jobs.map((job) => {
          const meta = JOB_LABELS[job.name] ?? { label: job.name, icon: Clock, color: "text-muted-foreground bg-muted" };
          const Icon = meta.icon;
          return (
            <div
              key={job.name}
              className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors"
              data-testid={`automation-job-${job.name}`}
            >
              <div className={`p-2 rounded-lg ${meta.color}`}>
                <Icon className="h-3.5 w-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{meta.label}</p>
                <p className="text-[10px] text-muted-foreground">
                  {job.lastRun
                    ? `Ran ${formatDistanceToNow(new Date(job.lastRun), { addSuffix: true })}`
                    : "Pending first run"}
                  {" · "}
                  {job.runs} run{job.runs !== 1 ? "s" : ""}
                </p>
              </div>
              {job.lastStatus === "ok" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              ) : job.lastStatus === "error" ? (
                <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />
              ) : (
                <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 pt-3 border-t border-border/40 flex items-center gap-2 text-xs text-muted-foreground">
        <Database className="h-3.5 w-3.5" />
        Weather cache: <strong className="text-foreground">{data.cache.size}</strong> location{data.cache.size !== 1 ? "s" : ""}
        <span className="ml-auto text-[10px]">↻ updates every 30s</span>
      </div>
    </Card>
  );
}

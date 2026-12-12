import { useBehaviorSummary } from "@/hooks/use-behavior";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles, Flame, Droplets, Sun, Moon, Sunrise, Heart } from "lucide-react";

export function PersonalizationCard() {
  const { data, isLoading } = useBehaviorSummary();

  if (isLoading || !data) {
    return (
      <Card className="p-5 rounded-2xl border-border/50">
        <Skeleton className="h-6 w-48 mb-3" />
        <Skeleton className="h-20 w-full mb-3" />
        <Skeleton className="h-16 w-full" />
      </Card>
    );
  }

  const { summary, personalisedTip } = data;
  const TimeIcon = summary.preferredCareTime === "morning" ? Sunrise
                 : summary.preferredCareTime === "evening" ? Moon
                 : Sun;

  const stats = [
    {
      icon: Droplets,
      label: "Total Waterings",
      value: summary.totalWaterings,
      tone: "text-blue-600 bg-blue-100 dark:bg-blue-900/30",
    },
    {
      icon: Flame,
      label: "Care Streak",
      value: `${summary.careStreak} day${summary.careStreak !== 1 ? "s" : ""}`,
      tone: summary.careStreak >= 3
        ? "text-orange-600 bg-orange-100 dark:bg-orange-900/30"
        : "text-muted-foreground bg-muted",
    },
    {
      icon: TimeIcon,
      label: "Preferred Time",
      value: summary.preferredCareTime,
      tone: "text-amber-600 bg-amber-100 dark:bg-amber-900/30",
    },
    {
      icon: Heart,
      label: "Avg Gap",
      value: `${summary.avgDaysBetweenWaterings}d`,
      tone: "text-rose-600 bg-rose-100 dark:bg-rose-900/30",
    },
  ];

  return (
    <Card className="p-5 rounded-2xl border-border/50 overflow-hidden relative" data-testid="card-personalization">
      <div className="flex items-center gap-2 mb-4">
        <div className="bg-fuchsia-100 dark:bg-fuchsia-900/30 p-2 rounded-xl">
          <Sparkles className="h-4 w-4 text-fuchsia-600 dark:text-fuchsia-400" />
        </div>
        <h3 className="font-display font-semibold text-foreground">Your Plant Personality</h3>
        <Badge className="ml-auto bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-900/30 dark:text-fuchsia-300 border-none">
          AI
        </Badge>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mb-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-muted/30 rounded-xl p-3" data-testid={`stat-${s.label.replace(/\s/g, "-").toLowerCase()}`}>
            <div className={`inline-flex p-1.5 rounded-lg mb-2 ${s.tone}`}>
              <s.icon className="h-3.5 w-3.5" />
            </div>
            <p className="text-lg font-display font-bold text-foreground capitalize">{s.value}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-gradient-to-r from-fuchsia-50 to-violet-50 dark:from-fuchsia-950/30 dark:to-violet-950/30 rounded-xl p-3 border border-fuchsia-200/40 dark:border-fuchsia-800/30">
        <p className="text-xs font-medium text-fuchsia-700 dark:text-fuchsia-300 mb-1 flex items-center gap-1.5">
          <Sparkles className="h-3 w-3" /> Personalised Tip
        </p>
        <p className="text-sm text-foreground leading-snug" data-testid="text-personalised-tip">
          {personalisedTip}
        </p>
      </div>
    </Card>
  );
}

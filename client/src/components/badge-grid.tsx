import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Award, Lock } from "lucide-react";
import { format } from "date-fns";

interface Badge {
  id: number;
  code: string;
  name: string;
  description: string;
  icon: string;
  tier: string;
  requirementType: string;
  requirementValue: number;
}

interface UserBadge {
  id: number;
  badgeId: number;
  earnedAt: string;
  badge: Badge;
}

interface BadgesResponse {
  earned: UserBadge[];
  all: Badge[];
}

const TIER_STYLE: Record<string, string> = {
  bronze:   "from-orange-400 to-orange-600 shadow-orange-500/30",
  silver:   "from-slate-300 to-slate-500 shadow-slate-400/30",
  gold:     "from-amber-300 to-yellow-500 shadow-amber-500/30",
  platinum: "from-cyan-300 via-violet-400 to-fuchsia-500 shadow-fuchsia-500/30",
};

export function BadgeGrid({ username }: { username: string }) {
  const { data, isLoading } = useQuery<BadgesResponse>({
    queryKey: ["/api/users", username, "badges"],
    queryFn: async () => {
      const res = await fetch(`/api/users/${username}/badges`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load badges");
      return res.json();
    },
    enabled: !!username,
  });

  if (isLoading || !data) {
    return <Skeleton className="h-32 rounded-2xl" />;
  }

  const earnedIds = new Set(data.earned.map((e) => e.badge.id));
  const earnedMap = new Map(data.earned.map((e) => [e.badge.id, e]));

  return (
    <Card className="p-5 rounded-2xl border-border/50" data-testid="card-badges">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-semibold text-foreground flex items-center gap-2">
          <Award className="h-4 w-4 text-amber-500" />
          Achievements
        </h3>
        <span className="text-xs text-muted-foreground">
          <strong className="text-foreground">{data.earned.length}</strong> / {data.all.length} unlocked
        </span>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-3">
        {data.all.map((badge) => {
          const isEarned = earnedIds.has(badge.id);
          const earned = earnedMap.get(badge.id);
          const tierStyle = TIER_STYLE[badge.tier] ?? TIER_STYLE.bronze;
          return (
            <div
              key={badge.id}
              className="group relative flex flex-col items-center text-center"
              data-testid={`badge-${badge.code}`}
              title={isEarned
                ? `${badge.name} — ${badge.description}\nEarned ${format(new Date(earned!.earnedAt), "MMM d, yyyy")}`
                : `🔒 ${badge.name} — ${badge.description}`}
            >
              <div
                className={`relative h-16 w-16 rounded-2xl flex items-center justify-center text-2xl shadow-lg transition-transform group-hover:scale-110 ${
                  isEarned
                    ? `bg-gradient-to-br ${tierStyle}`
                    : "bg-muted grayscale opacity-40"
                }`}
              >
                <span className={isEarned ? "drop-shadow-md" : ""}>{badge.icon}</span>
                {!isEarned && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-2xl">
                    <Lock className="h-4 w-4 text-white/80" />
                  </div>
                )}
              </div>
              <p className={`text-[10px] mt-2 font-semibold leading-tight ${isEarned ? "text-foreground" : "text-muted-foreground"}`}>
                {badge.name}
              </p>
              {!isEarned && (
                <p className="text-[9px] text-muted-foreground/60 mt-0.5">
                  {badge.requirementValue}+ {badge.requirementType.replace("_", " ")}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

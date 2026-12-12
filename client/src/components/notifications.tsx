import { useState, useEffect, useRef } from "react";
import { Bell, X, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNotifications, type NotifLevel } from "@/hooks/use-notifications";

const levelStyles: Record<NotifLevel, string> = {
  critical: "border-l-4 border-rose-500 bg-rose-50 dark:bg-rose-950/30",
  warning:  "border-l-4 border-amber-400 bg-amber-50 dark:bg-amber-950/30",
  info:     "border-l-4 border-sky-400 bg-sky-50 dark:bg-sky-950/30",
};

const badgeStyles: Record<NotifLevel, string> = {
  critical: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400",
  warning:  "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400",
  info:     "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400",
};

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const { notifications, badgeCount } = useNotifications();

  // Handle open/close with CSS transition
  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => setVisible(true));
    } else {
      setVisible(false);
    }
  }, [open]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div className="relative" ref={panelRef}>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen((v) => !v)}
        className="relative h-9 w-9 rounded-xl"
        data-testid="button-notifications"
      >
        <Bell className="h-4 w-4" />
        {badgeCount > 0 && (
          <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-lg animate-bounce">
            {badgeCount > 9 ? "9+" : badgeCount}
          </span>
        )}
      </Button>

      {/* Panel — CSS-driven fade+slide */}
      <div
        className={`absolute right-0 top-11 z-50 w-80 sm:w-96 rounded-2xl border border-border bg-card shadow-2xl overflow-hidden transition-all duration-200 origin-top-right ${
          open && visible
            ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
            : "opacity-0 scale-95 -translate-y-2 pointer-events-none"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/40">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <span className="font-display font-semibold text-sm text-foreground">Smart Alerts</span>
            {badgeCount > 0 && (
              <Badge className="h-5 text-[10px] bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400 border-none">
                {badgeCount} active
              </Badge>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-lg"
            onClick={() => setOpen(false)}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* Notifications */}
        <div className="max-h-[420px] overflow-y-auto divide-y divide-border/50">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
              <CheckCheck className="h-8 w-8 text-emerald-500" />
              <p className="text-sm font-medium text-foreground">All clear!</p>
              <p className="text-xs text-center">No alerts right now. Your plants are happy.</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className={`px-4 py-3 transition-colors ${levelStyles[n.level]}`}>
                <div className="flex items-start gap-3">
                  <span className="text-xl shrink-0 leading-tight mt-0.5">{n.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="text-sm font-semibold text-foreground leading-tight">{n.title}</p>
                      <Badge className={`text-[10px] border-none shrink-0 ${badgeStyles[n.level]}`}>
                        {n.level}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{n.message}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {notifications.length > 0 && (
          <div className="px-4 py-2.5 border-t border-border bg-muted/20">
            <p className="text-[10px] text-muted-foreground text-center">
              Alerts update automatically with your plant data
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

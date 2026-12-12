import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Camera, Upload, ImageIcon, ArrowRight, Loader2, TrendingUp, TrendingDown } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface PlantImage {
  id: number;
  plantId: number;
  imageUrl: string;
  label: string | null;
  analysisNotes: string | null;
  healthScoreAtTime: number | null;
  capturedAt: string;
}

export function ImageHistory({ plantId, plantName }: { plantId: number; plantName: string }) {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [comparing, setComparing] = useState(false);

  const { data: images, isLoading } = useQuery<PlantImage[]>({
    queryKey: ["/api/plants", plantId, "images"],
    queryFn: async () => {
      const res = await fetch(`/api/plants/${plantId}/images`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load images");
      return res.json();
    },
  });

  const uploadMut = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData();
      fd.append("image", file);
      fd.append("label", "snapshot");
      const res = await fetch(`/api/plants/${plantId}/images`, {
        method: "POST",
        body: fd,
        credentials: "include",
      });
      if (!res.ok) throw new Error((await res.json()).message || "Upload failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plants", plantId, "images"] });
      toast({ title: "Image uploaded", description: "AI analysed it against previous captures." });
    },
    onError: (err: any) => {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    },
  });

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) uploadMut.mutate(f);
    e.target.value = "";
  };

  const latest = images?.[0];
  const previous = images?.[1];
  const healthDelta = latest && previous
    ? (latest.healthScoreAtTime ?? 0) - (previous.healthScoreAtTime ?? 0)
    : 0;

  return (
    <Card className="p-5 rounded-2xl border-border/50" data-testid={`image-history-${plantId}`}>
      <div className="flex items-center gap-2 mb-4">
        <div className="bg-cyan-100 dark:bg-cyan-900/30 p-2 rounded-xl">
          <Camera className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-display font-semibold text-foreground">Image Diagnosis History</h3>
          <p className="text-xs text-muted-foreground">{plantName} · {images?.length ?? 0} captures</p>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFile}
          data-testid={`input-upload-image-${plantId}`}
        />
        <Button
          size="sm"
          onClick={() => fileRef.current?.click()}
          disabled={uploadMut.isPending}
          className="rounded-xl"
          data-testid={`button-upload-image-${plantId}`}
        >
          {uploadMut.isPending ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Upload className="h-3.5 w-3.5 mr-1.5" />}
          Upload
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-32 w-full rounded-xl" />
      ) : !images || images.length === 0 ? (
        <div className="text-center py-8 px-4 border-2 border-dashed border-border/50 rounded-xl">
          <ImageIcon className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
          <p className="text-sm font-medium text-foreground">No images yet</p>
          <p className="text-xs text-muted-foreground mt-1">Upload your first snapshot to start tracking growth & disease.</p>
        </div>
      ) : (
        <>
          {/* Comparison view: latest vs previous */}
          {previous && comparing && (
            <div className="grid grid-cols-2 gap-3 mb-4 animate-in fade-in slide-in-from-top-2 duration-300">
              <ImageThumb img={previous} label="Previous" />
              <ImageThumb img={latest!} label="Latest" highlight />
            </div>
          )}

          {/* Latest image always visible */}
          {!comparing && latest && (
            <div className="mb-4">
              <div className="relative rounded-xl overflow-hidden bg-muted/30 aspect-video">
                <img
                  src={latest.imageUrl}
                  alt="Latest plant capture"
                  className="w-full h-full object-cover"
                  data-testid={`img-latest-${plantId}`}
                />
                <Badge className="absolute top-2 right-2 bg-card/90 backdrop-blur-sm text-foreground border-border/50">
                  Latest · {format(new Date(latest.capturedAt), "MMM d")}
                </Badge>
                {latest.healthScoreAtTime !== null && (
                  <Badge className="absolute top-2 left-2 bg-emerald-500/90 backdrop-blur-sm text-white border-none">
                    Health: {latest.healthScoreAtTime}/100
                  </Badge>
                )}
              </div>
              {latest.analysisNotes && (
                <div className="mt-2 p-2.5 rounded-lg bg-muted/30 text-xs">
                  <p className="font-semibold text-foreground mb-0.5">AI Analysis:</p>
                  <p className="text-muted-foreground">{latest.analysisNotes}</p>
                </div>
              )}
            </div>
          )}

          {/* Toggle compare */}
          {previous && (
            <Button
              variant="outline"
              size="sm"
              className="w-full rounded-xl mb-4"
              onClick={() => setComparing((c) => !c)}
              data-testid={`button-toggle-compare-${plantId}`}
            >
              {comparing ? "Show only latest" : (
                <>
                  Compare with previous
                  <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                  {healthDelta !== 0 && (
                    <Badge className={`ml-2 ${healthDelta > 0 ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"} border-none text-[10px]`}>
                      {healthDelta > 0 ? <TrendingUp className="h-2.5 w-2.5 mr-0.5" /> : <TrendingDown className="h-2.5 w-2.5 mr-0.5" />}
                      {healthDelta > 0 ? "+" : ""}{healthDelta}
                    </Badge>
                  )}
                </>
              )}
            </Button>
          )}

          {/* Timeline strip */}
          {images.length > 1 && (
            <div className="space-y-1">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">Timeline</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.map((img) => (
                  <div key={img.id} className="shrink-0 w-16">
                    <img
                      src={img.imageUrl}
                      alt="Capture"
                      className="w-16 h-16 rounded-lg object-cover border border-border/50"
                    />
                    <p className="text-[9px] text-muted-foreground text-center mt-1">
                      {format(new Date(img.capturedAt), "MMM d")}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
}

function ImageThumb({ img, label, highlight }: { img: PlantImage; label: string; highlight?: boolean }) {
  return (
    <div className={`rounded-xl overflow-hidden border-2 ${highlight ? "border-primary" : "border-border/50"}`}>
      <div className="relative aspect-square bg-muted/30">
        <img src={img.imageUrl} alt={label} className="w-full h-full object-cover" />
        <Badge className="absolute top-1.5 left-1.5 bg-card/90 text-foreground text-[10px] border-border/50">{label}</Badge>
      </div>
      <div className="p-2 bg-card">
        <p className="text-[10px] text-muted-foreground">{format(new Date(img.capturedAt), "MMM d, yyyy")}</p>
        {img.healthScoreAtTime !== null && (
          <p className="text-[11px] font-semibold text-foreground">Health: {img.healthScoreAtTime}/100</p>
        )}
      </div>
    </div>
  );
}

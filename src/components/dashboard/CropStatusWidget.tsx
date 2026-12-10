import { useEffect, useState } from "react";
import { Wheat, TrendingUp, AlertTriangle, CheckCircle, Loader2 } from "lucide-react";
import { LottieAnimation, LOTTIE_URLS } from "@/components/ui/lottie-animation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { hasSupabaseEnv, supabase } from "@/integrations/supabase/client";
import { daysToHarvest, formatArea, type CropPlanRow } from "@/lib/cropPlan";

const statusIcons: Record<string, typeof CheckCircle> = {
  planned: CheckCircle,
  growing: CheckCircle,
  harvested: CheckCircle,
  failed: AlertTriangle,
};

const statusColors: Record<string, string> = {
  planned: "text-muted-foreground",
  growing: "text-primary",
  harvested: "text-muted-foreground",
  failed: "text-destructive",
};

export const CropStatusWidget = () => {
  const { user } = useAuth();
  const [crops, setCrops] = useState<CropPlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!user?.id || !hasSupabaseEnv) {
        setCrops([]);
        setLoading(false);
        setError(user?.id ? "Crop records are not connected on this deployment." : null);
        return;
      }
      const { data, error: queryError } = await supabase
        .from("crop_plans")
        .select("id, crop_name, season, sowing_date, expected_harvest, area_acres, status, notes")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(4);
      if (cancelled) return;
      if (queryError) {
        setError(`Crops could not be loaded: ${queryError.message}`);
        setCrops([]);
      } else {
        setError(null);
        setCrops((data || []) as CropPlanRow[]);
      }
      setLoading(false);
    };
    void load();
    return () => { cancelled = true; };
  }, [user?.id]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <div className="w-8 h-8 -ml-1">
            <LottieAnimation url={LOTTIE_URLS.scanning} />
          </div>
          Crop Status Overview
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading your crops
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : crops.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No crops recorded yet. Add one on the Crops page and it will appear here.
          </p>
        ) : (
          crops.map((crop) => {
            const status = (crop.status || "planned").toLowerCase();
            const StatusIcon = statusIcons[status] || CheckCircle;
            const harvestIn = daysToHarvest(crop.expected_harvest);
            return (
              <div key={crop.id} className="space-y-2 p-3 rounded-lg border border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">{crop.crop_name}</h4>
                    <p className="text-sm text-muted-foreground">
                      {crop.season} season · {formatArea(crop.area_acres)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusIcon className={`h-4 w-4 ${statusColors[status] || "text-muted-foreground"}`} />
                    <Badge variant={status === "failed" ? "destructive" : status === "harvested" ? "secondary" : "default"}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </Badge>
                  </div>
                </div>

                {harvestIn !== null && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <TrendingUp className="h-3 w-3" />
                    <span>{harvestIn} days to harvest</span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
};

import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Brain, CalendarDays, Droplets, Loader2, Sprout, Wheat } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { hasSupabaseEnv, supabase } from "@/integrations/supabase/client";
import { daysToHarvest, formatArea, formatStoredDate, type CropPlanRow } from "@/lib/cropPlan";

/**
 * The dashboard's Insights tab. It used to list three invented recommendations
 * with invented confidence scores; it now lists the crops the farmer actually
 * recorded, with the dates they recorded. Advice for a crop comes from the
 * Advisory Center, which only ever stores an answer a model produced.
 */
export const AIRecommendations = () => {
  const { user: authUser } = useAuth();
  const navigate = useNavigate();
  const [crops, setCrops] = useState<CropPlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!authUser?.id || !hasSupabaseEnv) {
      setCrops([]);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: readError } = await supabase
      .from("crop_plans")
      .select("id, crop_name, season, sowing_date, expected_harvest, area_acres, status, notes")
      .eq("user_id", authUser.id)
      .order("created_at", { ascending: false });

    if (readError) {
      setCrops([]);
      setError(`Could not read your crop records: ${readError.message}`);
    } else {
      setCrops((data ?? []) as CropPlanRow[]);
    }
    setLoading(false);
  }, [authUser?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-primary" />
          Your crop records
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Reading your crops...
          </p>
        )}

        {!loading && error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        {!loading && !error && crops.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No crop records yet. Add a crop and its season, area and dates appear here.
          </p>
        )}

        {!loading &&
          !error &&
          crops.map((crop) => {
            const harvestIn = daysToHarvest(crop.expected_harvest);
            return (
              <div key={crop.id} className="space-y-3 p-4 rounded-lg border border-border bg-card/50">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Wheat className="h-5 w-5 text-primary" />
                    <div>
                      <h4 className="font-medium">{crop.crop_name}</h4>
                      <p className="text-sm text-muted-foreground">
                        {[crop.season, formatArea(crop.area_acres)].filter(Boolean).join(" - ")}
                      </p>
                    </div>
                  </div>
                  {crop.status && <Badge variant="outline">{crop.status}</Badge>}
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2 border-t text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Sprout className="h-3 w-3" />
                    Sown {formatStoredDate(crop.sowing_date) ?? "not recorded"}
                  </span>
                  <span className="flex items-center gap-1">
                    <CalendarDays className="h-3 w-3" />
                    Harvest {formatStoredDate(crop.expected_harvest) ?? "not recorded"}
                    {harvestIn !== null ? ` (${harvestIn} days)` : ""}
                  </span>
                  <span className="flex items-center gap-1">
                    <Droplets className="h-3 w-3" />
                    {crop.notes ? crop.notes : "No notes"}
                  </span>
                </div>
              </div>
            );
          })}

        <Button variant="outline" className="w-full" onClick={() => navigate("/farmer/crops")}>
          Open crop records
        </Button>
      </CardContent>
    </Card>
  );
};

import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Brain,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  Calendar,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { hasSupabaseEnv, supabase } from "@/integrations/supabase/client";
import { buildFarmInsights, type FarmInsight, type InsightKind } from "@/lib/farmInsights";
import type { CropPlanRow } from "@/lib/cropPlan";

const kindIcon: Record<InsightKind, typeof AlertTriangle> = {
  alert: AlertTriangle,
  opportunity: TrendingUp,
  recommendation: Lightbulb,
};

const priorityColor = {
  high: "destructive" as const,
  medium: "secondary" as const,
  low: "outline" as const,
};

const kindColor: Record<InsightKind, string> = {
  alert: "text-destructive",
  opportunity: "text-accent",
  recommendation: "text-primary",
};

export const SmartInsights = () => {
  const { user: authUser } = useAuth();
  const [crops, setCrops] = useState<CropPlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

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

  const insights: FarmInsight[] = buildFarmInsights(crops);
  const visibleInsights = expanded ? insights : insights.slice(0, 3);

  return (
    <Card className="tricolor-card overflow-visible">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Brain className="h-5 w-5 text-accent" />
            From your farm records
          </CardTitle>
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            Based on the crops you recorded
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        {loading && <p className="text-sm text-muted-foreground">Reading your crop records...</p>}

        {!loading && error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        {!loading && !error && insights.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Nothing to act on right now. Insights appear here when a crop you recorded needs attention.
          </p>
        )}

        <AnimatePresence mode="popLayout">
          {visibleInsights.map((insight, index) => {
            const Icon = kindIcon[insight.kind];
            return (
              <motion.div
                key={insight.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted/80 transition-colors group cursor-default"
              >
                <div className={`mt-0.5 flex-shrink-0 ${kindColor[insight.kind]}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm text-foreground">{insight.title}</span>
                    <Badge variant={priorityColor[insight.priority]} className="text-[10px] px-1.5 py-0">
                      {insight.priority}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{insight.description}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                      {insight.category}
                    </Badge>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {insights.length > 3 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(!expanded)}
            className="w-full text-xs text-muted-foreground hover:text-foreground"
          >
            {expanded ? (
              <>
                Show less <ChevronUp className="h-3 w-3 ml-1" />
              </>
            ) : (
              <>
                Show {insights.length - 3} more <ChevronDown className="h-3 w-3 ml-1" />
              </>
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

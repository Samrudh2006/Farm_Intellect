import { useState, useEffect, useCallback } from "react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, Minus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase, hasSupabaseEnv } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useToast } from "@/hooks/use-toast";

// These are retail vegetable prices per kilogram from a retail price site.
// They are not mandi rates and this page does not call them mandi rates.
interface RetailPrice {
  crop: string;
  retailPricePerKg: number | null;
  retailRange: string | null;
  unit: string;
  state: string;
  date?: string;
}

const unitLabel = (unit?: string) => {
  const value = (unit || "kg").trim();
  return value === "1kg" ? "kg" : value;
};

const MerchantMarketPrices = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [prices, setPrices] = useState<RetailPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<string>("");
  const { toast } = useToast();

  const { user: currentUser } = useCurrentUser();
  const user = { name: currentUser.name || "Merchant User", role: "merchant" };
  const state = (currentUser.location || "").split(",").pop()?.trim() || "";

  const fetchPrices = useCallback(async () => {
    setLoading(true);
    if (!state) {
      // No state on the profile means no local prices. Punjab prices are not
      // this merchant's prices.
      setPrices([]);
      setSource("needs-state");
      setLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase.functions.invoke("market-prices", {
        body: { state },
      });
      if (error) throw error;
      if (data && data.prices) {
        setPrices(data.prices);
        // Never claim a source the function did not name.
        setSource(data.source || "unknown");
      } else {
        setPrices([]);
        setSource("unavailable");
      }
    } catch (e) {
      console.warn("Could not fetch market prices:", e);
      setPrices([]);
      setSource("");
      toast({ title: "Could not load market prices", description: "Please try Refresh Prices again in a moment.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [state]);

  useEffect(() => { fetchPrices(); }, [fetchPrices]);

  const sourceBadge = source === "live"
    ? { label: "Live retail prices, vegetablemarketprice.com", variant: "default" as const }
    : source === "cache"
    ? { label: "Cached retail prices, vegetablemarketprice.com", variant: "secondary" as const }
    : source === "unavailable"
    ? { label: "Retail feed unavailable", variant: "outline" as const }
    : source
    ? { label: `Source: ${source}`, variant: "outline" as const }
    : null;

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} userRole={user.role} />

      <main id="main-content" tabIndex={-1} className="md:ml-64 p-4 sm:p-6">
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gradient-saffron-navy">📈 Market Price Analytics</h1>
              <p className="text-muted-foreground text-sm sm:text-base mt-1 sm:mt-2">
                {source === "live"
                  ? `Retail vegetable prices per kilogram in ${state}. These are retail prices, not mandi rates.`
                  : source === "cache"
                  ? `Last retail vegetable prices we hold for ${state}. These are retail prices, not mandi rates.`
                  : source === "needs-state"
                  ? "Add your state in your profile to see retail vegetable prices for your area."
                  : "Retail vegetable prices are unavailable right now."}
              </p>
              {sourceBadge && (
                <span className={`inline-block mt-2 text-xs px-2 py-1 rounded-md border ${source === "cache-stale" || source === "ai-fallback" ? "bg-accent/10 text-chakra border-accent/30" : "bg-primary/10 text-chakra border-primary/30"}`}>
                  {sourceBadge.label}
                </span>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={fetchPrices} disabled={loading} className="self-start sm:self-auto">
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
              Refresh Prices
            </Button>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)}
            </div>
          ) : prices.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground space-y-3">
                <p>
                  {source === "needs-state"
                    ? "Add your state in your profile to see retail vegetable prices for your area."
                    : "The retail price feed is unavailable and we have no cached data for this state."}
                </p>
                <Button variant="outline" size="sm" onClick={fetchPrices}>Try again</Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {prices.map((item, index) => (
                <Card key={index} className="hover:shadow-lg transition-all duration-200 hover:scale-105 border-l-4 border-l-primary/20">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{item.crop}</CardTitle>
                    </div>
                    <p className="text-sm text-muted-foreground">{item.state}</p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <div className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                        {item.retailPricePerKg != null ? `₹${item.retailPricePerKg.toLocaleString("en-IN")}` : "Not published"}
                      </div>
                      <p className="text-xs text-muted-foreground">per {unitLabel(item.unit)}</p>
                    </div>
                    {item.retailRange ? (
                      <p className="text-sm text-muted-foreground">Retail range: {item.retailRange}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground">Retail range not published</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

        </div>
      </main>
    </div>
  );
};

export default MerchantMarketPrices;

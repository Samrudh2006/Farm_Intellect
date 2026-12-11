import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { apiFetch } from "@/lib/api";
import { describeApiFailure } from "@/lib/apiErrorMessage";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Mail,
  MapPin,
  Phone,
  Store,
  TrendingUp,
  Wheat
} from "lucide-react";

interface Merchant {
  id: string;
  name: string;
  location: string;
  phone: string | null;
  email: string | null;
}

interface CropPrice {
  crop: string;
  market: string;
  avgPrice: number;
  unit: string;
  retailRange?: string;
}

const Merchants = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { user } = useCurrentUser();

  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [merchantsLoading, setMerchantsLoading] = useState(true);
  const [merchantsError, setMerchantsError] = useState<string | null>(null);
  const [prices, setPrices] = useState<CropPrice[]>([]);
  const [pricesLoading, setPricesLoading] = useState(true);
  const [pricesError, setPricesError] = useState<string | null>(null);
  // Why there are no prices, when the answer is not "the market has none".
  const [pricesHint, setPricesHint] = useState<string | null>(null);

  useEffect(() => {
    // The directory comes from the market API. It used to read user_roles and
    // profiles straight from Supabase, which row level security limits to the
    // signed-in user: the query came back empty without an error, so a farmer
    // saw "No merchants to show yet" whether the directory was empty or the
    // read was refused. The API answers with the directory, so an empty list
    // now means the directory is empty.
    const fetchMerchants = async () => {
      setMerchantsLoading(true);
      setMerchantsError(null);
      try {
        const data = await apiFetch<{ merchants?: Array<Record<string, unknown>> }>("/api/market/merchants");
        const list = Array.isArray(data?.merchants) ? data.merchants : [];
        setMerchants(
          list.map((m) => ({
            id: String(m.id ?? ""),
            name: typeof m.name === "string" && m.name ? m.name : "Merchant",
            location: typeof m.location === "string" ? m.location : "",
            phone: typeof m.phone === "string" ? m.phone : null,
            email: typeof m.email === "string" ? m.email : null,
          }))
        );
      } catch (err) {
        console.error("Failed to fetch merchants:", err);
        setMerchantsError(describeApiFailure(err, "The merchant directory"));
        setMerchants([]);
      } finally {
        setMerchantsLoading(false);
      }
    };
    fetchMerchants();
  }, []);

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const state = (user.location || "").split(",").pop()?.trim() || "";
        if (!state) {
          setPricesHint("Market prices are quoted for your state. Add your state to your profile to see today's prices.");
          setPricesLoading(false);
          return;
        }
        const { data, error } = await supabase.functions.invoke("market-prices", {
          body: { state }
        });
        if (error) throw error;
        const list = (data && data.prices) || [];
        setPrices(
          list.slice(0, 8).map((p: any) => ({
            crop: p.crop,
            market: p.state,
            avgPrice: p.retailPricePerKg,
            unit: p.unit,
            retailRange: p.retailRange,
          }))
        );
      } catch (err) {
        console.error("Failed to fetch market prices:", err);
        setPricesError("Could not load market prices. Please try again later.");
      } finally {
        setPricesLoading(false);
      }
    };
    fetchPrices();
  }, []);

  const filteredMerchants = merchants.filter(merchant =>
    merchant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    merchant.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pricedCrops = prices.filter((price) => typeof price.avgPrice === "number" && price.avgPrice > 0);
  const highestPrice = pricedCrops.length > 0 ? pricedCrops.reduce((a, b) => (b.avgPrice > a.avgPrice ? b : a)) : null;
  const lowestPrice = pricedCrops.length > 0 ? pricedCrops.reduce((a, b) => (b.avgPrice < a.avgPrice ? b : a)) : null;

  return (
    <div className="min-h-screen bg-background">
      <Header 
        user={user}
        onMenuClick={() => setSidebarOpen(!sidebarOpen)}
      />
      
      <Sidebar 
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        userRole={user.role}
      />

      <main id="main-content" tabIndex={-1} className="md:ml-64 p-6">
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Merchants & Market</h1>
            <p className="text-muted-foreground">
              Connect with merchants and find the best prices for your crops
            </p>
          </div>

          <Tabs defaultValue="merchants" className="space-y-6">
            <TabsList>
              <TabsTrigger value="merchants">Merchants</TabsTrigger>
              <TabsTrigger value="prices">Market Prices</TabsTrigger>
              <TabsTrigger value="recommendations">Price Highlights</TabsTrigger>
            </TabsList>

            <TabsContent value="merchants" className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <Input
                    placeholder="Search merchants by name or location..."
                    aria-label="Search merchants by name or location"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </CardContent>
              </Card>

              {merchantsLoading ? (
                <p className="text-sm text-muted-foreground">Loading merchants...</p>
              ) : filteredMerchants.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center text-muted-foreground">
                    <Store className="h-12 w-12 mx-auto mb-3 opacity-40" />
                    <p>{merchantsError ?? "No merchants to show yet."}</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredMerchants.map((merchant) => (
                    <Card key={merchant.id} className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                            <Store className="h-6 w-6 text-chakra" />
                          </div>
                          <CardTitle className="text-lg">{merchant.name}</CardTitle>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          {merchant.location && (
                            <div className="flex items-center gap-2 text-sm">
                              <MapPin className="h-4 w-4 text-muted-foreground" />
                              <span>{merchant.location}</span>
                            </div>
                          )}
                          {merchant.phone && (
                            <div className="flex items-center gap-2 text-sm">
                              <Phone className="h-4 w-4 text-muted-foreground" />
                              <span>{merchant.phone}</span>
                            </div>
                          )}
                        </div>
                        <div className="flex gap-2 pt-2">
                          {merchant.phone && (
                            <Button asChild className="flex-1" size="sm">
                              <a href={`tel:${merchant.phone}`}><Phone className="h-4 w-4 mr-2" />Call</a>
                            </Button>
                          )}
                          {merchant.email && (
                            <Button asChild variant="outline" size="sm">
                              <a href={`mailto:${merchant.email}`}><Mail className="h-4 w-4 mr-2" />Email</a>
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="prices" className="space-y-6">
              {pricesLoading ? (
                <p className="text-sm text-muted-foreground">Loading market prices...</p>
              ) : prices.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center text-muted-foreground">
                    <Wheat className="h-12 w-12 mx-auto mb-3 opacity-40" />
                    <p>{pricesError ?? pricesHint ?? "No market prices are available right now."}</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-6 md:grid-cols-2">
                  {prices.map((price, index) => (
                    <Card key={index}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Wheat className="h-6 w-6 text-chakra" />
                            <div>
                              <CardTitle>{price.crop}</CardTitle>
                              <CardDescription>{price.market}</CardDescription>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-bold text-foreground">₹{price.avgPrice}</div>
                            <div className="text-sm text-muted-foreground">{price.unit}</div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">
                          {price.retailRange
                            ? `Published retail range: ${price.retailRange}`
                            : "No retail range was published for this crop today."}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="recommendations" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-chakra" />
                    Price Highlights
                  </CardTitle>
                  <CardDescription>Worked out from the live market prices shown in the Market Prices tab.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {highestPrice && lowestPrice ? (
                    <>
                      <p>
                        Highest retail price: <strong>{highestPrice.crop}</strong> at ₹{highestPrice.avgPrice} {highestPrice.unit} in {highestPrice.market}.
                      </p>
                      <p>
                        Lowest retail price: <strong>{lowestPrice.crop}</strong> at ₹{lowestPrice.avgPrice} {lowestPrice.unit} in {lowestPrice.market}.
                      </p>
                      <p className="text-muted-foreground">
                        Worked out from {pricedCrops.length} priced {pricedCrops.length === 1 ? "crop" : "crops"} in the
                        Market Prices tab. Compare markets before you sell.
                      </p>
                    </>
                  ) : (
                    <p className="text-muted-foreground">{pricesError ?? pricesHint ?? "Highlights appear when live market prices are available."}</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default Merchants;

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart3, MapPin, IndianRupee, Info } from "lucide-react";
import {
  mandiPrices,
  mandiPricesMetadata,
  priceTrends,
  type MandiPrice,
  type PriceTrend,
} from "@/data/mandiPrices";
import { recordedOn } from "@/lib/landingStats";

const formatRupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;

const summarise = (entry: MandiPrice) => {
  const modals = entry.marketPrices.map((m) => m.modalPrice);
  const lowest = Math.min(...modals);
  const highest = Math.max(...modals);
  const arrivals = entry.marketPrices.reduce((sum, m) => sum + m.arrivals, 0);
  const aboveMsp =
    entry.mspPrice === null ? null : entry.marketPrices.filter((m) => m.modalPrice >= entry.mspPrice!).length;
  return { lowest, highest, arrivals, aboveMsp };
};

const trendFor = (commodity: string): PriceTrend | undefined =>
  priceTrends.find((t) => t.commodity.toLowerCase() === commodity.toLowerCase());

export const MarketPricePredictor = () => {
  const [selectedCommodity, setSelectedCommodity] = useState(mandiPrices[0].commodity);
  const entry = useMemo(
    () => mandiPrices.find((m) => m.commodity === selectedCommodity) ?? mandiPrices[0],
    [selectedCommodity]
  );
  const summary = useMemo(() => summarise(entry), [entry]);
  const trend = useMemo(() => trendFor(entry.commodity), [entry]);
  const recorded = recordedOn(mandiPricesMetadata.lastUpdated);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-primary" />
          Mandi prices
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          What the mandis in our record paid for {entry.commodity.toLowerCase()}, market by market.
          {recorded ? ` Recorded ${recorded}.` : " Recorded date not available."}
        </p>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="prices" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="prices">Recorded prices</TabsTrigger>
            <TabsTrigger value="trend">Recorded trend</TabsTrigger>
          </TabsList>

          <TabsContent value="prices" className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="mandi-commodity">
                Commodity
              </label>
              <select
                id="mandi-commodity"
                className="p-2 border rounded"
                value={entry.commodity}
                onChange={(e) => setSelectedCommodity(e.target.value)}
              >
                {mandiPrices.map((m) => (
                  <option key={m.id} value={m.commodity}>
                    {m.commodity}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4 text-center">
                  <IndianRupee className="h-5 w-5 mx-auto mb-2 text-primary" />
                  <p className="text-sm text-muted-foreground">Lowest modal price</p>
                  <p className="text-lg font-bold">{formatRupees(summary.lowest)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <IndianRupee className="h-5 w-5 mx-auto mb-2 text-primary" />
                  <p className="text-sm text-muted-foreground">Highest modal price</p>
                  <p className="text-lg font-bold">{formatRupees(summary.highest)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <MapPin className="h-5 w-5 mx-auto mb-2 text-primary" />
                  <p className="text-sm text-muted-foreground">Markets in the record</p>
                  <p className="text-lg font-bold">{entry.marketPrices.length}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <Info className="h-5 w-5 mx-auto mb-2 text-primary" />
                  <p className="text-sm text-muted-foreground">MSP 2024-25</p>
                  <p className="text-lg font-bold">
                    {entry.mspPrice === null ? "Not notified" : formatRupees(entry.mspPrice)}
                  </p>
                </CardContent>
              </Card>
            </div>

            {entry.mspPrice !== null && (
              <p className="text-sm text-muted-foreground">
                {summary.aboveMsp} of {entry.marketPrices.length} markets recorded a modal price at or above
                MSP.
              </p>
            )}

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Market</TableHead>
                    <TableHead>District</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead className="text-right">Min</TableHead>
                    <TableHead className="text-right">Modal</TableHead>
                    <TableHead className="text-right">Max</TableHead>
                    <TableHead className="text-right">Arrivals (t)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entry.marketPrices.map((market) => (
                    <TableRow key={`${market.market}-${market.state}`}>
                      <TableCell className="font-medium">{market.market}</TableCell>
                      <TableCell>{market.district}</TableCell>
                      <TableCell>{market.state}</TableCell>
                      <TableCell className="text-right">{formatRupees(market.minPrice)}</TableCell>
                      <TableCell className="text-right font-medium">{formatRupees(market.modalPrice)}</TableCell>
                      <TableCell className="text-right">{formatRupees(market.maxPrice)}</TableCell>
                      <TableCell className="text-right">{market.arrivals.toLocaleString("en-IN")}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <p className="text-xs text-muted-foreground">
              {entry.unit}, {entry.variety}. Prices are the December 2024 snapshot we hold from AGMARKNET and
              APMC releases. This page does not forecast prices and does not advise when to sell.
            </p>
          </TabsContent>

          <TabsContent value="trend" className="space-y-4">
            {trend ? (
              <div className="space-y-6">
                <div>
                  <h3 className="font-medium mb-3">Monthly average modal price, {trend.commodity}</h3>
                  <div className="space-y-2">
                    {trend.monthlyAvg.map((month) => {
                      const peak = Math.max(...trend.monthlyAvg.map((m) => m.avgPrice));
                      return (
                        <div key={month.month} className="flex items-center gap-3">
                          <span className="w-10 text-sm text-muted-foreground">{month.month}</span>
                          <div className="flex-1 h-3 rounded bg-muted">
                            <div
                              className="h-3 rounded bg-primary"
                              style={{ width: `${Math.round((month.avgPrice / peak) * 100)}%` }}
                            />
                          </div>
                          <span className="w-24 text-right text-sm">{formatRupees(month.avgPrice)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium mb-2">Yearly average</h4>
                    <ul className="text-sm space-y-1 text-muted-foreground">
                      {trend.yearlyAvg.map((year) => (
                        <li key={year.year} className="flex justify-between">
                          <span>{year.year}</span>
                          <span>{formatRupees(year.avgPrice)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Recorded seasonal pattern</h4>
                    <p className="text-sm text-muted-foreground">{trend.seasonalPattern}</p>
                    <Badge variant="outline" className="mt-2">
                      Volatility: {trend.volatility}
                    </Badge>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground">
                  Averages come from the same recorded dataset, not from a model. They describe what already
                  happened; they do not predict what comes next.
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                The record holds no monthly or yearly average for {entry.commodity.toLowerCase()}, so there is
                nothing to plot. The market table on the other tab is the data we have.
              </p>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

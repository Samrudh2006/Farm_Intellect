import { useMemo, useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";
import { estimateYield, estimatePrice, type YieldEstimate, type PriceEstimate } from "@/lib/localCropEstimate";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  CloudRain,
  Thermometer,
  DollarSign,
  Target,
  AlertCircle,
  CheckCircle
} from "lucide-react";

const YieldPredictor = () => {
  const [selectedCrop, setSelectedCrop] = useState('wheat');
  const [farmSize, setFarmSize] = useState("5");
  const [soilQuality, setSoilQuality] = useState("");
  const [irrigation, setIrrigation] = useState("");
  const [prediction, setPrediction] = useState<any | null>(null);
  const [forecast, setForecast] = useState<Array<{ month: string; price: number }>>([]);
  const [loading, setLoading] = useState(false);
  // When the AI service is not answering, these carry the figures computed from
  // the DES and AGMARKNET data the app already holds, with their basis line.
  const [localYield, setLocalYield] = useState<YieldEstimate | null>(null);
  const [localPrice, setLocalPrice] = useState<PriceEstimate | null>(null);
  const [apiUnavailable, setApiUnavailable] = useState(false);

  const fetchPrediction = useCallback(async () => {
    setLoading(true);
    try {
      const { prediction: result } = await apiFetch<{ prediction: any }>("/api/ai/predict-yield", {
        method: "POST",
        body: JSON.stringify({
          cropType: selectedCrop,
          farmSize,
          // Only the two fields the farmer actually chose. Anything left on
          // "Not sure" is left out, so the model uses its own baseline instead
          // of a condition the page made up on the farmer's behalf.
          ...(soilQuality ? { soilQuality } : {}),
          ...(irrigation ? { irrigation } : {}),
        }),
      });
      setPrediction(result);
      setApiUnavailable(false);
      setLocalYield(null);
      setLocalPrice(null);
      const { forecast: forecastResult } = await apiFetch<{ forecast: { forecasts: Array<{ month: string; price: number }> } }>("/api/ai/forecast-price", {
        method: "POST",
        body: JSON.stringify({ commodity: selectedCrop, months: 6 }),
      });
      setForecast(forecastResult?.forecasts?.map((item) => ({ month: item.month, price: item.price })) || []);
    } catch (error) {
      console.error("Yield prediction error:", error);
      // The service is not answering. Rather than leave the page empty, show what
      // can be computed here, and label exactly where each number came from.
      const hectares = Number(farmSize);
      setApiUnavailable(true);
      setPrediction(null);
      setForecast([]);
      setLocalYield(
        estimateYield({
          crop: selectedCrop,
          hectares: Number.isFinite(hectares) && hectares > 0 ? hectares : null,
        }),
      );
      setLocalPrice(estimatePrice(selectedCrop));
    } finally {
      setLoading(false);
    }
  }, [selectedCrop, farmSize, soilQuality, irrigation]);

  useEffect(() => {
    fetchPrediction();
  }, [fetchPrediction]);

  const yieldPerHectare = prediction?.yieldPerHectare ? prediction.yieldPerHectare / 100 : 0;
  const hasPrediction = Boolean(prediction);
  const pricePerKg = forecast.length > 0
    ? Math.round(forecast.reduce((sum, item) => sum + item.price, 0) / forecast.length) / 100
    : null;

  // Only the crop the farmer asked about, and only when both the predicted
  // yield and a real forecast price exist. No rows for crops they never chose.
  const profitAnalysis = useMemo(() => {
    if (!prediction?.yieldPerHectare || pricePerKg === null) return [];
    const revenue = Math.round(prediction.yieldPerHectare * pricePerKg);
    const cost = Math.round(revenue * 0.55);
    return [
      {
        crop: selectedCrop.charAt(0).toUpperCase() + selectedCrop.slice(1),
        cost,
        revenue,
        profit: revenue - cost,
      },
    ];
  }, [prediction, pricePerKg, selectedCrop]);

  // Risk shares exist only where the model returned a factor score.
  const riskFactors = useMemo(() => {
    const rows: Array<{ name: string; value: number; color: string }> = [];
    const weatherScore = prediction?.factors?.weather?.score;
    const soilScore = prediction?.factors?.soilQuality?.score;
    const pestScore = prediction?.factors?.pestManagement?.score;
    if (typeof weatherScore === "number") rows.push({ name: "Weather Risk", value: 100 - weatherScore, color: "#ef4444" });
    if (typeof soilScore === "number") rows.push({ name: "Resource Risk", value: 100 - soilScore, color: "#06b6d4" });
    if (typeof pestScore === "number") rows.push({ name: "Disease Risk", value: 100 - pestScore, color: "#8b5cf6" });
    return rows;
  }, [prediction]);

  const riskColor = {
    low: 'text-green-600 bg-green-50',
    medium: 'text-yellow-600 bg-yellow-50',
    high: 'text-red-600 bg-red-50'
  };

  return (
    <div className="space-y-6">
      {apiUnavailable && (localYield || localPrice) && (
        <Card className="border-amber-500/40 bg-amber-50/50 dark:bg-amber-950/10">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              The yield service is not answering, so these figures are computed here
            </CardTitle>
            <CardDescription>
              Nothing below is a model prediction. Each number comes from data this app already holds, and the
              line under it says exactly which records it used.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {localYield && (
              <div>
                <p className="font-medium">
                  {localYield.perHectareKg.toLocaleString("en-IN")} kg/ha
                  {localYield.totalTonnes !== null ? `, about ${localYield.totalTonnes} t on ${farmSize} ha` : ""}
                </p>
                <p className="text-xs text-muted-foreground">{localYield.basis}</p>
              </div>
            )}
            {localPrice && (
              <div>
                <p className="font-medium">
                  Rs {localPrice.modalMedian.toLocaleString("en-IN")}/quintal median
                  {localPrice.msp ? `, MSP Rs ${localPrice.msp.toLocaleString("en-IN")}` : ""}
                </p>
                <p className="text-xs text-muted-foreground">{localPrice.basis}</p>
              </div>
            )}
            {!localYield && !localPrice && (
              <p className="text-muted-foreground">
                There is no data in this app for that crop, so no figure is shown.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Yield Prediction Overview */}
       <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Predicted Yield</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {prediction ? `${yieldPerHectare.toFixed(1)} q/ha` : "--"}
            </div>
            <p className="text-xs text-muted-foreground">
              {prediction?.confidence ?? "--"}% confidence level
            </p>
            <Progress value={prediction?.confidence || 0} className="mt-2 h-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Risk Assessment</CardTitle>
            {prediction?.riskLevel === 'low' ? (
              <CheckCircle className="h-4 w-4 text-green-600" />
            ) : (
              <AlertCircle className="h-4 w-4 text-yellow-600" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold capitalize ${prediction?.riskLevel ? riskColor[prediction.riskLevel] : "text-muted-foreground"}`}>
              {prediction?.riskLevel ?? "--"}
            </div>
            <p className="text-xs text-muted-foreground">
              Overall production risk
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Expected Profit</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              ₹{profitAnalysis[0]?.profit?.toLocaleString("en-IN") || "--"}
            </div>
            <p className="text-xs text-muted-foreground">
              Net profit per hectare
            </p>
            <div className="flex items-center mt-2">
              <TrendingUp className="h-3 w-3 text-green-600 mr-1" />
              <span className="text-xs text-green-600">
                {prediction?.comparisonToNational ? `${prediction.comparisonToNational} vs national avg` : "Benchmarking..."}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="grid gap-4 md:grid-cols-3 py-4">
          <div className="space-y-2">
            <Label>Crop</Label>
            <select
              className="w-full p-2 border rounded"
              value={selectedCrop}
              onChange={(e) => setSelectedCrop(e.target.value)}
            >
              <option value="wheat">Wheat</option>
              <option value="rice">Rice</option>
              <option value="cotton">Cotton</option>
              <option value="maize">Maize</option>
              <option value="mustard">Mustard</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label>Farm Size (acres)</Label>
            <Input value={farmSize} onChange={(e) => setFarmSize(e.target.value)} type="number" min="1" />
          </div>
          <div className="space-y-2">
            <Label>Soil quality</Label>
            <select
              className="w-full p-2 border rounded"
              value={soilQuality}
              onChange={(e) => setSoilQuality(e.target.value)}
            >
              <option value="">Not sure</option>
              <option value="good">Good</option>
              <option value="fair">Fair</option>
              <option value="poor">Poor</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label>Irrigation</Label>
            <select
              className="w-full p-2 border rounded"
              value={irrigation}
              onChange={(e) => setIrrigation(e.target.value)}
            >
              <option value="">Not sure</option>
              <option value="adequate">Adequate</option>
              <option value="limited">Limited</option>
              <option value="abundant">Abundant</option>
            </select>
          </div>
          <div className="flex items-end">
            <Button onClick={fetchPrediction} disabled={loading} className="w-full">
              {loading ? "Updating..." : "Refresh Prediction"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {(!soilQuality || !irrigation) && (
        <p className="text-xs text-muted-foreground">
          Anything left on "Not sure" is not sent, so the model works from its own baseline for that condition instead of
          one this page picked for you.
        </p>
      )}

      <Tabs defaultValue="prediction" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="prediction">Yield Prediction</TabsTrigger>
          <TabsTrigger value="trends">Historical Trends</TabsTrigger>
          <TabsTrigger value="profit">Profit Analysis</TabsTrigger>
          <TabsTrigger value="risks">Risk Factors</TabsTrigger>
        </TabsList>

        <TabsContent value="prediction" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Yield Factors */}
            <Card>
              <CardHeader>
                <CardTitle>Yield Contributing Factors</CardTitle>
                <CardDescription>
                  AI analysis of factors affecting your crop yield
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Weather Conditions</span>
                    <span className="text-sm">{prediction?.factors?.weather?.score ?? 0}%</span>
                  </div>
                  <Progress value={prediction?.factors?.weather?.score || 0} className="h-2" />
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Soil Health</span>
                    <span className="text-sm">{prediction?.factors?.soilQuality?.score ?? 0}%</span>
                  </div>
                  <Progress value={prediction?.factors?.soilQuality?.score || 0} className="h-2" />
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Management Practices</span>
                    <span className="text-sm">{prediction?.factors?.irrigation?.score ?? 0}%</span>
                  </div>
                  <Progress value={prediction?.factors?.irrigation?.score || 0} className="h-2" />
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Seed Genetics</span>
                    <span className="text-sm">{prediction?.factors?.fertilizer?.score ?? 0}%</span>
                  </div>
                  <Progress value={prediction?.factors?.fertilizer?.score || 0} className="h-2" />
                </div>
              </CardContent>
            </Card>

            {/* Monthly Progression */}
            <Card>
              <CardHeader>
                <CardTitle>Yield Progression Forecast</CardTitle>
                <CardDescription>Expected yield development over the season</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  A month-by-month progression needs yields recorded through the season. None are recorded yet, so no
                  curve is drawn here.
                </p>
              </CardContent>
            </Card>
          </div>

          {/* AI Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                AI-Powered Recommendations
              </CardTitle>
              <CardDescription>
                Actionable insights to maximize your yield potential
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(prediction?.recommendations || []).map((rec: string, index: number) => (
                  <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                    <Badge className="mt-0.5">{index + 1}</Badge>
                    <span className="text-sm">{rec}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trends" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Historical Yield Trends</CardTitle>
              <CardDescription>Yield performance over past seasons</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                No past yields are recorded for your crops, so there is no history to chart. Record a harvest and its
                yield, and the seasons you have behind you appear here.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="profit" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Crop Profitability Analysis</CardTitle>
              <CardDescription>
                Compare costs, revenue, and profit across different crops
              </CardDescription>
            </CardHeader>
            <CardContent>
              {profitAnalysis.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  A profit estimate needs a predicted yield and a market price forecast. Run a prediction to get both.
                </p>
              )}
              {profitAnalysis.length > 0 && (
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={profitAnalysis}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="crop" />
                  <YAxis />
                  <Tooltip formatter={(value) => [`₹${value}`, '']} />
                  <Bar dataKey="cost" fill="#ef4444" name="Cost" />
                  <Bar dataKey="revenue" fill="#22c55e" name="Revenue" />
                  <Bar dataKey="profit" fill="#3b82f6" name="Profit" />
                </BarChart>
              </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            {profitAnalysis.map((crop, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="text-lg">{crop.crop}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-xs text-muted-foreground">
                    Estimate from the predicted yield and the forecast price, at an assumed cost of 55% of revenue.
                  </p>
                  <div className="flex justify-between">
                    <span>Production Cost:</span>
                    <span className="font-medium text-red-600">₹{crop.cost.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Expected Revenue:</span>
                    <span className="font-medium text-green-600">₹{crop.revenue.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold">
                    <span>Net Profit:</span>
                    <span className="text-chakra">₹{crop.profit.toLocaleString()}</span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    ROI: {((crop.profit / crop.cost) * 100).toFixed(1)}%
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="risks" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Risk Distribution</CardTitle>
                <CardDescription>
                  Analysis of various risk factors affecting crop production
                </CardDescription>
              </CardHeader>
              <CardContent>
                {riskFactors.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    The model did not return factor scores for this crop, so no risk split is shown.
                  </p>
                )}
                {riskFactors.length > 0 && (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={riskFactors}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                      label={({name, value}) => `${name}: ${value}%`}
                    >
                      {riskFactors.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Risk Mitigation Strategies</CardTitle>
                <CardDescription>
                  Recommended actions to minimize production risks
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="p-3 border-l-4 border-l-red-500 bg-red-50">
                    <h4 className="font-medium text-red-800">Weather Risk</h4>
                    <p className="text-sm text-red-700">Use crop insurance and weather-based advisories</p>
                  </div>
                  
                  <div className="p-3 border-l-4 border-l-yellow-500 bg-yellow-50">
                    <h4 className="font-medium text-yellow-800">Market Risk</h4>
                    <p className="text-sm text-yellow-700">Contract farming and price forecasting</p>
                  </div>
                  
                  <div className="p-3 border-l-4 border-l-purple-500 bg-purple-50">
                    <h4 className="font-medium text-purple-800">Disease Risk</h4>
                    <p className="text-sm text-purple-700">Regular monitoring and integrated pest management</p>
                  </div>
                  
                  <div className="p-3 border-l-4 border-l-blue-500 bg-blue-50">
                    <h4 className="font-medium text-blue-800">Resource Risk</h4>
                    <p className="text-sm text-blue-700">Efficient resource planning and backup arrangements</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default YieldPredictor;

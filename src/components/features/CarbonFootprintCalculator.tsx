import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Leaf, Calculator, Info } from "lucide-react";

interface EmissionLine {
  category: string;
  factorLabel: string;
  factorValue: number;
  quantity: number;
  unit: string;
  emissions: number;
}

// Emissions factors, in tonnes CO2e per hectare (or per 100 km for transport).
// They are round defaults typical of published farm-carbon inventories, used
// here to turn the inputs into an order-of-magnitude estimate. They are not a
// field measurement and no sample was taken.
const CROP_FACTORS: Record<string, number> = {
  wheat: 2.8,
  rice: 4.2,
  maize: 2.4,
  cotton: 5.1,
  soybean: 1.9,
};

const IRRIGATION_FACTORS: Record<string, number> = {
  drip: 0.4,
  sprinkler: 0.8,
  flood: 1.2,
};

const FERTILIZER_FACTORS: Record<string, number> = {
  low: 0.5,
  medium: 1.0,
  high: 1.8,
};

const POWER_FACTORS: Record<string, number> = {
  solar: 0.2,
  grid: 1.5,
  diesel: 2.1,
};

const TRANSPORT_FACTOR_PER_100KM = 0.12;

export const CarbonFootprintCalculator = () => {
  const [farmSize, setFarmSize] = useState("5");
  const [cropType, setCropType] = useState("wheat");
  const [irrigationType, setIrrigationType] = useState("drip");
  const [fertilizerUsage, setFertilizerUsage] = useState("medium");
  const [powerSource, setPowerSource] = useState("grid");
  const [transportDistance, setTransportDistance] = useState("50");
  const [lines, setLines] = useState<EmissionLine[] | null>(null);

  const calculate = () => {
    const fieldSize = Math.max(0.1, parseFloat(farmSize) || 0);
    const transport = Math.max(0, parseFloat(transportDistance) || 0);

    const next: EmissionLine[] = [
      {
        category: "Crop production",
        factorLabel: `${cropType} baseline`,
        factorValue: CROP_FACTORS[cropType],
        quantity: fieldSize,
        unit: "ha",
        emissions: CROP_FACTORS[cropType] * fieldSize,
      },
      {
        category: "Irrigation",
        factorLabel: `${irrigationType} irrigation`,
        factorValue: IRRIGATION_FACTORS[irrigationType],
        quantity: fieldSize,
        unit: "ha",
        emissions: IRRIGATION_FACTORS[irrigationType] * fieldSize,
      },
      {
        category: "Fertilizer",
        factorLabel: `${fertilizerUsage} fertilizer use`,
        factorValue: FERTILIZER_FACTORS[fertilizerUsage],
        quantity: fieldSize,
        unit: "ha",
        emissions: FERTILIZER_FACTORS[fertilizerUsage] * fieldSize,
      },
      {
        category: "Power",
        factorLabel: `${powerSource} power`,
        factorValue: POWER_FACTORS[powerSource],
        quantity: fieldSize,
        unit: "ha",
        emissions: POWER_FACTORS[powerSource] * fieldSize,
      },
      {
        category: "Transport",
        factorLabel: "per 100 km",
        factorValue: TRANSPORT_FACTOR_PER_100KM,
        quantity: transport,
        unit: "km",
        emissions: (TRANSPORT_FACTOR_PER_100KM * transport * fieldSize) / 100,
      },
    ];

    setLines(next);
  };

  const total = lines ? lines.reduce((sum, line) => sum + line.emissions, 0) : 0;

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Leaf className="h-5 w-5 text-primary" />
          Carbon footprint estimate
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          An order-of-magnitude estimate from the inputs below and the factors shown with it. This is
          not a verified inventory, and the app cannot issue, verify or sell carbon credits.
        </p>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="calculator" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="calculator">Calculator</TabsTrigger>
            <TabsTrigger value="estimate">Estimate</TabsTrigger>
          </TabsList>

          <TabsContent value="calculator" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="farmSize">Farm Size (hectares)</Label>
                <Input
                  id="farmSize"
                  type="number"
                  value={farmSize}
                  onChange={(e) => setFarmSize(e.target.value)}
                  min="0.1"
                  step="0.1"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cropType">Primary Crop</Label>
                <select
                  id="cropType"
                  className="w-full p-2 border rounded"
                  value={cropType}
                  onChange={(e) => setCropType(e.target.value)}
                >
                  <option value="wheat">Wheat</option>
                  <option value="rice">Rice</option>
                  <option value="maize">Maize</option>
                  <option value="cotton">Cotton</option>
                  <option value="soybean">Soybean</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="irrigation">Irrigation Type</Label>
                <select
                  id="irrigation"
                  className="w-full p-2 border rounded"
                  value={irrigationType}
                  onChange={(e) => setIrrigationType(e.target.value)}
                >
                  <option value="drip">Drip Irrigation</option>
                  <option value="sprinkler">Sprinkler</option>
                  <option value="flood">Flood Irrigation</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="fertilizer">Fertilizer Usage</Label>
                <select
                  id="fertilizer"
                  className="w-full p-2 border rounded"
                  value={fertilizerUsage}
                  onChange={(e) => setFertilizerUsage(e.target.value)}
                >
                  <option value="low">Low (Organic/Minimal)</option>
                  <option value="medium">Medium (Balanced)</option>
                  <option value="high">High (Intensive)</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="power">Power Source</Label>
                <select
                  id="power"
                  className="w-full p-2 border rounded"
                  value={powerSource}
                  onChange={(e) => setPowerSource(e.target.value)}
                >
                  <option value="solar">Solar Energy</option>
                  <option value="grid">Grid Electricity</option>
                  <option value="diesel">Diesel Generator</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="transport">Transport Distance (km)</Label>
                <Input
                  id="transport"
                  type="number"
                  value={transportDistance}
                  onChange={(e) => setTransportDistance(e.target.value)}
                  min="1"
                />
              </div>
            </div>

            <Button onClick={calculate} className="w-full" size="lg">
              <Calculator className="h-4 w-4 mr-2" />
              Estimate emissions
            </Button>
          </TabsContent>

          <TabsContent value="estimate" className="space-y-6">
            {lines ? (
              <div className="space-y-6">
                <div className="rounded-lg border p-4">
                  <p className="text-sm text-muted-foreground">Estimated total</p>
                  <p className="text-2xl font-bold">{total.toFixed(2)} t CO2e</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {farmSize} ha of {cropType}, {irrigationType} irrigation, {fertilizerUsage} fertilizer,
                    {" "}{powerSource} power, {transportDistance} km transport.
                  </p>
                </div>

                <div className="space-y-3">
                  {lines.map((line) => (
                    <div key={line.category} className="rounded-lg border p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{line.category}</span>
                        <span className="font-semibold">{line.emissions.toFixed(2)} t CO2e</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {line.factorValue} t CO2e per {line.category === "Transport" ? "100 km" : "hectare"} ×{" "}
                        {line.quantity} {line.unit} ({line.factorLabel})
                      </p>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg border p-4 text-sm text-muted-foreground space-y-2">
                  <p className="flex items-center gap-2 font-medium text-foreground">
                    <Info className="h-4 w-4" />
                    What this estimate is and is not
                  </p>
                  <p>
                    The factors are round defaults typical of published farm-carbon inventories. They
                    are applied to what you typed, so changing an input changes the total.
                  </p>
                  <p>
                    It is not a measured inventory: no soil sample, fuel record or meter reading is
                    behind it. It does not tell you how much your emissions would fall, and it does not
                    create a carbon credit or a rupee value.
                  </p>
                  <p>
                    Practices worth considering, without a promised saving attached: drip or sprinkler
                    irrigation, soil testing before fertilizer, solar or grid power instead of diesel,
                    and shorter transport hauls.
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Fill the calculator and press Estimate emissions to see the breakdown.
              </p>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

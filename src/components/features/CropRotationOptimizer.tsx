import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RotateCcw, Target, Info } from "lucide-react";

interface CropFact {
  family: "Grasses" | "Legumes" | "Malvaceae" | "Brassicaceae";
  season: "rabi" | "kharif" | "perennial";
  note: string;
}

interface PlanRow {
  year: number;
  season: string;
  crop: string;
  previousCrop: string;
  reason: string;
}

// What the planner knows about each crop: its family and its season. The plan is
// built from these two facts and the rule below, nothing else.
const CROP_FACTS: Record<string, CropFact> = {
  wheat: { family: "Grasses", season: "rabi", note: "Cereal, heavy nitrogen user" },
  rice: { family: "Grasses", season: "kharif", note: "Cereal, puddled field" },
  maize: { family: "Grasses", season: "kharif", note: "Cereal, heavy feeder" },
  soybean: { family: "Legumes", season: "kharif", note: "Legume, fixes nitrogen" },
  chickpea: { family: "Legumes", season: "rabi", note: "Legume, fixes nitrogen" },
  cotton: { family: "Malvaceae", season: "kharif", note: "Heavy feeder, deep roots" },
  mustard: { family: "Brassicaceae", season: "rabi", note: "Oilseed, light feeder" },
  sugarcane: { family: "Grasses", season: "perennial", note: "Long-duration, very heavy feeder" },
};

const SEASON_ORDER = ["Kharif", "Rabi"] as const;

const seasonKey = (season: string) => season.toLowerCase();

const INTERCROPS = [
  {
    mainCrop: "Maize",
    companionCrop: "Soybean",
    why: "The legume fixes nitrogen while the maize stands tall; the two do not compete for the same light.",
  },
  {
    mainCrop: "Cotton",
    companionCrop: "Chickpea",
    why: "A short legume fills the space between rows and adds nitrogen after the cotton season.",
  },
  {
    mainCrop: "Wheat",
    companionCrop: "Mustard",
    why: "Mustard comes off early and gives a return while the wheat is still in the field.",
  },
  {
    mainCrop: "Sugarcane",
    companionCrop: "Turmeric",
    why: "Turmeric tolerates the shade between cane rows and covers the ground early.",
  },
];

export const CropRotationOptimizer = () => {
  const [fieldSize, setFieldSize] = useState("2");
  const [soilType, setSoilType] = useState("loamy");
  const [currentCrop, setCurrentCrop] = useState("wheat");
  const [planYears, setPlanYears] = useState("3");
  const [plan, setPlan] = useState<PlanRow[] | null>(null);

  const buildPlan = () => {
    const years = parseInt(planYears, 10);
    const rows: PlanRow[] = [];
    let previous = currentCrop;

    for (let year = 1; year <= years; year++) {
      for (const season of SEASON_ORDER) {
        const candidates = Object.keys(CROP_FACTS).filter(
          (crop) => seasonKey(CROP_FACTS[crop].season) === season.toLowerCase()
        );

        // Rule 1: do not follow a crop with another crop of the same family.
        // Rule 2: after a cereal, prefer a legume; after a legume, prefer a cereal.
        const previousFamily = CROP_FACTS[previous].family;
        const scored = candidates
          .map((crop) => {
            const fact = CROP_FACTS[crop];
            let score = 0;
            if (fact.family !== previousFamily) score += 2;
            if (previousFamily === "Grasses" && fact.family === "Legumes") score += 2;
            if (previousFamily === "Legumes" && fact.family === "Grasses") score += 2;
            if (fact.family === "Malvaceae" && previousFamily === "Malvaceae") score -= 3;
            return { crop, fact, score };
          })
          .sort((a, b) => b.score - a.score || a.crop.localeCompare(b.crop));

        const pick = scored[0];
        const reasons: string[] = [];
        if (pick.fact.family !== previousFamily) {
          reasons.push(`${pick.fact.family.toLowerCase()} after ${previousFamily.toLowerCase()}`);
        }
        if (pick.fact.family === "Legumes") reasons.push("fixes nitrogen for the next crop");
        if (pick.fact.family === "Grasses" && previousFamily === "Legumes") {
          reasons.push("uses the nitrogen the legume left");
        }
        if (reasons.length === 0) reasons.push("season fit");

        rows.push({
          year,
          season,
          crop: pick.crop,
          previousCrop: previous,
          reason: reasons.join(", "),
        });
        previous = pick.crop;
      }
    }

    setPlan(rows);
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <RotateCcw className="h-5 w-5 text-primary" />
          Crop rotation planner
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          A rotation built from two rules: never follow a crop with one from the same family, and
          follow a cereal with a legume. It does not predict yield, profit or a soil score.
        </p>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="planner" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="planner">Rotation plan</TabsTrigger>
            <TabsTrigger value="intercropping">Intercropping</TabsTrigger>
          </TabsList>

          <TabsContent value="planner" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fieldSize">Field Size (hectares)</Label>
                <Input
                  id="fieldSize"
                  type="number"
                  value={fieldSize}
                  onChange={(e) => setFieldSize(e.target.value)}
                  min="0.1"
                  step="0.1"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="soilType">Soil Type</Label>
                <select
                  id="soilType"
                  className="w-full p-2 border rounded"
                  value={soilType}
                  onChange={(e) => setSoilType(e.target.value)}
                >
                  <option value="sandy">Sandy</option>
                  <option value="loamy">Loamy</option>
                  <option value="clay">Clay</option>
                  <option value="alluvial">Alluvial</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="currentCrop">Current/Last Crop</Label>
                <select
                  id="currentCrop"
                  className="w-full p-2 border rounded"
                  value={currentCrop}
                  onChange={(e) => setCurrentCrop(e.target.value)}
                >
                  {Object.keys(CROP_FACTS).map((crop) => (
                    <option key={crop} value={crop}>
                      {crop.charAt(0).toUpperCase() + crop.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="planYears">Planning Period (years)</Label>
                <select
                  id="planYears"
                  className="w-full p-2 border rounded"
                  value={planYears}
                  onChange={(e) => setPlanYears(e.target.value)}
                >
                  <option value="2">2 Years</option>
                  <option value="3">3 Years</option>
                  <option value="4">4 Years</option>
                  <option value="5">5 Years</option>
                </select>
              </div>

              <div className="flex items-end">
                <Button onClick={buildPlan} className="w-full">
                  <Target className="h-4 w-4 mr-2" />
                  Build plan
                </Button>
              </div>
            </div>

            {plan ? (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  {fieldSize} ha of {soilType} soil, starting after {currentCrop}. Same plan every
                  time for the same inputs; nothing here is random.
                </p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Year</TableHead>
                      <TableHead>Season</TableHead>
                      <TableHead>Crop</TableHead>
                      <TableHead>Follows</TableHead>
                      <TableHead>Why</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {plan.map((row) => (
                      <TableRow key={`${row.year}-${row.season}`}>
                        <TableCell>{row.year}</TableCell>
                        <TableCell>{row.season}</TableCell>
                        <TableCell className="font-medium capitalize">{row.crop}</TableCell>
                        <TableCell className="capitalize text-muted-foreground">{row.previousCrop}</TableCell>
                        <TableCell className="text-muted-foreground">{row.reason}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="rounded-lg border p-4 text-sm text-muted-foreground space-y-2">
                  <p className="flex items-center gap-2 font-medium text-foreground">
                    <Info className="h-4 w-4" />
                    What this plan is not
                  </p>
                  <p>
                    It does not estimate yield, income, a soil-health score or a profitability index,
                    because the app holds no field records to compute any of those. Soil type and
                    field size are shown back to you; they do not change the rotation.
                  </p>
                  <p>
                    Before planting, check the plan against your own soil test and the local advisory
                    for your district.
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Choose the crop you grew last and press Build plan.
              </p>
            )}
          </TabsContent>

          <TabsContent value="intercropping" className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Pairings that are commonly grown together. Row ratios and the gain from them depend on
              your spacing, variety and district, so this page does not print a compatibility score or
              a yield increase.
            </p>
            <div className="space-y-3">
              {INTERCROPS.map((pair) => (
                <div key={`${pair.mainCrop}-${pair.companionCrop}`} className="rounded-lg border p-4">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">{pair.mainCrop}</Badge>
                    <span className="text-muted-foreground">with</span>
                    <Badge variant="outline" className="capitalize">{pair.companionCrop}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{pair.why}</p>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

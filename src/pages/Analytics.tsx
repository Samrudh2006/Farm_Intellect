import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Database, Users, Info, Wheat } from "lucide-react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { cropDiseases, getAllCropsWithDiseases, getCriticalDiseases, cropDiseasesMetadata } from "@/data/cropDiseases";
import { mandiPrices, mandiPricesMetadata } from "@/data/mandiPrices";
import { cropCalendarData, cropCalendarMetadata } from "@/data/cropCalendar";
import { recordedOn } from "@/lib/landingStats";

const Analytics = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useCurrentUser();

  const cropsCovered = getAllCropsWithDiseases().length;
  const criticalEntries = getCriticalDiseases().length;
  const mandiMarkets = new Set(
    mandiPrices.flatMap((entry) => entry.marketPrices.map((market) => `${market.market}|${market.state}`))
  ).size;
  const mandiCommodities = mandiPrices.length;
  const calendarEntries = cropCalendarData.length;

  const datasets = [
    {
      name: "Crop disease reference",
      rows: cropDiseases.length,
      detail: `${cropsCovered} crops, ${criticalEntries} marked critical`,
      recorded: recordedOn(cropDiseasesMetadata.lastUpdated),
    },
    {
      name: "Mandi prices",
      rows: mandiCommodities,
      detail: `${mandiMarkets} markets across the commodities`,
      recorded: recordedOn(mandiPricesMetadata.lastUpdated),
    },
    {
      name: "Crop calendar",
      rows: calendarEntries,
      detail: "Sowing, growing and harvest windows by crop",
      recorded: recordedOn(cropCalendarMetadata.lastUpdated),
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} onMenuClick={() => setSidebarOpen(!sidebarOpen)} />

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} userRole={user.role} />

      <main id="main-content" tabIndex={-1} className="md:ml-64 p-6">
        <div className="space-y-6">
          <div>
            <h2 className="text-3xl font-bold text-foreground">Analytics</h2>
            <p className="text-muted-foreground">
              What this deployment can count today, and what it cannot.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Farmer records"
              value={0}
              change={{ value: "No farmer records exist yet", trend: "neutral" as const }}
              icon={Users}
              variant="primary"
            />
            <StatCard
              title="Crops in the reference"
              value={cropsCovered}
              icon={Wheat}
              variant="earth"
            />
            <StatCard
              title="Disease entries"
              value={cropDiseases.length}
              icon={Database}
              variant="water"
            />
            <StatCard
              title="Mandi markets recorded"
              value={mandiMarkets}
              icon={Database}
              variant="harvest"
            />
          </div>

          <Tabs defaultValue="datasets" className="space-y-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="datasets">Datasets</TabsTrigger>
              <TabsTrigger value="not-computed">Not computed</TabsTrigger>
            </TabsList>

            <TabsContent value="datasets" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Database className="h-5 w-5 text-chakra" />
                    Datasets the app ships with
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Dataset</TableHead>
                        <TableHead className="text-right">Rows</TableHead>
                        <TableHead>Contents</TableHead>
                        <TableHead>Recorded</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {datasets.map((dataset) => (
                        <TableRow key={dataset.name}>
                          <TableCell className="font-medium">{dataset.name}</TableCell>
                          <TableCell className="text-right">{dataset.rows}</TableCell>
                          <TableCell className="text-muted-foreground">{dataset.detail}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {dataset.recorded ?? "Date not recorded"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <p className="mt-4 text-xs text-muted-foreground">
                    These counts are read from the files the app ships, at render time.
                  </p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="not-computed" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Info className="h-5 w-5 text-chakra" />
                    Nothing here is measured from farm records
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm text-muted-foreground">
                  <p>
                    The app stores no farm records, so it cannot count farmers, area under
                    cultivation, yield, revenue or a success rate. Those figures are not shown as
                    zero, because a zero would look like a measurement of an empty population rather
                    than an absence of data.
                  </p>
                  <p>The following are deliberately absent for that reason:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Farmer counts and month-over-month registration growth</li>
                    <li>Area under cultivation, by crop or by region</li>
                    <li>Yield and revenue, and any change against last season</li>
                    <li>Success rate and other outcome scores</li>
                    <li>Regional performance rankings</li>
                    <li>Market trend percentages and seasonal production forecasts</li>
                  </ul>
                  <p>
                    When farm records exist, this page can report them. Until then the datasets tab
                    is the honest answer to "what does the app know".
                  </p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default Analytics;

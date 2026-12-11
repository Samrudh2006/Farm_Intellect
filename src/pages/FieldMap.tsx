import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FieldHistoryTimeline } from "@/components/features/FieldHistoryTimeline";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { 
  Map,
  Layers,
  Satellite,
  Navigation,
  Zap,
  Droplets,
  Thermometer,
  Activity,
  Plus,
  Settings
} from "lucide-react";
import { ndviClassification, ndwiClassification, cropNDVIProfiles } from "@/data/satelliteData";
import { apiFetch } from "@/lib/api";
import { AddFieldDialog } from "@/components/farm/AddFieldDialog";
import { AddSensorDialog } from "@/components/farm/AddSensorDialog";
import { describeApiFailure } from "@/lib/apiErrorMessage";
import { useToast } from "@/hooks/use-toast";

interface Field {
  id: number;
  name: string;
  area: string;
  crop: string;
  coordinates: { lat: number; lng: number }[];
  sensors: { type: string; value: number; status: string }[];
  health: number;
  lastUpdated: string;
}

const sensorIcons = {
  soil_moisture: Droplets,
  temperature: Thermometer,
  ph: Activity,
  npk: Zap,
};

const sensorColors = {
  soil_moisture: "text-water",
  temperature: "text-harvest", 
  ph: "text-chakra",
  npk: "text-earth",
};

const statusColors = {
  optimal: "default",
  warning: "secondary",
  low: "destructive",
  high: "destructive",
};

const vegetationColorClasses: Record<string, string> = {
  "#1565C0": "bg-[#1565C0]",
  "#8D6E63": "bg-[#8D6E63]",
  "#F9A825": "bg-[#F9A825]",
  "#FDD835": "bg-[#FDD835]",
  "#8BC34A": "bg-[#8BC34A]",
  "#4CAF50": "bg-[#4CAF50]",
  "#2E7D32": "bg-[#2E7D32]",
  "#1B5E20": "bg-[#1B5E20]",
  "#BF360C": "bg-[#BF360C]",
  "#F57F17": "bg-[#F57F17]",
  "#66BB6A": "bg-[#66BB6A]",
  "#26A69A": "bg-[#26A69A]",
};

const FieldMap = () => {
  const { t } = useTranslation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedField, setSelectedField] = useState<number | null>(null);
  const [mapView, setMapView] = useState<"satellite" | "terrain">("satellite");
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const [fields, setFields] = useState<Field[]>([]);
  const [fieldsError, setFieldsError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [addFieldOpen, setAddFieldOpen] = useState(false);
  const [addSensorOpen, setAddSensorOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((key) => key + 1);

  const getHealthColor = (health: number) => {
    if (health < 0) return "text-muted-foreground";
    if (health >= 80) return "text-chakra";
    if (health >= 60) return "text-harvest";
    return "text-destructive";
  };

  useEffect(() => {
    const fetchFields = async () => {
      setLoading(true);
      try {
        const { fields: apiFields } = await apiFetch<{ fields: Field[] }>("/api/farm/fields");
        setFields(apiFields || []);
        if (!selectedField && apiFields?.length) {
          setSelectedField(apiFields[0].id);
        }
      } catch (error: any) {
        console.error("Failed to load fields:", error);
        setFieldsError(describeApiFailure(error, "Your fields list"));
        setFields([]);
      } finally {
        setLoading(false);
      }
    };
    fetchFields();
  }, [toast, selectedField, reloadKey]);

  return (
    <div className="min-h-screen bg-background">
      <Header 
        user={user}
        onMenuClick={() => setSidebarOpen(!sidebarOpen)}
      />
      
      <Sidebar 
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        userRole="farmer"
      />

      <main id="main-content" tabIndex={-1} className="md:ml-64 p-6">
        <div className="space-y-6">
          {/* Page Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-3xl font-bold text-foreground">{t('fieldmap.title')}</h1>
              <p className="text-muted-foreground">
                {t('fieldmap.subtitle')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button 
                variant={mapView === "satellite" ? "default" : "outline"}
                size="sm"
                onClick={() => setMapView("satellite")}
              >
                <Satellite className="h-4 w-4 mr-1" />
                {t('fieldmap.satellite')}
              </Button>
              <Button 
                variant={mapView === "terrain" ? "default" : "outline"}
                size="sm"
                onClick={() => setMapView("terrain")}
              >
                <Layers className="h-4 w-4 mr-1" />
                {t('fieldmap.terrain')}
              </Button>
              <Button variant="outline" size="sm" aria-label={t('fieldmap.mapSettings')}>
                <Settings className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Map and Field Details */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Interactive Map */}
            <div className="lg:col-span-2">
              <Card className="h-[600px] overflow-hidden flex flex-col">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2">
                    <Map className="h-5 w-5 text-chakra" />
                    {t('fieldmap.interactiveMap')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 p-0 relative min-h-[480px]">
                  {(() => {
                    const activeField = fields.find((f) => f.id === selectedField) || fields[0];
                    const centerLat = activeField?.coordinates[0]?.lat ?? 20.5937;
                    const centerLng = activeField?.coordinates[0]?.lng ?? 78.9629;

                    return (
                      <div className="w-full h-full min-h-[480px] relative z-10">
                        <link rel="stylesheet" href={`${import.meta.env.BASE_URL}vendor/leaflet/leaflet.css`} />
                        <iframe
                          key={`map-${selectedField}-${mapView}-${fields.length}`}
                          srcDoc={`
                            <!DOCTYPE html>
                            <html>
                            <head>
                              <link rel="stylesheet" href="${import.meta.env.BASE_URL}vendor/leaflet/leaflet.css" />
                              <script src="${import.meta.env.BASE_URL}vendor/leaflet/leaflet.js"></script>
                              <script src="${import.meta.env.BASE_URL}vendor/field-map-init.js"></script>
                              <style>
                                html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; }
                              </style>
                            </head>
                            <body>
                              <div id="map"></div>
                            </body>
                            </html>
                          `}
                          onLoad={(event) => {
                            const frameWindow = event.currentTarget.contentWindow as
                              | (Window & { __renderFieldMap?: (config: unknown) => void })
                              | null;
                            if (!frameWindow || typeof frameWindow.__renderFieldMap !== "function") return;
                            frameWindow.__renderFieldMap({
                              centerLat,
                              centerLng,
                              zoom: 17,
                              view: mapView,
                              selectedId: selectedField,
                              fields,
                            });
                          }}
                          className="w-full h-full border-0 absolute inset-0"
                          title={t('fieldmap.iframeTitle')}
                        />
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            </div>

            {/* Field Details Sidebar */}
            <div className="space-y-6">
              {/* Field Selector */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Navigation className="h-5 w-5 text-chakra" />
                    Field Selection
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {loading && <p className="text-sm text-muted-foreground">{t('fieldmap.loadingFields')}</p>}
                  {!loading && fields.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      {fieldsError ?? t('fieldmap.noFields')}
                    </p>
                  )}
                  {fields.map((field) => (
                    <Button
                      key={field.id}
                      variant={selectedField === field.id ? "default" : "outline"}
                      className="w-full justify-start h-auto p-3"
                      onClick={() => setSelectedField(field.id)}
                    >
                      <div className="text-left">
                        <div className="font-medium">{field.name}</div>
                        <div className="text-sm opacity-70">{field.crop} • {field.area}</div>
                      </div>
                    </Button>
                  ))}
                  <Button variant="outline" className="w-full" onClick={() => setAddFieldOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add New Field
                  </Button>
                </CardContent>
              </Card>

              {/* Selected Field Details */}
              {selectedField && (
                <Card>
                  <CardHeader>
                    <CardTitle>
                      {t('fieldmap.detailsSuffix', { name: fields.find(f => f.id === selectedField)?.name ?? '' })}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {(() => {
                      const field = fields.find(f => f.id === selectedField);
                      if (!field) return null;
                      
                      return (
                        <>
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">{t('fieldmap.crop')}</span>
                              <span className="font-medium">{field.crop}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">{t('fieldmap.area')}</span>
                              <span className="font-medium">{field.area}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">{t('fieldmap.healthScore')}</span>
                              <span className={`font-medium ${getHealthColor(field.health)}`}>
                                {field.health < 0 ? "Not measured" : `${field.health}%`}
                              </span>
                            </div>
                          </div>

                          <div className="space-y-3">
                            <h4 className="font-medium">{t('fieldmap.activeSensors')}</h4>
                            {(field.sensors ?? []).map((sensor, index) => {
                              const SensorIcon = sensorIcons[sensor.type as keyof typeof sensorIcons];
                              return (
                                <div key={index} className="flex items-center justify-between p-2 rounded-lg border">
                                  <div className="flex items-center gap-2">
                                    <SensorIcon className={`h-4 w-4 ${sensorColors[sensor.type as keyof typeof sensorColors]}`} />
                                    <span className="text-sm capitalize">
                                      {sensor.type.replace('_', ' ')}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium">{sensor.value}</span>
                                    <Badge variant={statusColors[sensor.status as keyof typeof statusColors] as any} className="text-xs">
                                      {sensor.status}
                                    </Badge>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="text-xs text-muted-foreground">
                            {t('fieldmap.lastUpdated')} {new Date(field.lastUpdated).toLocaleString()}
                          </div>

                          <div className="flex gap-2 pt-2">
                            <Button size="sm" className="flex-1">
                              {t('fieldmap.viewDetails')}
                            </Button>
                            <Button size="sm" variant="outline" aria-label={t('fieldmap.fieldSettings')}>
                              <Settings className="h-4 w-4" />
                            </Button>
                          </div>
                        </>
                      );
                    })()}
                  </CardContent>
                </Card>
              )}

              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>{t('fieldmap.quickActions')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button variant="outline" className="w-full justify-start" onClick={() => setAddSensorOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    {t('fieldmap.addSensor')}
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <Layers className="h-4 w-4 mr-2" />
                    {t('fieldmap.fieldBoundaries')}
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <Navigation className="h-4 w-4 mr-2" />
                    {t('fieldmap.gpsTracking')}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Satellite Vegetation Index Panel */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* NDVI Classification Reference */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Satellite className="h-5 w-5 text-chakra" />
                  {t('fieldmap.ndviReference')}
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  {t('fieldmap.ndviReferenceDesc')}
                </p>
              </CardHeader>
              <CardContent className="space-y-1">
                {ndviClassification.map((range, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1 min-w-0">
                    <div
                      className={`h-3 w-3 flex-shrink-0 rounded-sm ${vegetationColorClasses[range.color] ?? "bg-muted"}`}
                    />
                    <span className="text-xs font-mono w-24 shrink-0">
                      {range.min.toFixed(2)} – {range.max.toFixed(2)}
                    </span>
                    <span className="text-xs font-medium w-28 shrink-0 sm:w-36">{range.category}</span>
                    <span className="text-xs text-muted-foreground min-w-0 flex-1 break-words">{range.cropCondition}</span>
                  </div>
                ))}
                <div className="mt-3 pt-3 border-t">
                  <p className="text-xs font-medium text-muted-foreground mb-2">{t('fieldmap.ndwiLevels')}</p>
                  {ndwiClassification.map((range, i) => (
                    <div key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-0.5 min-w-0">
                      <div
                        className={`h-3 w-3 flex-shrink-0 rounded-sm ${vegetationColorClasses[range.color] ?? "bg-muted"}`}
                      />
                      <span className="text-xs font-mono w-24 shrink-0">
                        {range.min.toFixed(2)} – {range.max.toFixed(2)}
                      </span>
                      <span className="text-xs text-muted-foreground min-w-0 flex-1 break-words">{range.cropCondition}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Crop NDVI Stage Profile */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-chakra" />
                  {t('fieldmap.ndviProfile')}
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  {selectedField
                    ? `${fields.find(f => f.id === selectedField)?.crop} — expected NDVI range per growth stage`
                    : "Select a field above to view crop-specific NDVI thresholds"}
                </p>
              </CardHeader>
              <CardContent>
                {selectedField ? (() => {
                  const field = fields.find(f => f.id === selectedField);
                  const lastWord = field?.crop.split(" ").pop() ?? "";
                  const firstWord = field?.crop.split(" ")[0] ?? "";
                  const profile = cropNDVIProfiles.find(p =>
                    p.crop.toLowerCase().includes(lastWord.toLowerCase()) ||
                    p.crop.toLowerCase().includes(firstWord.toLowerCase())
                  );
                  if (!profile) return (
                    <p className="text-sm text-muted-foreground py-4 text-center">
                      No NDVI profile for &ldquo;{field?.crop}&rdquo;.<br />
                      Available: Rice, Wheat, Cotton, Maize, Soybean, Sugarcane, Potato.
                    </p>
                  );
                  return (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left py-1.5 font-semibold">{t('fieldmap.stage')}</th>
                            <th className="text-left py-1.5 font-semibold">DAS</th>
                            <th className="text-center py-1.5 font-semibold">Min</th>
                            <th className="text-center py-1.5 font-semibold text-green-700">{t('fieldmap.optimal')}</th>
                            <th className="text-center py-1.5 font-semibold">Max</th>
                          </tr>
                        </thead>
                        <tbody>
                          {profile.stages.map((stage, i) => (
                            <tr key={i} className="border-b border-muted/50 hover:bg-muted/30">
                              <td className="py-1.5 font-medium pr-2">{stage.name.split("(")[0].trim()}</td>
                              <td className="py-1.5 text-muted-foreground">{stage.das}</td>
                              <td className="py-1.5 text-center">{stage.ndvi.min.toFixed(2)}</td>
                              <td className="py-1.5 text-center font-bold text-green-700">{stage.ndvi.optimal.toFixed(2)}</td>
                              <td className="py-1.5 text-center">{stage.ndvi.max.toFixed(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <p className="text-xs text-muted-foreground mt-3">
                        Source: NRSC Bhuvan crop monitoring · FAO ASIS · ICAR remote sensing studies
                      </p>
                    </div>
                  );
                })() : (
                  <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
                    <Satellite className="h-10 w-10 mb-3 opacity-30" />
                    <p className="text-sm">{t('fieldmap.selectFieldForNdvi')}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <FieldHistoryTimeline
            fields={fields.map((field) => ({
              id: field.id,
              name: field.name,
              crop: field.crop,
              area: field.area,
              health: field.health,
            }))}
            selectedField={selectedField}
          />
        </div>
      </main>
      <AddFieldDialog open={addFieldOpen} onOpenChange={setAddFieldOpen} onCreated={reload} />
      <AddSensorDialog
        open={addSensorOpen}
        onOpenChange={setAddSensorOpen}
        fields={fields.map((field) => ({ id: String(field.id), name: field.name }))}
        onCreated={reload}
      />
    </div>
  );
};

export default FieldMap;

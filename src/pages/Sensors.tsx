import { useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  Activity, 
  Wifi,
  WifiOff,
  Battery,
  Thermometer,
  Droplets,
  Zap,
  AlertTriangle,
  Settings,
  Plus,
  MapPin
} from "lucide-react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { apiFetch } from "@/lib/api";
import { AddSensorDialog } from "@/components/farm/AddSensorDialog";
import { describeApiFailure } from "@/lib/apiErrorMessage";
import { useToast } from "@/hooks/use-toast";

interface Sensor {
  id: number;
  name: string;
  type: string;
  location: string;
  status: string;
  battery: number;
  lastReading: string;
  value: number;
  unit: string;
  optimal?: { min: number; max: number } | null;
  coordinates: { lat: number; lng: number };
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

const Sensors = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [sensorsError, setSensorsError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [addSensorOpen, setAddSensorOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [fieldOptions, setFieldOptions] = useState<{ id: string; name: string }[]>([]);
  const reload = () => setReloadKey((key) => key + 1);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "online": return "text-chakra";
      case "warning": return "text-harvest";
      case "offline": return "text-destructive";
      default: return "text-muted-foreground";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "online": return "default";
      case "warning": return "secondary";
      case "offline": return "destructive";
      default: return "outline";
    }
  };

  const getBatteryColor = (battery: number) => {
    if (battery > 50) return "text-chakra";
    if (battery > 20) return "text-harvest";
    return "text-destructive";
  };

  // The API does not always send an optimal range, and a sensor without one
  // used to crash the whole page on optimal.min.
  const isValueOptimal = (value: number, optimal?: { min: number; max: number } | null) => {
    if (!optimal) return null;
    return value >= optimal.min && value <= optimal.max;
  };

  const getValueStatus = (value: number, optimal?: { min: number; max: number } | null) => {
    if (!optimal) return "No range set";
    if (value < optimal.min) return "Low";
    if (value > optimal.max) return "High";
    return "Optimal";
  };

  useEffect(() => {
    const fetchSensors = async () => {
      setLoading(true);
      try {
        const { sensors: apiSensors } = await apiFetch<{ sensors: Sensor[] }>("/api/farm/sensors");
        setSensors(apiSensors || []);
      } catch (error: any) {
        console.error("Failed to load sensors:", error);
        setSensorsError(describeApiFailure(error, "Your sensor list"));
        setSensors([]);
      } finally {
        setLoading(false);
      }
    };
    fetchSensors();
  }, [toast, reloadKey]);

  useEffect(() => {
    const loadFieldOptions = async () => {
      try {
        const { fields: apiFields } = await apiFetch<{ fields: { id: string; name: string }[] }>("/api/farm/fields");
        setFieldOptions((apiFields || []).map((field) => ({ id: String(field.id), name: field.name })));
      } catch {
        setFieldOptions([]);
      }
    };
    void loadFieldOptions();
  }, [reloadKey]);

  const filteredSensors = filterStatus === "all"
    ? sensors
    : sensors.filter(sensor => sensor.status === filterStatus);

  const onlineSensors = sensors.filter(s => s.status === "online").length;
  const offlineSensors = sensors.filter(s => s.status === "offline").length;
  const warningSensors = sensors.filter(s => s.status === "warning").length;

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
          {/* Page Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Sensor Network</h1>
              <p className="text-muted-foreground">
                Monitor soil conditions and environmental parameters across your fields
              </p>
            </div>
            <Button onClick={() => setAddSensorOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Sensor
            </Button>
          </div>

          {/* Status Overview */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm text-muted-foreground">Total Sensors</p>
                  <p className="text-2xl font-bold">{sensors.length}</p>
                </div>
                <Activity className="h-8 w-8 text-chakra" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm text-muted-foreground">Online</p>
                  <p className="text-2xl font-bold text-foreground">{onlineSensors}</p>
                </div>
                <Wifi className="h-8 w-8 text-chakra" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm text-muted-foreground">Warning</p>
                  <p className="text-2xl font-bold text-harvest">{warningSensors}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-harvest" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm text-muted-foreground">Offline</p>
                  <p className="text-2xl font-bold text-destructive">{offlineSensors}</p>
                </div>
                <WifiOff className="h-8 w-8 text-destructive" />
              </CardContent>
            </Card>
          </div>

          {/* Filter Tabs */}
          <div className="flex gap-2 border-b">
            {[
              { key: "all", label: "All Sensors" },
              { key: "online", label: "Online" },
              { key: "warning", label: "Warning" },
              { key: "offline", label: "Offline" }
            ].map((tab) => (
              <Button
                key={tab.key}
                variant={filterStatus === tab.key ? "default" : "ghost"}
                size="sm"
                onClick={() => setFilterStatus(tab.key)}
                className="mb-2"
              >
                {tab.label}
              </Button>
            ))}
          </div>

          {/* Sensors Grid */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {loading ? (
              <Card className="md:col-span-2 lg:col-span-3">
                <CardContent className="p-6 text-center text-muted-foreground">
                  Loading sensor data...
                </CardContent>
              </Card>
            ) : filteredSensors.map((sensor) => {
              const SensorIcon = sensorIcons[sensor.type as keyof typeof sensorIcons];
              const isOptimal = isValueOptimal(sensor.value, sensor.optimal);
              const valueStatus = getValueStatus(sensor.value, sensor.optimal);
              
              return (
                <Card key={sensor.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <SensorIcon className={`h-5 w-5 ${sensorColors[sensor.type as keyof typeof sensorColors]}`} />
                        <div>
                          <CardTitle className="text-base">{sensor.name}</CardTitle>
                          <CardDescription className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {sensor.location}
                          </CardDescription>
                        </div>
                      </div>
                      <Badge variant={getStatusBadge(sensor.status) as any}>
                        {sensor.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Current Reading */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Current Reading</span>
                        <Badge variant={isOptimal === null ? "outline" : isOptimal ? "default" : "destructive"}>
                          {valueStatus}
                        </Badge>
                      </div>
                      <div className="text-2xl font-bold">
                        {sensor.value} {sensor.unit}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {sensor.optimal
                          ? `Optimal: ${sensor.optimal.min} - ${sensor.optimal.max} ${sensor.unit}`
                          : "No optimal range set for this sensor"}
                      </div>
                    </div>

                    {/* Battery Status */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <span className="flex items-center gap-1">
                          <Battery className="h-4 w-4" />
                          Battery
                        </span>
                        <span className={`font-medium ${getBatteryColor(sensor.battery)}`}>
                          {sensor.battery}%
                        </span>
                      </div>
                      <Progress value={sensor.battery} className="h-2" />
                    </div>

                    {/* Last Reading */}
                    <div className="text-xs text-muted-foreground">
                      Last reading: {new Date(sensor.lastReading).toLocaleString()}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-2">
                      <Button variant="outline" size="sm" className="flex-1">
                        View History
                      </Button>
                      <Button variant="outline" size="sm">
                        <Settings className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filteredSensors.length === 0 && (
            <div className="text-center py-12">
              <Activity className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No sensors found</h3>
              <p className="text-muted-foreground">
                {filterStatus === "all"
                  ? (sensorsError ?? "No sensors are currently deployed")
                  : `No sensors with ${filterStatus} status`
                }
              </p>
            </div>
          )}
        </div>
      </main>
      <AddSensorDialog
        open={addSensorOpen}
        onOpenChange={setAddSensorOpen}
        fields={fieldOptions}
        onCreated={reload}
      />
    </div>
  );
};

export default Sensors;

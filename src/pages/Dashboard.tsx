import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { StatCard } from "@/components/ui/stat-card";
import { WeatherWidget } from "@/components/dashboard/WeatherWidget";
import { CropStatusWidget } from "@/components/dashboard/CropStatusWidget";
import { AIRecommendations } from "@/components/dashboard/AIRecommendations";
import { SmartInsights } from "@/components/dashboard/SmartInsights";
import { TiltCard } from "@/components/ui/tilt-card";
import { ScrollReveal } from "@/components/home/ScrollReveal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cropsData, getSeasonalCrops } from "@/data/cropsData";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useDashboardData } from "@/hooks/useDashboardData";
import { 
  Wheat, 
  TrendingUp, 
  Users, 
  DollarSign,
  Activity,
  Calendar,
  Brain,
  MapPin,
  Droplets,
  Thermometer,
  AlertTriangle,
  CheckCircle,
  Clock,
  Leaf,
  Sun,
  CloudRain,
  Target,
  Zap,
  Bell
} from "lucide-react";


const unitLabel = (unit?: string) => {
  const value = (unit || "kg").trim();
  return value === "1kg" ? "kg" : value;
};

const Dashboard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  const { user } = useCurrentUser();
  const { cropPlans, tasks, fieldEvents, loading: dataLoading, error: dataError } = useDashboardData();

  const growingCrops = cropPlans.filter((plan) => plan.status === "growing");
  const totalAreaAcres = cropPlans.reduce((sum, plan) => sum + (plan.area_acres ?? 0), 0);
  const pendingTasks = tasks.filter((task) => task.status === "pending");
  const notConnected = Boolean(dataError) && !dataLoading;

  const stats = [
    {
      title: "Active Crops",
      value: notConnected ? "n/a" : String(growingCrops.length),
      change: {
        value: notConnected ? "Not connected" : `${cropPlans.length} crop plan${cropPlans.length === 1 ? "" : "s"} on record`,
        trend: "neutral" as const,
      },
      icon: Wheat,
      variant: "primary" as const,
    },
    {
      title: "Total Area",
      value: notConnected ? "n/a" : `${totalAreaAcres.toFixed(1)} ac`,
      change: {
        value: notConnected ? "Not connected" : "From your crop plans",
        trend: "neutral" as const,
      },
      icon: MapPin,
      variant: "earth" as const,
    },
    {
      title: "Pending Tasks",
      value: notConnected ? "n/a" : String(pendingTasks.length),
      change: {
        value: notConnected ? "Not connected" : pendingTasks.length ? "Due soonest first" : "Nothing pending",
        trend: "neutral" as const,
      },
      icon: Clock,
      variant: "harvest" as const,
    },
    {
      title: "Field Updates",
      value: notConnected ? "n/a" : String(fieldEvents.length),
      change: {
        value: notConnected ? "Not connected" : "Recent field events",
        trend: "neutral" as const,
      },
      icon: Activity,
      variant: "water" as const,
    },
  ];

  const month = new Date().getMonth() + 1;
  const currentSeason = month >= 6 && month <= 10 ? "kharif" : month >= 11 || month <= 3 ? "rabi" : "zaid";
  const seasonalCrops = getSeasonalCrops(currentSeason);

  // Alerts are only shown when a real source produces them; nothing is invented here.
  const farmAlerts: { type: string; message: string; time: string }[] = [];

  const taskList = pendingTasks.slice(0, 5).map((task) => ({
    id: task.id,
    task: task.title,
    crop: task.description || "Farm task",
    priority: task.priority || "medium",
    due: task.due_date
      ? new Date(task.due_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
      : "No due date",
  }));

  const [marketPrices, setMarketPrices] = useState<any[]>([]);

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const state = (user.location || "").split(",").pop()?.trim() || "";
        if (!state) return;
        const { data, error } = await supabase.functions.invoke("market-prices", {
          body: { state }
        });
        if (error) throw error;
        if (data && data.prices && data.prices.length > 0) {
          setMarketPrices(
            data.prices.slice(0, 5).map((p: any) => ({
              crop: p.crop,
              market: p.state,
              price: p.retailPricePerKg != null ? `₹${p.retailPricePerKg}/${unitLabel(p.unit)}` : "Not published",
              change: "Retail price",
              trend: "neutral",
            }))
          );
        }
      } catch (err) {
        console.error("Failed to fetch market prices:", err);
      }
    };
    fetchPrices();
  }, []);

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
          <div>
            <h2 className="text-3xl font-bold text-foreground">Dashboard</h2>
            <p className="text-muted-foreground">
              Welcome back, {user.name}. Here's what's happening on your farm today.
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat, index) => (
              <ScrollReveal key={index} delay={index * 0.1}>
                <TiltCard>
                  <StatCard {...stat} />
                </TiltCard>
              </ScrollReveal>
            ))}
          </div>

          {/* Farmer-Specific Dashboard Content */}
          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="crops">Crops</TabsTrigger>
              <TabsTrigger value="tasks">Tasks</TabsTrigger>
              <TabsTrigger value="market">Market</TabsTrigger>
              <TabsTrigger value="insights">Insights</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              {/* AI Smart Insights */}
              <SmartInsights />
              
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-6">
                  <CropStatusWidget />
                  
                  {/* Farm Alerts */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Bell className="h-5 w-5 text-chakra" />
                        Farm Alerts
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {farmAlerts.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                          {notConnected
                            ? "Alerts need the farm database, which is not connected on this deployment."
                            : "No alerts right now. Weather warnings and sensor readings that need action appear here."}
                        </p>
                      )}
                      {farmAlerts.map((alert, index) => (
                        <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-accent/50">
                          {alert.type === 'warning' && <AlertTriangle className="h-4 w-4 text-harvest mt-0.5" />}
                          {alert.type === 'info' && <Bell className="h-4 w-4 text-chakra mt-0.5" />}
                          {alert.type === 'success' && <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />}
                          <div className="flex-1">
                            <p className="text-sm">{alert.message}</p>
                            <p className="text-xs text-muted-foreground">{alert.time}</p>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>
                
                <div className="space-y-6">
                  <WeatherWidget />
                  
                  {/* Quick Actions */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Quick Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <Button variant="outline" className="w-full justify-start" asChild>
                        <Link to="/crops">
                          <Wheat className="h-4 w-4 mr-2" />
                          Add New Crop
                        </Link>
                      </Button>
                      <Button variant="outline" className="w-full justify-start" asChild>
                        <Link to="/sensors">
                          <Activity className="h-4 w-4 mr-2" />
                          Monitor Sensors
                        </Link>
                      </Button>
                      <Button variant="outline" className="w-full justify-start" asChild>
                        <Link to="/ai-advisory">
                          <Brain className="h-4 w-4 mr-2" />
                          AI Advisory
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="crops" className="space-y-6">
              <div className="grid gap-6">
                {/* Current Season Crops */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Leaf className="h-5 w-5 text-chakra" />
                      Current Season Crops ({currentSeason.charAt(0).toUpperCase() + currentSeason.slice(1)})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {seasonalCrops.slice(0, 6).map((crop) => (
                        <div key={crop.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                          <img src={crop.image} alt={crop.name} className="w-full h-32 object-cover rounded-md mb-3" />
                          <h4 className="font-semibold">{crop.name}</h4>
                          <p className="text-sm text-muted-foreground">{crop.hindi}</p>
                          <div className="flex items-center justify-between mt-2">
                            <Badge variant="outline">{crop.difficulty}</Badge>
                            <span className="text-sm font-medium text-chakra">{crop.marketPrice.split('/')[0]}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="tasks" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-chakra" />
                    Today's Tasks
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {taskList.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      {notConnected
                        ? "Tasks need the farm database, which is not connected on this deployment."
                        : "No pending tasks. Add one from the farm tasks page and it shows up here."}
                    </p>
                  )}
                  {taskList.map((task) => (
                    <div key={task.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="h-4 w-4 text-muted-foreground cursor-pointer hover:text-chakra" />
                        <div>
                          <p className="font-medium">{task.task}</p>
                          <p className="text-sm text-muted-foreground">{task.crop}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={task.priority === 'high' ? 'destructive' : task.priority === 'medium' ? 'secondary' : 'outline'}>
                          {task.priority}
                        </Badge>
                        <span className="text-sm text-muted-foreground">{task.due}</span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="market" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-chakra" />
                    Market Prices
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {marketPrices.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      {user.location
                        ? "Retail vegetable prices could not be loaded right now. Refresh in a moment to try again."
                        : "Add your state in your profile to see retail vegetable prices for your area."}
                    </p>
                  )}
                  {marketPrices.map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{item.crop}</p>
                        <p className="text-lg font-bold text-chakra">{item.price}</p>
                        {item.market && <p className="text-xs text-muted-foreground">{item.market}</p>}
                      </div>
                      <div className="text-right">
                        <Badge variant={item.trend === 'up' ? 'default' : 'destructive'}>
                          {item.change}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="insights" className="space-y-6">
              <AIRecommendations />
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
import { useCallback, useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { SeasonalCropGuide } from "@/components/crops/SeasonalCropGuide";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLanguage } from "@/contexts/LanguageContext";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useAuth } from "@/contexts/AuthContext";
import { hasSupabaseEnv, supabase } from "@/integrations/supabase/client";
import { daysToHarvest, formatArea, formatStoredDate, type CropPlanRow } from "@/lib/cropPlan";
import {
  Wheat,
  Plus,
  Search,
  Calendar,
  MapPin,
  TrendingUp,
  Loader2,
} from "lucide-react";

const SEASONS = ["Kharif", "Rabi", "Zaid"];

const emptyForm = {
  crop_name: "",
  season: "Rabi",
  area_acres: "",
  sowing_date: "",
  expected_harvest: "",
  notes: "",
};

const Crops = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const { t } = useLanguage();
  const { user } = useCurrentUser();
  const { user: authUser } = useAuth();

  const [crops, setCrops] = useState<CropPlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const loadCrops = useCallback(async () => {
    if (!authUser?.id) {
      setCrops([]);
      setLoading(false);
      setLoadError(null);
      return;
    }
    if (!hasSupabaseEnv) {
      setCrops([]);
      setLoading(false);
      setLoadError("Crop records are not connected on this deployment, so nothing can be shown or saved.");
      return;
    }
    setLoading(true);
    setLoadError(null);
    const { data, error } = await supabase
      .from("crop_plans")
      .select("id, crop_name, season, sowing_date, expected_harvest, area_acres, status, notes")
      .eq("user_id", authUser.id)
      .order("created_at", { ascending: false });
    if (error) {
      setCrops([]);
      setLoadError(`Your crops could not be loaded: ${error.message}`);
    } else {
      setCrops((data || []) as CropPlanRow[]);
    }
    setLoading(false);
  }, [authUser?.id]);

  useEffect(() => {
    void loadCrops();
  }, [loadCrops]);

  const statuses = useMemo(
    () => Array.from(new Set(crops.map((c) => (c.status || "planned").toLowerCase()))),
    [crops]
  );

  const filteredCrops = crops.filter((crop) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      crop.crop_name.toLowerCase().includes(term) || crop.season.toLowerCase().includes(term);
    const status = (crop.status || "planned").toLowerCase();
    return matchesSearch && (filterStatus === "all" || status === filterStatus);
  });

  const saveCrop = async () => {
    if (!form.crop_name.trim()) {
      setFormError("Enter the crop name");
      return;
    }
    if (!authUser?.id || !hasSupabaseEnv) {
      setFormError("Crop records are not connected on this deployment, so this cannot be saved.");
      return;
    }
    const acres = form.area_acres.trim() ? Number(form.area_acres) : null;
    if (acres !== null && (!Number.isFinite(acres) || acres <= 0)) {
      setFormError("Area must be a number of acres greater than zero");
      return;
    }
    setSaving(true);
    setFormError("");
    const { error } = await supabase.from("crop_plans").insert({
      user_id: authUser.id,
      crop_name: form.crop_name.trim(),
      season: form.season,
      area_acres: acres,
      sowing_date: form.sowing_date || null,
      expected_harvest: form.expected_harvest || null,
      notes: form.notes.trim() || null,
    });
    setSaving(false);
    if (error) {
      setFormError(`Could not save the crop: ${error.message}`);
      return;
    }
    setForm(emptyForm);
    setAddOpen(false);
    await loadCrops();
  };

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
        <div className="space-y-6 animate-fade-in">
          {/* Page Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">{t('crops.title')}</h1>
              <p className="text-muted-foreground">
                {t('crops.subtitle')}
              </p>
            </div>
            <Button className="tricolor-shimmer hover:animate-shimmer" onClick={() => { setFormError(""); setAddOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" />
              {t('crops.add_new')}
            </Button>
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('crops.search')}
                aria-label={t('crops.search')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder={t('crops.filter_status')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('crops.all_status')}</SelectItem>
                {statuses.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Enhanced Crops Section with Tabs */}
          <Tabs defaultValue="my-crops" className="space-y-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="my-crops">{t('crops.my_crops_tab')}</TabsTrigger>
              <TabsTrigger value="crop-guide">{t('crops.crop_guide_tab')}</TabsTrigger>
            </TabsList>

            <TabsContent value="my-crops" className="space-y-6">
              {loading ? (
                <div className="flex items-center gap-2 text-muted-foreground py-12 justify-center">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading your crops
                </div>
              ) : loadError ? (
                <Card>
                  <CardContent className="py-10 text-center space-y-3">
                    <p className="text-sm text-destructive">{loadError}</p>
                    <Button variant="outline" size="sm" onClick={() => void loadCrops()}>Try again</Button>
                  </CardContent>
                </Card>
              ) : (
                <>
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {filteredCrops.map((crop, index) => {
                      const status = (crop.status || "planned").toLowerCase();
                      const harvestIn = daysToHarvest(crop.expected_harvest);
                      const planted = formatStoredDate(crop.sowing_date);
                      const harvest = formatStoredDate(crop.expected_harvest);
                      return (
                        <Card
                          key={crop.id}
                          className="tricolor-card transition-all duration-300 hover:shadow-lg"
                          style={{ animationDelay: `${index * 100}ms` }}
                        >
                          <CardHeader>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Wheat className="h-5 w-5 text-chakra" />
                                <CardTitle className="text-lg">{crop.crop_name}</CardTitle>
                              </div>
                              <Badge variant={status === "harvested" ? "secondary" : status === "failed" ? "destructive" : "default"}>
                                {status.charAt(0).toUpperCase() + status.slice(1)}
                              </Badge>
                            </div>
                            <CardDescription>{crop.season} season</CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2 text-sm">
                                <MapPin className="h-4 w-4 text-muted-foreground" />
                                <span>{formatArea(crop.area_acres)}</span>
                              </div>
                              <div className="flex items-center gap-2 text-sm">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                <span>{t('crops.planted')}: {planted ?? "Not recorded"}</span>
                              </div>
                              <div className="flex items-center gap-2 text-sm">
                                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                                <span>{t('crops.harvest')}: {harvest ?? "Not recorded"}</span>
                              </div>
                              {harvestIn !== null && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <TrendingUp className="h-4 w-4" />
                                  <span>{harvestIn} days to harvest</span>
                                </div>
                              )}
                            </div>
                            {crop.notes && (
                              <p className="text-sm text-muted-foreground line-clamp-3">{crop.notes}</p>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  {filteredCrops.length === 0 && (
                    <div className="text-center py-12 animate-fade-in">
                      <Wheat className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium">
                        {crops.length === 0 ? "No crops recorded yet" : t('crops.no_crops')}
                      </h3>
                      <p className="text-muted-foreground">
                        {crops.length === 0
                          ? "Add a crop to see it here. Nothing is shown until you record one."
                          : t('crops.adjust_filters')}
                      </p>
                    </div>
                  )}
                </>
              )}
            </TabsContent>

            <TabsContent value="crop-guide">
              <SeasonalCropGuide />
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add a crop</DialogTitle>
            <DialogDescription>Saved to your account. Only the fields you fill in are stored.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="crop_name">Crop name</Label>
              <Input
                id="crop_name"
                value={form.crop_name}
                onChange={(e) => setForm({ ...form, crop_name: e.target.value })}
                placeholder="Wheat"
                aria-invalid={!!formError && !form.crop_name.trim()}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Season</Label>
                <Select value={form.season} onValueChange={(v) => setForm({ ...form, season: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SEASONS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="area">Area (acres)</Label>
                <Input
                  id="area"
                  inputMode="decimal"
                  value={form.area_acres}
                  onChange={(e) => setForm({ ...form, area_acres: e.target.value.replace(/[^\d.]/g, "") })}
                  placeholder="2.5"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sowing">Sowing date</Label>
                <Input id="sowing" type="date" value={form.sowing_date} onChange={(e) => setForm({ ...form, sowing_date: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="harvest">Expected harvest</Label>
                <Input id="harvest" type="date" value={form.expected_harvest} onChange={(e) => setForm({ ...form, expected_harvest: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes</Label>
              <Input id="notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional" />
            </div>
            {formError && (
              <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                {formError}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={() => void saveCrop()} disabled={saving}>
              {saving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving</> : "Save crop"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Crops;

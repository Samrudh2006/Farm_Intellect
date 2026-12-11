import { useState, useCallback, useMemo } from "react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Upload,
  Camera,
  Scan,
  Brain,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  Wheat,
  Activity,
  FileImage,
  X
} from "lucide-react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import { cropDiseases, cropDiseasesMetadata, getAllCropsWithDiseases, getCriticalDiseases } from "@/data/cropDiseases";
import { recordedOn } from "@/lib/landingStats";

interface ScanMedicine {
  name: string;
  dosage: string;
  type: string;
}

interface RelatedPest {
  name: string;
  damage: string;
}

interface ScanResult {
  disease: string;
  hindiName?: string;
  scientificName?: string;
  confidence: number;
  severity: string;
  category: string;
  yieldLoss?: string;
  description: string;
  affectedParts: string[];
  treatment: {
    immediate?: string;
    followup?: string;
    prevention?: string;
  };
  medicines: ScanMedicine[];
  organic: string[];
  prevention: string[];
  relatedPests: RelatedPest[];
}

const AICropScanner = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanResults, setScanResults] = useState<ScanResult | null>(null);
  const [cropType, setCropType] = useState("");
  const { toast } = useToast();
  const { user } = useCurrentUser();

  // Counts of the disease reference this scanner matches against. They are
  // computed from the stored dataset, not scan statistics: this app does not
  // record a scan history or a measured accuracy.
  const referenceStats = {
    entries: cropDiseases.length,
    crops: getAllCropsWithDiseases().length,
    critical: getCriticalDiseases().length,
  };

  const handleImageSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select an image smaller than 5MB",
          variant: "destructive"
        });
        return;
      }

      setSelectedImage(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  }, [toast]);

  const handleScan = async () => {
    if (!selectedImage || !cropType) {
      toast({
        title: "Missing information",
        description: "Please select an image and specify crop type",
        variant: "destructive"
      });
      return;
    }

    setScanning(true);
    setScanError(null);
    try {
      const formData = new FormData();
      formData.append("image", selectedImage);
      formData.append("cropType", cropType);

      const { detection } = await apiFetch<{ detection: {
        disease: string;
        confidence: number;
        severity: string;
        category: string;
        description: string;
        symptomsDetected?: string[];
        treatment?: { chemical?: string[]; organic?: string[]; cultural?: string[] };
        prevention?: string[];
        yieldLossEstimate?: string;
        urgency?: string;
        alternativeDiagnoses?: Array<{ disease: string; confidence: number }>;
      } }>("/api/ai/detect-disease", {
        method: "POST",
        body: formData,
      });

      const chemicalTreatments = detection.treatment?.chemical ?? [];
      const organicTreatments = detection.treatment?.organic ?? [];
      const culturalTreatments = detection.treatment?.cultural ?? [];

      const scanResult: ScanResult = {
        disease: detection.disease,
        confidence: detection.confidence,
        severity: detection.severity,
        category: detection.category,
        yieldLoss: detection.yieldLossEstimate,
        description: detection.description,
        affectedParts: detection.symptomsDetected || [],
        treatment: {
          immediate: chemicalTreatments[0] || organicTreatments[0],
          followup: chemicalTreatments[1] || culturalTreatments[0],
          prevention: (detection.prevention || [])[0] || culturalTreatments[0],
        },
        medicines: chemicalTreatments.slice(0, 3).map((item) => {
          const parts = item.split("@");
          return {
            name: parts[0].trim(),
            dosage: parts[1]?.trim() || "As directed",
            type: detection.category === "fungal" ? "Fungicide" : detection.category === "bacterial" ? "Bactericide" : "Pesticide",
          };
        }),
        organic: organicTreatments.slice(0, 2),
        prevention: detection.prevention || [],
        relatedPests: (detection.alternativeDiagnoses || []).map((alt) => ({
          name: alt.disease,
          damage: `Alternate diagnosis (${alt.confidence}% confidence)`,
        })),
      };

      setScanResults(scanResult);
      toast({
        title: "Scan completed",
        description: `${scanResult.disease} detected with ${scanResult.confidence}% confidence`,
      });
    } catch (err: any) {
      // Name what is actually wrong. A 5xx, a 404 or a failed connection means the
      // analysis service is not answering on this deployment, not that the farmer's
      // photo was bad, and nothing was analysed.
      const status = typeof err?.status === "number" ? err.status : undefined;
      const unavailable = status === undefined || status === 0 || status === 404 || status >= 500;
      const message = unavailable
        ? "Disease detection is unavailable on this deployment: the service that analyses the photo is not answering, so nothing was analysed and your photo was not processed."
        : err?.message || "The photo could not be analysed.";
      setScanError(message);
      toast({
        title: "Scan failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setScanning(false);
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    setPreviewUrl(null);
    setScanResults(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header 
        user={{ name: user.name, role: "farmer" }}
        onMenuClick={() => setSidebarOpen(!sidebarOpen)}
      />
      
      <Sidebar 
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        userRole="farmer"
      />

      <main className="md:ml-64 p-6">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold text-foreground flex items-center gap-2">
                <Brain className="h-8 w-8 text-primary" />
                AI Crop Disease Scanner
              </h2>
              <p className="text-muted-foreground">
                Image-based disease detection with local ML-style ranking, treatment guidance, and pest watch recommendations
              </p>
            </div>
            <Badge variant="outline" className="text-sm">
              Local ML triage
            </Badge>
          </div>

          {/* What the scanner matches against */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Disease entries</CardTitle>
                <Scan className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{referenceStats.entries}</div>
                <p className="text-xs text-muted-foreground">
                  In the stored reference, recorded {recordedOn(cropDiseasesMetadata.lastUpdated)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Crops covered</CardTitle>
                <Wheat className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{referenceStats.crops}</div>
                <p className="text-xs text-muted-foreground">
                  Crops with at least one entry
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Critical severity</CardTitle>
                <AlertTriangle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{referenceStats.critical}</div>
                <p className="text-xs text-muted-foreground">
                  Entries marked critical in the reference
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Scanner Interface */}
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Camera className="h-5 w-5" />
                    Disease Scanner
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label htmlFor="crop-type">Crop Type</Label>
                      <Input
                        id="crop-type"
                        placeholder="e.g. Wheat, Rice, Cotton"
                        value={cropType}
                        onChange={(e) => setCropType(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="image-upload">Upload Crop Image</Label>
                      <div className="relative">
                        <Input
                          id="image-upload"
                          type="file"
                          accept="image/*"
                          onChange={handleImageSelect}
                          className="hidden"
                        />
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => document.getElementById('image-upload')?.click()}
                        >
                          <Upload className="h-4 w-4 mr-2" />
                          Select Image
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        Photograph one leaf, filling the frame, in daylight. A whole field, a plant in a pot or a
                        picture of anything else will not be identified.
                      </p>
                    </div>
                  </div>

                  {previewUrl && (
                    <div className="relative">
                      <div className="aspect-video rounded-lg overflow-hidden border bg-muted">
                        <img
                          src={previewUrl}
                          alt="Crop image preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={clearImage}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}

                  {scanError && (
                    <div
                      role="alert"
                      className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                    >
                      {scanError}
                    </div>
                  )}

                  <Button 
                    onClick={handleScan}
                    disabled={!selectedImage || !cropType || scanning}
                    className="w-full"
                    size="lg"
                  >
                    {scanning ? (
                      <>
                        <Activity className="h-4 w-4 mr-2 animate-spin" />
                        Analyzing Image...
                      </>
                    ) : (
                      <>
                        <Brain className="h-4 w-4 mr-2" />
                        Scan for Diseases
                      </>
                    )}
                  </Button>

                </CardContent>
              </Card>

              {/* Scan Results */}
              {scanResults && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      Scan Results
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                      <div>
                        <h3 className="font-semibold text-lg">{scanResults.disease}</h3>
                        {scanResults.hindiName && <p className="text-sm text-muted-foreground">{scanResults.hindiName} • <em>{scanResults.scientificName}</em></p>}
                        <p className="text-sm text-muted-foreground">
                          Confidence: {scanResults.confidence}% • Severity: {scanResults.severity}
                          {scanResults.yieldLoss ? ` • Yield loss: ${scanResults.yieldLoss}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge variant={scanResults.severity === 'critical' || scanResults.severity === 'high' ? 'destructive' : 'secondary'}>
                          {scanResults.severity} risk
                        </Badge>
                        {scanResults.category && <Badge variant="outline">{scanResults.category}</Badge>}
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium mb-2">Symptoms</h4>
                      <p className="text-sm text-muted-foreground">{scanResults.description}</p>
                    </div>

                    {scanResults.affectedParts?.length > 0 && (
                      <div>
                        <h4 className="font-medium mb-2">Affected Parts</h4>
                        <div className="flex gap-2 flex-wrap">
                          {scanResults.affectedParts.map((part: string, i: number) => (
                            <Badge key={i} variant="outline">{part}</Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <h4 className="font-medium mb-2">Recommended Treatment</h4>
                      <div className="space-y-2 text-sm">
                        {scanResults.treatment.immediate && <p><strong>Immediate:</strong> {scanResults.treatment.immediate}</p>}
                        {scanResults.treatment.followup && <p><strong>Follow-up:</strong> {scanResults.treatment.followup}</p>}
                        {scanResults.treatment.prevention && <p><strong>Cultural:</strong> {scanResults.treatment.prevention}</p>}
                        {!scanResults.treatment.immediate && !scanResults.treatment.followup && !scanResults.treatment.prevention && (
                          <p className="text-muted-foreground">The model returned no treatment for this result. Check the reference entry below.</p>
                        )}
                      </div>
                    </div>

                    {scanResults.medicines?.length > 0 && (
                      <div>
                        <h4 className="font-medium mb-2">Chemical Treatments</h4>
                        <div className="space-y-2">
                          {scanResults.medicines.map((medicine: ScanMedicine, index: number) => (
                            <div key={index} className="flex items-center justify-between p-2 border rounded">
                              <div>
                                <p className="font-medium text-sm">{medicine.name}</p>
                                <p className="text-xs text-muted-foreground">{medicine.type}</p>
                              </div>
                              <Badge variant="outline">{medicine.dosage}</Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {scanResults.organic?.length > 0 && (
                      <div>
                        <h4 className="font-medium mb-2 text-green-700">Organic Alternatives</h4>
                        <ul className="text-sm space-y-1">
                          {scanResults.organic.map((o: string, i: number) => (
                            <li key={i} className="text-muted-foreground">• {o}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {scanResults.relatedPests?.length > 0 && (
                      <div>
                        <h4 className="font-medium mb-2">Associated Pests to Watch</h4>
                        {scanResults.relatedPests.map((p: RelatedPest, i: number) => (
                          <div key={i} className="p-2 border rounded mb-1">
                            <p className="text-sm font-medium">{p.name}</p>
                            <p className="text-xs text-muted-foreground">{p.damage}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Scan history */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Scan history
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>
                  Scans are not saved. Each result is shown once and then discarded, so there is no
                  history to list here and no scan totals to report.
                </p>
                <p>
                  Keep the treatment details you need before you leave this page.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AICropScanner;

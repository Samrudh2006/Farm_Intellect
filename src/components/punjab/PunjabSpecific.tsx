import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import {
  Calendar,
  MapPin,
  Wheat,
  Building2,
  ArrowRight
} from "lucide-react";

const punjabCrops = [
  {
    name: 'Wheat',
    varieties: ['PBW 725', 'HD 3226', 'WH 1105', 'PBW 502'],
    season: 'Rabi (Nov-Apr)',
    waterReq: '400-450mm'
  },
  {
    name: 'Rice',
    varieties: ['PR 126', 'Pusa 44', 'PR 121', 'PB 1509'],
    season: 'Kharif (Jun-Oct)',
    waterReq: '1200-1500mm'
  },
  {
    name: 'Cotton',
    varieties: ['RCH 134', 'MRC 7031', 'PCH 570', 'RCH 314'],
    season: 'Kharif (Apr-Nov)',
    waterReq: '600-800mm'
  },
  {
    name: 'Sugarcane',
    varieties: ['Co 0238', 'CoPb 94', 'Co 118', 'CoPb 15'],
    season: 'Annual',
    waterReq: '1500-2000mm'
  }
];

const punjabRegions = [
  { name: 'Central Punjab', districts: 'Ludhiana, Patiala, Sangrur', crops: ['Wheat', 'Rice', 'Cotton'] },
  { name: 'Malwa Region', districts: 'Bathinda, Mansa, Faridkot', crops: ['Cotton', 'Wheat', 'Oilseeds'] },
  { name: 'Majha Region', districts: 'Amritsar, Tarn Taran, Gurdaspur', crops: ['Rice', 'Wheat', 'Sugarcane'] }
];

const punjabCalendar = [
  { month: 'November', activity: 'Wheat sowing begins', crop: 'Wheat', type: 'sowing' },
  { month: 'December', activity: 'Wheat first irrigation', crop: 'Wheat', type: 'irrigation' },
  { month: 'January', activity: 'Wheat fertilizer application', crop: 'Wheat', type: 'fertilizer' },
  { month: 'February', activity: 'Mustard harvesting', crop: 'Mustard', type: 'harvest' },
  { month: 'March', activity: 'Wheat disease monitoring', crop: 'Wheat', type: 'monitoring' },
  { month: 'April', activity: 'Wheat harvesting begins', crop: 'Wheat', type: 'harvest' },
  { month: 'May', activity: 'Cotton sowing preparation', crop: 'Cotton', type: 'preparation' },
  { month: 'June', activity: 'Rice nursery preparation', crop: 'Rice', type: 'preparation' }
];

const activityColors = {
  sowing: 'bg-green-100 text-green-700',
  irrigation: 'bg-blue-100 text-blue-700',
  fertilizer: 'bg-orange-100 text-orange-700',
  harvest: 'bg-yellow-100 text-yellow-700',
  monitoring: 'bg-purple-100 text-purple-700',
  preparation: 'bg-gray-100 text-gray-700'
};

const PunjabSpecific = () => {
  return (
    <div className="space-y-6">
      {/* Punjab Crop Varieties */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wheat className="h-5 w-5" />
            Punjab Recommended Crop Varieties
          </CardTitle>
          <CardDescription>
            Varieties grown in Punjab, with the season and the water each crop needs. Yields and
            prices are not shown here because they depend on the season and the mandi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            {punjabCrops.map((crop, index) => (
              <Card key={index} className="border-l-4 border-l-primary">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">{crop.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid gap-2 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium">Season:</span>
                      <span>{crop.season}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Water Need:</span>
                      <span>{crop.waterReq}</span>
                    </div>
                  </div>
                  
                  <div>
                    <span className="text-sm font-medium">Recommended Varieties:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {crop.varieties.map((variety, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {variety}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Punjab Agricultural Calendar */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Punjab Agricultural Calendar
          </CardTitle>
          <CardDescription>
            Month-wise farming activities for optimal crop management
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {punjabCalendar.map((item, index) => (
              <Card key={index} className="border-l-4 border-l-blue-500">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Badge className={activityColors[item.type as keyof typeof activityColors]}>
                      {item.month}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{item.crop}</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">{item.activity}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Punjab Specific Schemes */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Punjab Government Schemes
          </CardTitle>
          <CardDescription>
            State-specific agricultural schemes and subsidies
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            No scheme details are recorded here. Subsidy amounts, eligibility and last dates change
            with every state budget and season, so this page does not list any scheme, amount or
            deadline until they are read from an official source.
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/schemes">
              Open the scheme finder
              <ArrowRight className="h-4 w-4 ml-2" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Punjab Districts Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            District-wise Crops
          </CardTitle>
          <CardDescription>
            The crops grown in each region. No suitability score is shown, because no survey
            behind one is recorded here.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            {punjabRegions.map((region) => (
              <Card key={region.name} className="border-l-4 border-l-primary">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">{region.name}</CardTitle>
                  <CardDescription>{region.districts}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-medium">Crops grown here</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {region.crops.map((crop) => (
                      <Badge key={crop} variant="outline" className="text-xs">
                        {crop}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PunjabSpecific;
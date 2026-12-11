import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin, Users, Phone, Mail, Calendar } from "lucide-react";
import { supabase, hasSupabaseEnv } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/useCurrentUser";

interface FarmerProfile {
  user_id: string;
  display_name: string;
  email: string | null;
  phone: string | null;
  location: string | null;
  avatar_url: string | null;
  created_at: string;
}

const MerchantFarmers = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [farmers, setFarmers] = useState<FarmerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const { user } = useCurrentUser();

  useEffect(() => {
    const fetchFarmers = async () => {
      setLoading(true);
      try {
        if (!hasSupabaseEnv) {
          setFarmers([]);
          setLoadError("The farmer directory is not connected on this deployment.");
          setLoading(false);
          return;
        }

        // Get all user_ids with farmer role, then fetch their profiles
        const { data: roles, error: rolesError } = await supabase.from("user_roles").select("user_id").eq("role", "farmer");
        if (rolesError) throw rolesError;
        if (roles && roles.length > 0) {
          const farmerIds = roles.map(r => r.user_id);
          const { data: profiles, error: profilesError } = await supabase.from("profiles").select("*").in("user_id", farmerIds);
          if (profilesError) throw profilesError;
          setFarmers(profiles || []);
        } else {
          setFarmers([]);
        }
      } catch (err) {
        console.warn("Failed to fetch farmers:", err);
        setFarmers([]);
        setLoadError("Could not load farmers. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    fetchFarmers();
  }, []);

  const getInitials = (name: string) =>
    name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "?";

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} userRole={user.role} />

      <main id="main-content" tabIndex={-1} className="md:ml-64 p-6">
        <div className="space-y-6">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gradient-saffron-navy">🤝 Partner Farmers Network</h1>
            <p className="text-muted-foreground text-lg mt-2">
              Farmers registered on this platform, with the contact details they chose to share
            </p>
          </div>

          {loading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-56 w-full rounded-xl" />
              ))}
            </div>
          ) : farmers.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-3 opacity-40" />
                <p>{loadError ?? "No partner farmers registered yet."}</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {farmers.map((farmer) => (
                <Card key={farmer.user_id} className="hover:shadow-lg transition-all duration-200 hover:scale-105">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={farmer.avatar_url || ""} />
                        <AvatarFallback className="bg-primary text-primary-foreground">
                          {getInitials(farmer.display_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <CardTitle className="text-lg">{farmer.display_name}</CardTitle>
                        {farmer.location && (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {farmer.location}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                      {farmer.email && (
                        <div className="flex items-center gap-1 truncate">
                          <Mail className="h-3 w-3 shrink-0" />
                          <span className="truncate">{farmer.email}</span>
                        </div>
                      )}
                      {farmer.created_at && !Number.isNaN(new Date(farmer.created_at).getTime()) && (
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Since{" "}
                          {new Date(farmer.created_at).toLocaleDateString("en-IN", {
                            month: "short",
                            year: "numeric",
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2">
                      {farmer.phone && (
                        <Button size="sm" className="flex-1" asChild>
                          <a href={`tel:${farmer.phone}`}>
                            <Phone className="h-3 w-3 mr-1" /> Call
                          </a>
                        </Button>
                      )}
                      {farmer.email && (
                        <Button size="sm" variant="outline" className="flex-1" asChild>
                          <a href={`mailto:${farmer.email}`}>
                            <Mail className="h-3 w-3 mr-1" /> Email
                          </a>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default MerchantFarmers;

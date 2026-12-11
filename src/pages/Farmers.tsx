import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, MapPin, Phone, Mail, Wheat } from "lucide-react";
import { useCurrentUser } from "@/hooks/useCurrentUser";

const Farmers = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useCurrentUser();

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} onMenuClick={() => setSidebarOpen(!sidebarOpen)} />

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} userRole={user.role} />

      <main id="main-content" tabIndex={-1} className="md:ml-64 p-6">
        <div className="space-y-6">
          <div>
            <h2 className="text-3xl font-bold text-foreground">Partner Farmers</h2>
            <p className="text-muted-foreground">
              Farmer partnerships and crop sourcing relationships
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-chakra" />
                No partner farmers recorded yet
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <p>
                A partnership record holds the farmer's name and village, the crops and quantities they
                have for sale, their contact details, whether their documents are verified, and the
                partnership status. Nothing is listed here until a record exists.
              </p>
              <p>
                This page does not invent farmers to fill the space. When partnership records are
                stored, each one will appear as a card with those fields:
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border p-3">
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    Name and village
                  </p>
                  <p className="mt-1 text-sm">Where the farm is, and who farms it</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Wheat className="h-3 w-3" />
                    Crops for sale
                  </p>
                  <p className="mt-1 text-sm">Crop, quantity and the price they are asking</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Phone className="h-3 w-3" />
                    Phone
                  </p>
                  <p className="mt-1 text-sm">Shown only for a record that holds a real number</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Mail className="h-3 w-3" />
                    Email
                  </p>
                  <p className="mt-1 text-sm">Shown only for a record that holds a real address</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Farmers;

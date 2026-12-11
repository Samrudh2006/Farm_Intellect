import { useState } from "react";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users as UsersIcon, Shield, Mail, Phone, MapPin, ArrowRight } from "lucide-react";
import { useCurrentUser } from "@/hooks/useCurrentUser";

const Users = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useCurrentUser();

  const isAdmin = user.role === "admin";

  const details = [
    { icon: Mail, label: "Email", value: user.email },
    { icon: Phone, label: "Phone", value: user.phone },
    { icon: MapPin, label: "Location", value: user.location }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} onMenuClick={() => setSidebarOpen(!sidebarOpen)} />

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} userRole={user.role} />

      <main id="main-content" tabIndex={-1} className="md:ml-64 p-6">
        <div className="space-y-6">
          <div>
            <h2 className="text-3xl font-bold text-foreground">Account</h2>
            <p className="text-muted-foreground">
              The account you are signed in with, and where the user list lives
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UsersIcon className="h-5 w-5 text-chakra" />
                Your account
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-lg font-semibold">{user.name || "Name not set"}</p>
                  <p className="text-sm text-muted-foreground">Signed in on this device</p>
                </div>
                <Badge variant="outline">{user.role}</Badge>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {details.map((detail) => {
                  const Icon = detail.icon;
                  return (
                    <div key={detail.label} className="rounded-lg border p-3">
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Icon className="h-3 w-3" />
                        {detail.label}
                      </p>
                      <p className="mt-1 text-sm">
                        {detail.value || "Not recorded on this account"}
                      </p>
                    </div>
                  );
                })}
              </div>

              <p className="text-xs text-muted-foreground">
                Change these details on the settings page. Nothing here is read from a list of other
                accounts.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-chakra" />
                User directory
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {isAdmin ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    The list of accounts, with their roles, is on the admin users page.
                  </p>
                  <Button asChild>
                    <Link to="/admin/users">
                      Open the user directory
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Link>
                  </Button>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Only an administrator can see other accounts. This page does not list any other
                  user, so no names or activity are shown here.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Users;

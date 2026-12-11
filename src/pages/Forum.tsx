import { useState } from "react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { CommunityForum } from "@/components/forum/CommunityForum";
import { useLanguage } from "@/contexts/LanguageContext";

const Forum = () => {
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { user } = useCurrentUser();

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
        <CommunityForum />
      </main>
    </div>
  );
};

export default Forum;
import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Activity, Map as MapIcon, Radio, Zap, ShieldAlert, Crosshair, ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase, hasSupabaseEnv } from "@/integrations/supabase/client";

interface AlertRow {
  id: string;
  title: string;
  message: string;
  type: string;
  created_at: string;
}

interface OpsCounts {
  users: number;
  cropPlans: number;
  smsMessages: number;
  schemeMatches: number;
  consultations: number;
  roles: { role: string; count: number }[];
}

const WarRoom = () => {
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [counts, setCounts] = useState<OpsCounts | null>(null);
  const [status, setStatus] = useState<"loading" | "live" | "error">("loading");

  useEffect(() => {
    const load = async () => {
      if (!hasSupabaseEnv) {
        setStatus("error");
        return;
      }
      const [notifications, profiles, crops, sms, schemes, consultations, roles] = await Promise.all([
        supabase.from("notifications").select("id, title, message, type, created_at").order("created_at", { ascending: false }).limit(12),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("crop_plans").select("id", { count: "exact", head: true }),
        supabase.from("sms_log").select("id", { count: "exact", head: true }),
        supabase.from("scheme_matches").select("id", { count: "exact", head: true }),
        supabase.from("consultations").select("id", { count: "exact", head: true }),
        supabase.from("user_roles").select("role"),
      ]);
      if (notifications.error) {
        console.error("War room feed failed:", notifications.error);
        setStatus("error");
        return;
      }
      setAlerts((notifications.data || []) as AlertRow[]);
      const roleTally = ((roles.data || []) as { role: string }[]).reduce(
        (acc, row) => {
          acc[row.role] = (acc[row.role] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>
      );
      setCounts({
        users: profiles.count ?? 0,
        cropPlans: crops.count ?? 0,
        smsMessages: sms.count ?? 0,
        schemeMatches: schemes.count ?? 0,
        consultations: consultations.count ?? 0,
        roles: Object.entries(roleTally).map(([role, count]) => ({ role, count })),
      });
      setStatus("live");
    };
    load();
  }, []);

  return (
    <div role="main" className="min-h-screen bg-[#050505] text-white overflow-hidden font-mono selection:bg-red-950">
      {/* Header */}
      <header className="h-16 border-b border-red-900/30 flex items-center justify-between px-6 bg-black/50 backdrop-blur-md relative z-50">
        <div className="flex items-center gap-6">
          <Link to="/admin/intelligence-center" className="text-zinc-500 hover:text-white transition-colors">
            <ChevronLeft className="w-6 h-6" />
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
            <h1 className="text-xl font-bold tracking-widest text-red-500 uppercase">Strategic Ops / War Room</h1>
          </div>
        </div>
        <div className="flex items-center gap-6 text-xs text-zinc-500">
          <span className="flex items-center gap-2">
            <Radio className={`w-4 h-4 ${status === "live" ? "text-emerald-500" : status === "error" ? "text-red-500" : "text-zinc-500"}`} />
            {status === "live" ? "DATA LIVE" : status === "error" ? "DATA UNAVAILABLE" : "CONNECTING"}
          </span>
          <span>LAT: 20.5937 N</span>
          <span>LON: 78.9629 E</span>
          <span className="font-bold text-white bg-red-900/30 px-3 py-1 rounded border border-red-900/50">
            {counts ? `${counts.users} USERS` : "n/a"}
          </span>
        </div>
      </header>

      {/* Main Dashboard Grid */}
      <div className="h-[calc(100vh-4rem)] p-4 grid grid-cols-12 grid-rows-6 gap-4">
        
        {/* Left Panel: Alerts & Feeds */}
        <div className="col-span-3 row-span-6 flex flex-col gap-4">
          <div className="flex-1 bg-[#0a0a0a] border border-zinc-900 rounded-xl p-4 flex flex-col relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-transparent opacity-50" />
            <h2 className="text-xs text-red-500 font-bold uppercase tracking-widest mb-4 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" /> Recent Notifications
            </h2>
            <div className="flex-1 overflow-hidden relative">
              {status === "loading" && (
                <p className="text-xs text-zinc-500">Loading notifications...</p>
              )}
              {status === "error" && (
                <p className="text-xs text-zinc-500">
                  Notifications could not be loaded. Check the database connection.
                </p>
              )}
              {status === "live" && alerts.length === 0 && (
                <p className="text-xs text-zinc-500">No notifications yet. System events appear here as they happen.</p>
              )}
              <AnimatePresence>
                {alerts.map((alert) => (
                  <motion.div
                    key={alert.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.3 }}
                    className="mb-3 p-3 rounded bg-black border-l-2 border-blue-500 text-blue-100 text-xs"
                  >
                    <div className="flex justify-between text-[10px] opacity-70 mb-1">
                      <span>{new Date(alert.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} // {alert.type.toUpperCase()}</span>
                    </div>
                    <p className="font-medium">{alert.title}</p>
                    <p className="opacity-80">{alert.message}</p>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          <div className="h-1/3 bg-[#0a0a0a] border border-zinc-900 rounded-xl p-4 relative overflow-hidden">
             <h2 className="text-xs text-zinc-500 font-bold uppercase tracking-widest mb-4 flex items-center gap-2">
              <Activity className="w-4 h-4" /> System Telemetry
            </h2>
            <div className="space-y-4">
              {counts ? (
                <>
                  <div className="flex justify-between text-xs"><span>Registered users</span><span className="text-emerald-500">{counts.users}</span></div>
                  <div className="flex justify-between text-xs"><span>Crop plans</span><span className="text-amber-500">{counts.cropPlans}</span></div>
                  <div className="flex justify-between text-xs"><span>SMS messages sent</span><span className="text-blue-500">{counts.smsMessages}</span></div>
                </>
              ) : (
                <p className="text-xs text-zinc-500">
                  {status === "error" ? "Counters unavailable: database not reachable." : "Loading counters..."}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Center Panel: Map / Main Visualization */}
        <div className="col-span-6 row-span-6 bg-[#0a0a0a] border border-zinc-900 rounded-xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-[url('https://upload.wikimedia.org/wikipedia/commons/e/e4/India_satellite_image.png')] bg-cover bg-center opacity-30 mix-blend-screen transition-opacity duration-1000 group-hover:opacity-50" />
          
          {/* Scanning line animation */}
          <motion.div 
            className="absolute top-0 left-0 w-full h-1 bg-emerald-500/50 shadow-[0_0_20px_rgba(16,185,129,0.8)]"
            animate={{ y: ["0%", "800%"] }}
            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
          />

          {/* Map Overlays */}
          <div className="absolute inset-0 grid grid-cols-8 grid-rows-8 opacity-20 pointer-events-none">
            {Array.from({length: 64}).map((_, i) => (
              <div key={i} className="border-[0.5px] border-zinc-800" />
            ))}
          </div>

          <div className="absolute top-4 left-4">
             <div className="bg-black/60 backdrop-blur border border-zinc-800 p-3 rounded-lg flex items-center gap-4">
                <div>
                  <div className="text-[10px] text-zinc-500 uppercase">Focus Area</div>
                  <div className="text-sm font-bold text-white flex items-center gap-2"><Crosshair className="w-3 h-3 text-red-500" /> ALL INDIA</div>
                </div>
                <div className="w-px h-8 bg-zinc-800" />
                <div>
                  <div className="text-[10px] text-zinc-500 uppercase">Status</div>
                  <div className={`text-sm font-bold ${status === "live" ? "text-emerald-500" : status === "error" ? "text-red-500" : "text-zinc-400"}`}>
                    {status === "live" ? "CONNECTED" : status === "error" ? "NO DATA" : "CHECKING"}
                  </div>
                </div>
             </div>
          </div>

        </div>

        {/* Right Panel: Stats & Details */}
        <div className="col-span-3 row-span-6 flex flex-col gap-4">
          <div className="h-2/5 bg-[#0a0a0a] border border-zinc-900 rounded-xl p-4">
            <h2 className="text-xs text-blue-500 font-bold uppercase tracking-widest mb-4 flex items-center gap-2">
              <Zap className="w-4 h-4" /> Users by role
            </h2>
            <div className="space-y-3">
              {counts && counts.roles.length > 0 ? (
                counts.roles.map((r) => (
                  <div key={r.role} className="flex items-center justify-between bg-black p-2 rounded border border-zinc-900">
                    <span className="text-xs capitalize">{r.role}</span>
                    <span className="text-xs font-bold text-blue-300">{r.count}</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-zinc-500">
                  {status === "error" ? "Role counts unavailable." : "Loading roles..."}
                </p>
              )}
            </div>
          </div>

          <div className="flex-1 bg-[#0a0a0a] border border-zinc-900 rounded-xl p-4 flex flex-col">
             <h2 className="text-xs text-zinc-500 font-bold uppercase tracking-widest mb-4">
              Platform totals
            </h2>
            <div className="mt-2 grid grid-cols-2 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-white">{counts ? counts.schemeMatches : "n/a"}</div>
                <div className="text-[10px] text-zinc-500">SCHEME MATCHES</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-white">{counts ? counts.consultations : "n/a"}</div>
                <div className="text-[10px] text-zinc-500">CONSULTATIONS</div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default WarRoom;

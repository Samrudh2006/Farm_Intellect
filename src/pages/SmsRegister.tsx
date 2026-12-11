import { completeLanguageNames } from "@/i18n/translations";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { hasSupabaseEnv, supabase } from "@/integrations/supabase/client";
import { indianStates, getCitiesByState } from "@/data/indianLocations";
import { languageOptions } from "@/i18n/languages";
import { ArrowLeft, MessageSquare, PhoneCall, ShieldCheck, Sprout } from "lucide-react";
import { AshokaChakra } from "@/components/ui/ashoka-chakra";

const COMMON_CROPS = [
  "Wheat", "Rice", "Maize", "Soybean", "Cotton", "Sugarcane",
  "Groundnut", "Mustard", "Bajra", "Jowar", "Tur (Arhar)", "Gram (Chana)",
];

const schema = z.object({
  name: z.string().trim().min(2, "Enter the farmer's name, at least 2 characters").max(80),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile"),
  state: z.string().min(1, "Select state"),
  district: z.string().min(1, "Select district"),
  crop: z.string().min(1, "Select crop"),
  language: z.string().min(1),
  farmerType: z.enum(["self", "sevak_registered"]),
  consent: z.literal(true, { errorMap: () => ({ message: "Consent is required to send SMS" }) }),
});

const SmsRegister = () => {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  // Errors per field so a rejected form says which field to fix, not just that
  // something is wrong.
  const [errors, setErrors] = useState<Record<string, string>>({});
  const clearError = (key: string) => setErrors((prev) => (prev[key] ? { ...prev, [key]: "" } : prev));
  const [form, setForm] = useState({
    name: "",
    phone: "",
    state: "",
    district: "",
    crop: "",
    language: "hi",
    farmerType: "self" as "self" | "sevak_registered",
    consent: false,
  });

  const districts = useMemo(() => (form.state ? getCitiesByState(form.state) : []), [form.state]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      toast({ title: "Please check the form", description: parsed.error.issues[0].message, variant: "destructive" });
      // Six alerts fire at once here, and focus used to stay on the button, so
      // the user was told something is wrong but not where. Put them on the
      // first field that needs fixing.
      requestAnimationFrame(() => {
        document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      });
      return;
    }
    setErrors({});
    setSubmitting(true);

    if (!hasSupabaseEnv) {
      // No database is connected to this deployment, so nothing can be saved.
      // Say so instead of showing a success screen for a registration that was never stored.
      setSubmitting(false);
      toast({
        title: "Registration is unavailable right now",
        description: "SMS registration is not connected on this deployment, so your number was not saved. Please try again later.",
        variant: "destructive",
      });
      return;
    }

    const phoneE164 = `+91${parsed.data.phone}`;
    const { error } = await supabase.from("sms_subscribers").insert({
      name: parsed.data.name,
      phone: phoneE164,
      state: parsed.data.state,
      district: parsed.data.district,
      crop: parsed.data.crop,
      language: parsed.data.language,
      farmer_type: parsed.data.farmerType,
      plan_tier: "free",
      plan_status: "active",
      source: "web",
    });
    setSubmitting(false);
    if (error) {
      const msg = error.message.includes("duplicate") || error.code === "23505"
        ? "This mobile is already registered. You'll keep receiving alerts."
        : error.message;
      toast({ title: "Could not register", description: msg, variant: "destructive" });
      return;
    }
    setDone(true);
    toast({
      title: "Registered",
      description: "Free tier is active. For paid upgrades, contact your local Krishi Sevak/Sarpanch or platform support.",
    });
  };

  return (
    <div role="main" id="main-content" tabIndex={-1} className="min-h-screen bg-background">
      <h1 className="sr-only">SMS registration</h1>
      <div className="tricolor-bar" />
      <div className="bg-gradient-to-b from-background to-muted/30 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-2xl">
        <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>

        <div className="mb-5 flex items-center justify-center">
          <AshokaChakra size={36} animate={false} />
        </div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-primary/20 shadow-lg">
            <CardHeader className="space-y-2">
              <div className="inline-flex items-center gap-2 text-chakra">
                <MessageSquare className="h-6 w-6" />
                <span className="text-xs font-semibold uppercase tracking-wider">SMS Alerts</span>
              </div>
              <CardTitle className="text-2xl sm:text-3xl">No smartphone? No problem.</CardTitle>
              <p className="text-sm text-muted-foreground">
                Start on free alerts and move to paid plans later. Get weather warnings, mandi prices, pest alerts and government scheme updates as
                <strong> simple SMS in your language</strong>. Works on any ₹500 keypad phone.
              </p>
            </CardHeader>

            <CardContent>
              {done ? (
                <div className="space-y-4 py-6 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-chakra">
                    <ShieldCheck className="h-7 w-7" />
                  </div>
                  <h3 className="text-xl font-semibold">You're in!</h3>
                  <p className="text-sm text-muted-foreground">
                    Your first SMS will arrive within 24 hours. Reply <strong>STOP</strong> any time to opt out.
                  </p>
                  <Button asChild variant="outline"><Link to="/">Done</Link></Button>
                </div>
              ) : (
                <form onSubmit={submit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="name">Farmer name</Label>
                      <Input id="name" aria-required="true" value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); clearError("name"); }} placeholder="Ramesh Patil" aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} />
                      {errors.name && <p id="name-error" role="alert" className="text-xs text-destructive">{errors.name}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Mobile (10 digits)</Label>
                      <div className="flex">
                        <span className="inline-flex items-center rounded-l-md border border-r-0 border-input bg-muted px-3 text-sm text-muted-foreground">+91</span>
                        <Input id="phone" aria-required="true" inputMode="numeric" maxLength={10} className="rounded-l-none"
                          value={form.phone}
                          onChange={(e) => { setForm({ ...form, phone: e.target.value.replace(/\D/g, "") }); clearError("phone"); }}
                          placeholder="98XXXXXXXX"
                          aria-invalid={!!errors.phone}
                          aria-describedby={errors.phone ? "phone-error" : undefined} />
                      </div>
                      {errors.phone && <p id="phone-error" role="alert" className="text-xs text-destructive">{errors.phone}</p>}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label id="state-label">State</Label>
                      <Select value={form.state} onValueChange={(v) => { setForm({ ...form, state: v, district: "" }); clearError("state"); }}>
                        <SelectTrigger aria-required="true" aria-labelledby="state-label" aria-invalid={!!errors.state} aria-describedby={errors.state ? "state-error" : undefined}><SelectValue placeholder="Select state" /></SelectTrigger>
                        <SelectContent>
                          {indianStates.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      {errors.state && <p id="state-error" role="alert" className="text-xs text-destructive">{errors.state}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label id="district-label">District / City</Label>
                      <Select value={form.district} onValueChange={(v) => { setForm({ ...form, district: v }); clearError("district"); }} disabled={!form.state}>
                        <SelectTrigger aria-required="true" aria-labelledby="district-label" aria-invalid={!!errors.district} aria-describedby={errors.district ? "district-error" : undefined}><SelectValue placeholder={form.state ? "Select district" : "Choose state first"} /></SelectTrigger>
                        <SelectContent>
                          {districts.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      {errors.district && <p id="district-error" role="alert" className="text-xs text-destructive">{errors.district}</p>}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label id="regtype-label">Registration type</Label>
                      <Select value={form.farmerType} onValueChange={(v) => setForm({ ...form, farmerType: v as "self" | "sevak_registered" })}>
                        <SelectTrigger aria-required="true" aria-labelledby="regtype-label"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="self">Self registration</SelectItem>
                          <SelectItem value="sevak_registered">Registered by Sevak/Sarpanch</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label id="crop-label">Primary crop</Label>
                      <Select value={form.crop} onValueChange={(v) => { setForm({ ...form, crop: v }); clearError("crop"); }}>
                        <SelectTrigger aria-required="true" aria-labelledby="crop-label" aria-invalid={!!errors.crop} aria-describedby={errors.crop ? "crop-error" : undefined}><SelectValue placeholder="Select crop" /></SelectTrigger>
                        <SelectContent>
                          {COMMON_CROPS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      {errors.crop && <p id="crop-error" role="alert" className="text-xs text-destructive">{errors.crop}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label id="language-label">Language</Label>
                      <Select value={form.language} onValueChange={(v) => setForm({ ...form, language: v })}>
                        <SelectTrigger aria-required="true" aria-labelledby="language-label"><SelectValue /></SelectTrigger>
                        <SelectContent className="max-h-72">
                          {languageOptions.map((l) => (
                            <SelectItem key={l.code} value={l.code}>{l.nativeName} ({l.name})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <label className={`flex items-start gap-3 rounded-md border bg-muted/40 p-3 text-sm ${errors.consent ? "border-destructive/60" : "border-border"}`}>
                    <Checkbox checked={form.consent} onCheckedChange={(v) => { setForm({ ...form, consent: !!v }); clearError("consent"); }} aria-label="I agree to receive SMS alerts from Farm Intellect" className="mt-0.5" aria-invalid={!!errors.consent} aria-describedby={errors.consent ? "consent-error" : undefined} />
                    <span className="text-muted-foreground">
                      I agree to receive SMS from Farm Intellect (free tier and future paid plans) about weather, mandi prices, pest alerts and government schemes.
                      Reply <strong>STOP</strong> to opt out anytime. Standard SMS rates do not apply (we pay for the SMS).
                    </span>
                  </label>
                  {errors.consent && <p id="consent-error" role="alert" className="text-xs text-destructive">{errors.consent}</p>}

                  <Button type="submit" disabled={submitting} className="w-full" size="lg">
                    {submitting ? "Registering…" : "Register for SMS alerts"}
                  </Button>

                  <div className="rounded-md border border-dashed border-primary/40 bg-primary/5 p-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2 font-semibold text-foreground">
                      <PhoneCall className="h-4 w-4 text-chakra" /> Or give a missed call
                    </div>
                    <p className="mt-1">Once our toll-free number goes live, farmers can give a missed call to subscribe. By calling, they consent to receive Farm Intellect SMS alerts. Coming soon.</p>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>

          <div className="mt-6 grid gap-3 sm:grid-cols-3 text-sm">
            {[
              { icon: Sprout, t: "Crop advisory" },
              { icon: MessageSquare, t: `${completeLanguageNames().length} languages: ${completeLanguageNames().join(", ")}` },
              { icon: ShieldCheck, t: "Free, no spam" },
            ].map(({ icon: Icon, t }) => (
              <div key={t} className="flex items-center gap-2 rounded-md border border-border bg-card p-3">
                <Icon className="h-4 w-4 text-chakra" /> {t}
              </div>
            ))}
          </div>
        </motion.div>
      </div>
      </div>
    </div>
  );
};

export default SmsRegister;

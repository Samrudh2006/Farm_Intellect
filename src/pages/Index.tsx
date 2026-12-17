import { useState, useRef } from "react";
import { Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AshokaChakra } from "@/components/ui/ashoka-chakra";
import { ScrollReveal, CountUp, ParallaxFloat } from "@/components/home/ScrollReveal";
import { LanguageSelector } from "@/components/ui/language-selector";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  Wheat, CloudSun, Shield, Sprout, TrendingUp, Bug, Droplets, LineChart, ScanLine,
  ArrowRight, CheckCircle, Sparkles, Zap, BarChart3, Leaf, Play, X, Smartphone
} from "lucide-react";
import { getLandingStats, type LandingStatId } from "@/lib/landingStats";

import heroFarmingImg from "@/assets/hero-farming.png";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: "easeOut" },
  }),
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.85 },
  visible: (i: number) => ({
    opacity: 1, scale: 1,
    transition: { delay: i * 0.12, duration: 0.4, type: "spring", stiffness: 200 },
  }),
};

const Index = () => {
  const { t } = useLanguage();
  const { user, profile, loading } = useAuth();
  const [demoOpen, setDemoOpen] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  

  // Auto-redirect authenticated users to their role dashboard
  if (!loading && user && profile) {
    const roleRoutes: Record<string, string> = {
      farmer: "/farmer/dashboard",
      merchant: "/merchant/dashboard",
      expert: "/expert/dashboard",
      admin: "/admin/dashboard",
    };
    return <Navigate to={roleRoutes[profile.role] || "/farmer/dashboard"} replace />;
  }

  const features = [
    { 
      iconBg: "bg-muted",
      iconColor: "text-chakra",
      icon: Sprout,
      title: t('landing.feature.ai.title'),
      description: t('landing.feature.ai.description'),
      borderColor: "border-border",
      detailedDesc: t('landing.feature.ai.details'),
      benefits: [t('landing.feature.ai.benefit_1'), t('landing.feature.ai.benefit_2'), t('landing.feature.ai.benefit_3'), t('landing.feature.ai.benefit_4')]
    },
    { 
      iconBg: "bg-muted",
      iconColor: "text-chakra",
      icon: CloudSun,
      title: t('landing.feature.weather.title'),
      description: t('landing.feature.weather.description'),
      borderColor: "border-border",
      detailedDesc: t('landing.feature.weather.details'),
      benefits: [t('landing.feature.weather.benefit_1'), t('landing.feature.weather.benefit_2'), t('landing.feature.weather.benefit_3'), t('landing.feature.weather.benefit_4')]
    },
    { 
      iconBg: "bg-muted",
      iconColor: "text-chakra",
      icon: TrendingUp,
      title: t('landing.feature.yield.title'),
      description: t('landing.feature.yield.description'),
      borderColor: "border-border",
      detailedDesc: t('landing.feature.yield.details'),
      benefits: [t('landing.feature.yield.benefit_1'), t('landing.feature.yield.benefit_2'), t('landing.feature.yield.benefit_3'), t('landing.feature.yield.benefit_4')]
    },
    { 
      iconBg: "bg-muted",
      iconColor: "text-chakra",
      icon: Bug,
      title: t('landing.feature.pest.title'),
      description: t('landing.feature.pest.description'),
      borderColor: "border-border",
      detailedDesc: t('landing.feature.pest.details'),
      benefits: [t('landing.feature.pest.benefit_1'), t('landing.feature.pest.benefit_2'), t('landing.feature.pest.benefit_3'), t('landing.feature.pest.benefit_4')]
    },
    { 
      iconBg: "bg-muted",
      iconColor: "text-chakra",
      icon: Droplets,
      title: t('landing.feature.irrigation.title'),
      description: t('landing.feature.irrigation.description'),
      borderColor: "border-border",
      detailedDesc: t('landing.feature.irrigation.details'),
      benefits: [t('landing.feature.irrigation.benefit_1'), t('landing.feature.irrigation.benefit_2'), t('landing.feature.irrigation.benefit_3'), t('landing.feature.irrigation.benefit_4')]
    },
    { 
      iconBg: "bg-muted",
      iconColor: "text-chakra",
      icon: LineChart,
      title: t('landing.feature.market.title'),
      description: t('landing.feature.market.description'),
      borderColor: "border-border",
      detailedDesc: t('landing.feature.market.details'),
      benefits: [t('landing.feature.market.benefit_1'), t('landing.feature.market.benefit_2'), t('landing.feature.market.benefit_3'), t('landing.feature.market.benefit_4')]
    },
    { 
      iconBg: "bg-muted",
      iconColor: "text-chakra",
      icon: Leaf,
      title: t('landing.feature.organic.title'),
      description: t('landing.feature.organic.description'),
      borderColor: "border-border",
      detailedDesc: t('landing.feature.organic.details'),
      benefits: [t('landing.feature.organic.benefit_1'), t('landing.feature.organic.benefit_2'), t('landing.feature.organic.benefit_3'), t('landing.feature.organic.benefit_4')]
    },
    { 
      iconBg: "bg-muted",
      iconColor: "text-chakra",
      icon: ScanLine,
      title: t('landing.feature.scanner.title'),
      description: t('landing.feature.scanner.description'),
      borderColor: "border-border",
      detailedDesc: t('landing.feature.scanner.details'),
      benefits: [t('landing.feature.scanner.benefit_1'), t('landing.feature.scanner.benefit_2'), t('landing.feature.scanner.benefit_3'), t('landing.feature.scanner.benefit_4')]
    },
  ];

  const FeatureIcon = ({ index, className }: { index: number; className: string }) => {
    const Icon = features[index].icon;
    return <Icon className={className} strokeWidth={1.5} aria-hidden="true" />;
  };

  // Counts come from the stored reference datasets, never from a marketing figure.
  const statIcons: Record<LandingStatId, typeof Wheat> = {
    crops: Wheat,
    mandi: BarChart3,
    diseases: Shield,
  };
  const stats = getLandingStats().map((stat) => ({
    ...stat,
    icon: statIcons[stat.id],
    label: t(stat.labelKey),
  }));

  return (
    <div className="min-h-screen bg-background overflow-x-hidden font-sans">
      {/* Header */}
      <motion.header
        initial={{ y: -60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="border-b border-border bg-card sticky top-0 z-50"
      >
        <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-y-2">
          <Link to="/" className="flex min-h-[44px] items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2" aria-label={t('header.app_title')}>
            <AshokaChakra size={36} />
            <span className="text-base sm:text-lg font-bold text-chakra font-heading whitespace-nowrap">{t('header.app_title')}</span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSelector />
            <Link to="/login" className="hidden sm:inline-flex">
              <Button variant="ghost" className="min-h-[44px] text-foreground hover:text-chakra">{t('auth.signin')}</Button>
            </Link>
            <Link to="/login">
              <Button className="min-h-[44px] bg-primary text-primary-foreground hover:bg-primary/90 text-sm sm:text-base px-3 sm:px-4">
                {t('landing.get_started')}
              </Button>
            </Link>
          </div>
        </div>
      </motion.header>
      <main tabIndex={-1} id="main-content">

      {/* Hero Section with Background Image */}
      <section className="relative py-20 lg:py-32 overflow-hidden min-h-[85vh] flex items-center">
        {/* Background Image */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <motion.img
                        src={heroFarmingImg}
            alt={t('landing.hero_image_alt')}
            className="w-full h-[130%] object-cover object-[72%_center] absolute top-[-15%]"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            width={1920}
            height={1080}
          />
          {/* The photo is the point of this section, so the veil only takes the edge off it. Contrast is carried by the panel behind the text, not by washing out the whole frame. */}
          <div className="absolute inset-0 bg-gradient-to-b from-background/35 via-background/10 to-background/55" />
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-transparent to-accent/10" />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <div className="relative inline-block rounded-[3rem] bg-[radial-gradient(ellipse_at_center,rgba(250,248,245,0.84)_0%,rgba(250,248,245,0.6)_48%,rgba(250,248,245,0)_86%)] px-8 py-10 sm:bg-[radial-gradient(ellipse_at_center,rgba(250,248,245,0.84)_0%,rgba(250,248,245,0.6)_46%,rgba(250,248,245,0.22)_70%,rgba(250,248,245,0)_92%)] sm:px-16 sm:py-14">
            {/* Animated Ashoka Chakra */}
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ duration: 1, type: "spring", stiffness: 100 }}
              className="flex justify-center mb-6"
            >
              <div className="relative">
                <AshokaChakra size={80} className="drop-shadow-lg" />
                <div className="absolute -inset-4 rounded-full border-2 border-dashed border-navy/30 animate-[chakra-spin_20s_linear_infinite_reverse]" />
                <div className="absolute -inset-8 rounded-full border border-accent/20 animate-[chakra-spin_30s_linear_infinite]" />
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <Badge className="mb-4 inline-flex items-center gap-2 bg-accent/15 text-foreground border-accent/30 text-sm px-4 py-1.5 backdrop-blur-sm" variant="outline">
                <svg width="16" height="11" viewBox="0 0 16 11" aria-hidden="true" className="shrink-0 rounded-[2px] ring-1 ring-black/10">
                  <rect width="16" height="3.67" y="0" fill="#FF9933" />
                  <rect width="16" height="3.67" y="3.67" fill="#FFFFFF" />
                  <rect width="16" height="3.67" y="7.33" fill="#138808" />
                  <circle cx="8" cy="5.5" r="1.2" fill="none" stroke="#000080" strokeWidth="0.5" />
                </svg>
                {t('landing.proudly_indian_badge')}
              </Badge>
            </motion.div>

            <motion.h1
              data-landing-hero-heading=""
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className="text-4xl lg:text-7xl font-extrabold text-foreground leading-tight font-heading"
            >
              {t('hero.title')}{' '}
              <motion.span
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.8, duration: 0.5 }}
                className="block text-gradient-tricolor mt-2"
              >
                {t('hero.subtitle')}
              </motion.span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="text-xl text-foreground/90 max-w-2xl mx-auto [text-shadow:0_1px_1px_rgba(250,248,245,0.95),0_0_14px_rgba(250,248,245,0.7)]"
            >
              {t('hero.description')}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2 }}
              className="flex flex-col sm:flex-row gap-4 justify-center pt-6"
            >
              <Link
                to="/login"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "w-full sm:w-auto inline-flex items-center justify-center bg-accent text-[rgb(18,23,33)] hover:bg-accent/90 shadow-lg glow-saffron text-base px-8 group font-semibold",
                )}
              >
                {t('hero.cta')}
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto border-primary text-primary hover:bg-primary hover:text-primary-foreground text-base px-8 backdrop-blur-sm bg-background/50 font-semibold"
                onClick={() => setDemoOpen(true)}
              >
                <Play className="mr-2 h-5 w-5" />
                {t('hero.demo')}
              </Button>
            </motion.div>
            </div>
          </div>
        </div>
      </section>


      {/* SMS-for-feature-phones banner */}
      <section className="py-16 lg:py-28 bg-muted/40 border-y border-border">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center gap-4 text-center md:flex-row md:text-left md:justify-between md:items-start">
            <div className="max-w-2xl">
              <Badge className="mb-2 text-sm bg-accent text-[rgb(18,23,33)] hover:bg-accent">
                <Smartphone className="inline h-3.5 w-3.5 mr-1.5 -mt-0.5" aria-hidden="true" />
                {t('landing.sms_banner.badge')}
              </Badge>
              <h2 className="text-3xl lg:text-4xl font-bold">{t('landing.sms_banner.title')}</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {t('landing.sms_banner.description')}
              </p>
            </div>
            <Link to="/sms-register">
              <Button size="lg" className="shadow-lg">
                {t('landing.sms_banner.cta')} <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 lg:py-28 bg-background relative">
        <div className="container mx-auto px-4">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="text-center mb-16"
          >
            <motion.h2 variants={fadeUp} custom={1} className="text-3xl lg:text-4xl font-bold mb-4 text-foreground font-heading">
              {t('features.title')} <span>{t('features.highlight')}</span>
            </motion.h2>
            <motion.p variants={fadeUp} custom={2} className="text-lg text-muted-foreground max-w-2xl mx-auto">
              {t('features.description')}
            </motion.p>
          </motion.div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                custom={index}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-50px" }}
                variants={scaleIn}
                className="h-full"
              >
                <Card className={`${feature.borderColor} border text-center p-6 cursor-pointer h-full group hover:shadow-md transition-shadow duration-300`}>
                  <CardContent className="space-y-4 pt-6 flex flex-col items-center h-full">
                    <feature.icon className="h-10 w-10 text-chakra" strokeWidth={1.5} aria-hidden="true" />
                    <h3 className="text-lg font-semibold leading-snug min-h-[3.5rem] flex items-center justify-center">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground flex-1">{feature.description}</p>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setSelectedFeature(index)}
                      className="mt-2 min-h-[44px] w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
                    >
                      {t('landing.know_more')}
                      <ArrowRight className="inline h-4 w-4 ml-1 -mt-0.5" aria-hidden="true" />
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Details Modal */}
      {selectedFeature !== null && (
        <Dialog open={selectedFeature !== null} onOpenChange={() => setSelectedFeature(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center gap-4 mb-4">
                <div className="flex items-center justify-center w-14 h-14 flex-shrink-0">
                  <FeatureIcon index={selectedFeature} className="h-10 w-10 text-chakra" />
                </div>
                <div className="text-left">
                  <DialogTitle>{features[selectedFeature].title}</DialogTitle>
                </div>
              </div>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <h4 className="font-semibold text-base mb-2">{t('landing.overview')}</h4>
                <p className="text-muted-foreground leading-relaxed">{features[selectedFeature].detailedDesc}</p>
              </div>
              <div>
                <h4 className="font-semibold text-base mb-3">{t('landing.key_benefits')}</h4>
                <div className="grid grid-cols-2 gap-2">
                  {features[selectedFeature].benefits.map((benefit, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle className="h-4 w-4 text-chakra mt-1 flex-shrink-0" />
                      <span className="text-sm text-muted-foreground">{benefit}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-4">
                <Link to="/login">
                  <Button className="w-full bg-primary hover:bg-primary/90">
                    {t('landing.get_started_now')}
                  </Button>
                </Link>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Stats + Benefits Section */}
      <section className="py-16 lg:py-28">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="space-y-6"
            >
              <motion.h2 variants={fadeUp} custom={0} className="text-3xl lg:text-4xl font-bold text-foreground font-heading">
                {t('landing.join_thousands')} <span>{t('landing.smart_farmers')}</span>
              </motion.h2>
              <motion.p variants={fadeUp} custom={1} className="text-lg text-muted-foreground">
                {t('landing.join_description')}
              </motion.p>
              <div className="space-y-4">
                {[
                  t('landing.benefit.ai_recommendations'),
                  t('landing.benefit.weather_monitoring'),
                  t('landing.benefit.pest_alerts'),
                  t('landing.benefit.expert_network'),
                  t('landing.benefit.scheme_notifications'),
                  t('landing.benefit.multi_language')
                ].map((benefit, index) => (
                  <motion.div
                    key={index}
                    variants={fadeUp}
                    custom={index + 2}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true }}
                    className="flex items-center gap-3"
                  >
                    <CheckCircle className="h-5 w-5 text-chakra flex-shrink-0" />
                    <span className="text-sm text-foreground">{benefit}</span>
                  </motion.div>
                ))}
              </div>
              <motion.div variants={fadeUp} custom={8}>
                <Link to="/login">
                  <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 mt-4 group font-semibold">
                    {t('landing.get_started_today')}
                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </motion.div>
            </motion.div>

            <ScrollReveal direction="right">
              <Card className="p-8 border-border shadow-sm">
                <div className="space-y-6">
                  {stats.map((stat, index) => (
                    <ScrollReveal key={stat.id} delay={index * 0.15} direction="right">
                      <div className="flex items-start gap-4">
                        <ParallaxFloat>
                          <stat.icon className="h-7 w-7 text-chakra" aria-hidden="true" />
                        </ParallaxFloat>
                        <div>
                          <CountUp
                            target={stat.value}
                            className="text-4xl font-bold text-foreground"
                          />
                          <div className="text-sm font-medium text-foreground">{stat.label}</div>
                          <div className="text-sm text-muted-foreground">{t(`landing.stats.source.${stat.id}`)}{stat.recorded ? `, ${t('landing.stats.recorded')} ${stat.recorded}` : ""}</div>
                        </div>
                      </div>
                    </ScrollReveal>
                  ))}
                  <p className="text-sm text-muted-foreground border-t border-border pt-4">
                    {t('landing.stats.note')}
                  </p>
                </div>
              </Card>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Footer */}
      {/* Tricolour rule above the footer */}
      <div className="tricolor-bar w-full" aria-hidden="true" />

      </main>
      <footer className="bg-card border-t border-border py-16 lg:py-28">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            <div className="flex items-center justify-center gap-3 mb-4">
              <AshokaChakra size={28} animate={false} />
               <span className="text-lg font-bold text-chakra font-heading">{t('header.app_title')}</span>
             </div>
             <p className="text-sm text-muted-foreground">
               {t('landing.footer_tagline')}
             </p>
             <p className="text-sm text-muted-foreground mt-4">
               {t('landing.footer_copyright')}
             </p>
             <nav className="mt-4 flex items-center justify-center gap-5 text-sm" aria-label="Legal">
               <a href={`${import.meta.env.BASE_URL}privacy.html`} className="text-muted-foreground underline-offset-4 hover:text-chakra hover:underline">Privacy</a>
               <a href={`${import.meta.env.BASE_URL}terms.html`} className="text-muted-foreground underline-offset-4 hover:text-chakra hover:underline">Terms</a>
             </nav>
          </motion.div>
        </div>
      </footer>

      {/* Demo Audio Modal */}
      <Dialog open={demoOpen} onOpenChange={(open) => {
        setDemoOpen(open);
        if (!open && audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        }
      }}>
        <DialogContent className="max-w-2xl w-[95vw] p-6 bg-card border-border">
          <div className="flex flex-col items-center gap-6">
            <div className="text-center space-y-2">
               <h2 className="text-2xl font-bold">{t('landing.demo_title')}</h2>
               <p className="text-muted-foreground">{t('landing.demo_subtitle')}</p>
            </div>
            <audio
              ref={audioRef}
              src="/audio/Bhoomi_Aasha.mp3"
              controls
              autoPlay
              className="w-full"
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Index;

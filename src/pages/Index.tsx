import { useState, useRef } from "react";
import { Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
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

import heroFarmingImg from "@/assets/hero-farming.webp";
import heroFarmingMobile from "@/assets/hero-farming-mobile.webp";
import heroSunrise from "@/assets/hero-sunrise.webp";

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

      {/* Tricolour rule under the header */}
      <div className="tricolor-bar w-full" aria-hidden="true" />

      {/* Hero Section */}
      <section className="relative overflow-hidden pb-8 md:pb-16">
        {/* Photograph, full bleed, at its own aspect ratio: the hero follows the image */}
        <div className="relative w-full">
          <div className="relative w-full bg-muted">
            <img
              src={heroSunrise}
              alt={t('landing.hero_image_alt')}
              className="w-full h-auto"
              width={1600}
              height={900}
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
          {/* Chakra seal straddling the photo/cream boundary */}
          <div className="absolute left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2 z-10">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ duration: 1, type: "spring", stiffness: 100 }}
            >
              <div className="rounded-full bg-background p-1.5 md:p-2">
                <AshokaChakra size={72} className="md:hidden" />
                <AshokaChakra size={104} className="hidden md:block" />
              </div>
            </motion.div>
          </div>

          </div>
        <div className="container mx-auto px-4 relative z-10 pt-10 md:absolute md:top-[5%] md:right-[6%] md:w-[46%] md:px-0 md:pt-0 md:text-left">
          <div className="max-w-4xl mx-auto md:mx-0 space-y-3 md:space-y-3">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <div className="mb-1 md:mb-1 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground md:text-foreground">
                <span className="inline-flex items-center gap-2">
                  <svg width="16" height="11" viewBox="0 0 16 11" aria-hidden="true" className="shrink-0 rounded-[2px] ring-1 ring-black/10">
                    <rect width="16" height="3.67" y="0" fill="#FF9933" />
                    <rect width="16" height="3.67" y="3.67" fill="#FFFFFF" />
                    <rect width="16" height="3.67" y="7.33" fill="#138808" />
                    <circle cx="8" cy="5.5" r="1.2" fill="none" stroke="#000080" strokeWidth="0.5" />
                  </svg>
                  {t('landing.proudly_indian_badge')}
                </span>
              </div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-chakra leading-tight font-heading drop-shadow-sm"
            >
              {t('hero.title')}
              <motion.span
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.8, duration: 0.5 }}
                className="block text-chakra mt-2 md:mt-1"
              >
                {t('hero.subtitle')}
              </motion.span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="text-base md:text-lg text-muted-foreground md:text-foreground max-w-2xl mx-auto md:mx-0"
            >
              {t('hero.description')}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2 }}
              className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center md:justify-start pt-2 md:pt-2"
            >
              <Link to="/login">
                <Button size="lg" className="w-full sm:w-auto bg-primary text-primary-foreground hover:bg-primary/90 text-base px-6 md:px-5 group font-semibold">
                  {t('hero.cta')}
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto border-chakra text-chakra hover:bg-chakra hover:text-chakra-foreground text-base px-6 md:px-5 bg-card font-semibold"
                onClick={() => setDemoOpen(true)}
              >
                <Play className="mr-2 h-5 w-5" />
                {t('hero.demo')}
              </Button>
            </motion.div>

          </div>
        </div>
        </div>
        <div className="container mx-auto px-4 pb-2">
            {/* What the app actually holds, counted from its own datasets */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.4 }}
              className="flex flex-wrap items-center justify-center md:justify-start gap-x-6 gap-y-2 pt-4 text-sm text-muted-foreground"
            >
              {stats.map((stat) => (
                <span key={stat.id}>
                  <span className="font-semibold text-foreground">{stat.value}</span>{" "}
                  {stat.label.charAt(0).toLowerCase() + stat.label.slice(1)}
                </span>
              ))}
            </motion.div>
        </div>
      </section>

      {/* SMS-for-feature-phones banner */}
      <section className="py-16 lg:py-28 bg-muted/40 border-y border-border">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center gap-4 text-center md:flex-row md:text-left md:justify-between md:items-start">
            <div className="max-w-2xl">
              <Badge className="mb-2 text-sm bg-accent text-accent-foreground hover:bg-accent">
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
            <motion.h2 variants={fadeUp} custom={1} className="text-3xl lg:text-4xl font-bold mb-4 text-chakra font-heading">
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
                    <p className="text-sm text-muted-foreground leading-relaxed flex-1">{feature.description}</p>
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
              <motion.h2 variants={fadeUp} custom={0} className="text-3xl lg:text-4xl font-bold text-chakra font-heading">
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
                            className="text-4xl font-bold text-chakra"
                          />
                          <div className="text-sm font-medium text-foreground">{stat.label}</div>
                          <div className="text-sm text-muted-foreground">{stat.note}</div>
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

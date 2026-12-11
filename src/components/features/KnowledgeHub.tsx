import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlayCircle, BookOpen, Video, ExternalLink, Headphones, Image, FileText, Pause, Download } from "lucide-react";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { getAssetUrl } from "@/utils/assets";


export const KnowledgeHub = () => {
  const [playingPodcast, setPlayingPodcast] = useState<string | null>(null);

  const podcasts = [
    {
      id: "podcast-1",
      title: "Farm Intellect Boosts Yields",
      description: "Learn how AI-powered advisory systems help farmers increase crop yields through data-driven decisions",
      src: "/knowledge/podcasts/smart-crop-advisory-yields.m4a",
      duration: "~5 min",
      category: "AI Advisory"
    },
    {
      id: "podcast-2",
      title: "AI Plant Diagnosis & Market Alerts",
      description: "Discover how machine learning identifies plant diseases and provides real-time market intelligence",
      src: "/knowledge/podcasts/ai-plant-diagnosis-market.m4a",
      duration: "~5 min",
      category: "Disease Detection"
    }
  ];

  const infographics = [
    {
      id: "infographic-1",
      title: "Farm Intellect: Revolutionizing Agriculture",
      description: "Complete overview of AI-powered farming - from challenges to solutions, technology architecture, and future roadmap",
      src: "/knowledge/infographics/smart-crop-advisory.png",
      category: "Platform Overview"
    }
  ];

  const slides = [
    {
      id: "slides-1",
      title: "Smart Crop Intelligence - Executive Explainer",
      description: "Comprehensive presentation covering platform concept, features, architecture, and implementation roadmap",
      src: "/knowledge/slides/smart-crop-intelligence.pdf",
      pages: 13,
      category: "Project Overview"
    }
  ];

  const togglePodcast = (podcastId: string, audioSrc: string) => {
    const audio = document.getElementById(podcastId) as HTMLAudioElement;
    if (playingPodcast === podcastId) {
      audio?.pause();
      setPlayingPodcast(null);
    } else {
      // Pause any currently playing podcast
      if (playingPodcast) {
        const currentAudio = document.getElementById(playingPodcast) as HTMLAudioElement;
        currentAudio?.pause();
      }
      audio?.play();
      setPlayingPodcast(podcastId);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-primary/5 via-background to-accent/5">
        <CardHeader>
          <h1 className="flex items-center gap-2 text-2xl font-semibold leading-none tracking-tight">
            <BookOpen className="h-5 w-5 text-chakra" />
            Knowledge Hub (ज्ञान केंद्र)
          </h1>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Learn from expert farmers and agricultural scientists through podcasts, infographics, slides, and videos
          </p>
        </CardContent>
      </Card>

      <Tabs defaultValue="podcasts" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="podcasts" className="flex items-center gap-2">
            <Headphones className="h-4 w-4" />
            <span className="hidden sm:inline">Podcasts</span>
          </TabsTrigger>
          <TabsTrigger value="infographics" className="flex items-center gap-2">
            <Image className="h-4 w-4" />
            <span className="hidden sm:inline">Infographics</span>
          </TabsTrigger>
          <TabsTrigger value="slides" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">Slides</span>
          </TabsTrigger>
          <TabsTrigger value="videos" className="flex items-center gap-2">
            <Video className="h-4 w-4" />
            <span className="hidden sm:inline">Videos</span>
          </TabsTrigger>
        </TabsList>

        {/* Podcasts Tab */}
        <TabsContent value="podcasts" className="space-y-4">
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <Headphones className="h-5 w-5 text-chakra" />
            AI-Generated Podcasts
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {podcasts.map((podcast) => (
              <Card key={podcast.id} className="group hover:shadow-lg transition-all border-2 hover:border-primary/30">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div 
                      className={`p-4 rounded-full cursor-pointer transition-all ${
                        playingPodcast === podcast.id 
                          ? 'bg-primary text-primary-foreground animate-pulse' 
                          : 'bg-primary/10 hover:bg-primary/20'
                      }`}
                      onClick={() => togglePodcast(podcast.id, podcast.src)}
                    >
                      {playingPodcast === podcast.id ? (
                        <Pause className="h-8 w-8" />
                      ) : (
                        <PlayCircle className="h-8 w-8 text-chakra" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs bg-accent/20 text-accent-foreground px-2 py-0.5 rounded-full">
                          {podcast.category}
                        </span>
                        <span className="text-xs text-muted-foreground">{podcast.duration}</span>
                      </div>
                      <h4 className="font-semibold mb-2">{podcast.title}</h4>
                      <p className="text-sm text-muted-foreground">{podcast.description}</p>
                    </div>
                  </div>
                  <audio id={podcast.id} src={getAssetUrl(podcast.src)} onEnded={() => setPlayingPodcast(null)} />
                  <div className="mt-4">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full"
                      onClick={() => togglePodcast(podcast.id, podcast.src)}
                    >
                      {playingPodcast === podcast.id ? (
                        <>
                          <Pause className="h-4 w-4 mr-2" />
                          Pause
                        </>
                      ) : (
                        <>
                          <PlayCircle className="h-4 w-4 mr-2" />
                          Listen Now
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Infographics Tab */}
        <TabsContent value="infographics" className="space-y-4">
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <Image className="h-5 w-5 text-chakra" />
            Visual Guides & Infographics
          </h3>
          <div className="grid grid-cols-1 gap-6">
            {infographics.map((item) => (
              <Card key={item.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="relative">
                  <img 
                    src={getAssetUrl(item.src)} 
                    alt={item.title}
                    className="w-full h-auto object-contain cursor-pointer"
                    onClick={() => window.open(getAssetUrl(item.src), '_blank')}
                  />
                  <div className="absolute top-2 left-2 bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-medium">
                    {item.category}
                  </div>
                </div>
                <CardContent className="p-4">
                  <h4 className="font-semibold mb-2">{item.title}</h4>
                  <p className="text-sm text-muted-foreground mb-3">{item.description}</p>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => window.open(getAssetUrl(item.src), '_blank')}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View Full Size
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Slides Tab */}
        <TabsContent value="slides" className="space-y-4">
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <FileText className="h-5 w-5 text-chakra" />
            Presentation Slides
          </h3>
          <div className="grid grid-cols-1 gap-6">
            {slides.map((item) => (
              <Card key={item.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="p-4 rounded-lg bg-red-500/10">
                      <FileText className="h-12 w-12 text-red-500" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs bg-primary/20 text-chakra px-2 py-0.5 rounded-full">
                          {item.category}
                        </span>
                        <span className="text-xs text-muted-foreground">{item.pages} pages</span>
                      </div>
                      <h4 className="font-semibold text-lg mb-2">{item.title}</h4>
                      <p className="text-sm text-muted-foreground mb-4">{item.description}</p>
                      <div className="flex gap-2">
                        <Button 
                          variant="default"
                          size="sm"
                          onClick={() => window.open(getAssetUrl(item.src), '_blank')}
                        >
                          <ExternalLink className="h-4 w-4 mr-2" />
                          View PDF
                        </Button>
                        <Button 
                          variant="outline"
                          size="sm"
                          asChild
                        >
                          <a href={getAssetUrl(item.src)} download>
                            <Download className="h-4 w-4 mr-2" />
                            Download
                          </a>
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Videos Tab */}
        <TabsContent value="videos" className="space-y-4">
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <Video className="h-5 w-5 text-chakra" />
            Educational Videos
          </h3>
          <Card>
            <CardContent className="p-6 space-y-3 text-sm text-muted-foreground">
              <p>
                No videos are listed yet. A video entry here needs a link that was actually opened and
                checked to be about the crop or practice it claims, so we have not filled the grid with
                placeholders.
              </p>
              <p>
                Until then the podcasts, infographic and slide deck on the other tabs are the material
                that exists.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Community and support */}
      <Card>
        <CardHeader>
          <CardTitle>Community and support</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>
            No Telegram group or support number is configured for this deployment, so there is nothing
            to join from here. We are not linking a placeholder group or a phone number that nobody
            answers.
          </p>
          <p>
            To ask other farmers a question, use the collaboration hub. To reach an expert, use the
            advisory page.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

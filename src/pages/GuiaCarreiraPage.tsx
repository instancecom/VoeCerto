import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useCareerGuides,
  useCareerGuideWithSteps,
  useGuideStepProgress,
  useLastStartedCareerGuide,
} from '@/hooks/useCareerGuides';
import { useAuth } from '@/contexts/AuthContext';
import { usePlan } from '@/hooks/usePlan';
import airplaneSunsetImage from '@/assets/airplane-sunset.jpg';
import studyDeskImage from '@/assets/study-desk.jpg';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  ArrowRight, Plane, Loader2, Lock, BookOpen, Crown, Wrench, ChevronLeft, ChevronRight,
  Filter, Check, Target, ChevronDown, CheckCircle2, Clock3, MapPin,
} from 'lucide-react';


const getGuideCategory = (guide: any) => {
  const explicitCat = (guide?.category || '').toLowerCase().trim();
  if (['comissaria', 'piloto', 'mecanico'].includes(explicitCat)) {
    return explicitCat;
  }
  
  const text = `${guide?.title || ''} ${guide?.description || ''}`.toLowerCase();
  if (text.includes('comissar') || text.includes('bordo') || text.includes('aeromoça') || text.includes('cms')) {
    return 'comissaria';
  }
  if (text.includes('pilot') || text.includes(' pp') || text.includes(' pc') || text.includes('pla') || text.includes('voar') || text.includes('aviador') || text.includes('privado') || text.includes('comercial')) {
    return 'piloto';
  }
  if (text.includes('mecanic') || text.includes('mecânic') || text.includes('manuten') || text.includes('mma') || text.includes('oficina')) {
    return 'mecanico';
  }
  return 'geral';
};

const guideArtwork: Record<string, string[]> = {
  comissaria: ['/images/landing/photo-comissario.png', airplaneSunsetImage, '/images/landing/hero-bg.jpg'],
  piloto: ['/images/landing/photo-piloto.png', airplaneSunsetImage, '/images/landing/hero-bg.jpg'],
  mecanico: ['/images/landing/photo-mecanico.png', airplaneSunsetImage, '/images/landing/hero-bg.jpg'],
  geral: [studyDeskImage, airplaneSunsetImage, '/images/landing/hero-bg.jpg'],
};

const getGuideArtwork = (category: string, index: number) => {
  const artwork = guideArtwork[category] ?? guideArtwork.geral;
  return artwork[index % artwork.length];
};

interface CareerGuideRowProps {
  title: string;
  icon: React.ReactNode;
  guides: any[];
  navigate: any;
}

function CareerGuideRow({ title, icon, guides, navigate }: CareerGuideRowProps) {
  const sliderRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);

  const scroll = (direction: 'left' | 'right') => {
    if (sliderRef.current) {
      const { scrollLeft, clientWidth } = sliderRef.current;
      const scrollTo = direction === 'left' 
        ? scrollLeft - clientWidth * 0.75 
        : scrollLeft + clientWidth * 0.75;
      
      sliderRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
    }
  };

  const handleScroll = () => {
    if (sliderRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = sliderRef.current;
      const hasOverflow = scrollWidth > clientWidth + 5;
      setShowLeftArrow(hasOverflow && scrollLeft > 10);
      setShowRightArrow(hasOverflow && scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  useEffect(() => {
    const slider = sliderRef.current;
    if (slider) {
      slider.addEventListener('scroll', handleScroll);
      handleScroll();
      window.addEventListener('resize', handleScroll);
    }
    return () => {
      if (slider) {
        slider.removeEventListener('scroll', handleScroll);
      }
      window.removeEventListener('resize', handleScroll);
    };
  }, [guides]);

  useEffect(() => {
    const timer = setTimeout(() => {
      handleScroll();
    }, 150);
    return () => clearTimeout(timer);
  }, [guides]);

  if (!guides || guides.length === 0) return null;

  return (
    <div className="mb-12 relative w-full">
      {/* Row Title */}
      <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-border">
        <div className="text-primary shrink-0">{icon}</div>
        <h3 className="text-base md:text-lg font-bold text-foreground uppercase tracking-tight">
          {title}
        </h3>
        <span className="text-[10px] font-bold text-muted-foreground bg-muted border border-border px-2 py-0.5 rounded-[5px] shrink-0">
          {guides.length}
        </span>
        <div className="h-px flex-1 bg-border/50 hidden md:block" />
      </div>

      {/* Slider Container */}
      <div className="relative group/slider">

        {/* Left Arrow */}
        {showLeftArrow && (
          <button
            onClick={() => scroll('left')}
            className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-background/95 backdrop-blur-md border border-border shadow-md items-center justify-center text-muted-foreground hover:text-primary hover:bg-background transition-all hover:scale-110 opacity-0 group-hover/slider:opacity-100"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {/* Right Arrow */}
        {showRightArrow && (
          <button
            onClick={() => scroll('right')}
            className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-background/95 backdrop-blur-md border border-border shadow-md items-center justify-center text-muted-foreground hover:text-primary hover:bg-background transition-all hover:scale-110 opacity-0 group-hover/slider:opacity-100"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}

        {/* Scrollable Row */}
        <div
          ref={sliderRef}
          className="flex gap-4 overflow-x-auto scrollbar-none scroll-smooth py-3 px-1 -mx-1 -my-1"
        >
          {guides.map((guide, index) => {
            const category = getGuideCategory(guide);
            const CategoryIcon = category === 'mecanico' ? Wrench : Plane;
            return (
              <motion.div
                key={guide.id}
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05, duration: 0.35 }}
                className="flex-none w-[220px] sm:w-[245px] md:w-[270px]"
              >
                <button
                  type="button"
                  aria-label={`Abrir guia: ${guide.title}`}
                  onClick={() => navigate(`/guia-carreira/${guide.id}`)}
                  className="text-left w-full h-[300px] sm:h-[320px] md:h-[340px] rounded-lg border border-border/70 bg-primary shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group/card relative overflow-hidden cursor-pointer"
                >
                  <img
                    src={getGuideArtwork(category, index)}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover/card:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/55 to-primary/5" />
                  <div className="absolute inset-0 bg-gradient-to-r from-primary/30 to-transparent" />

                  <div className="relative z-10 flex h-full flex-col p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-primary/55 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                        <CategoryIcon className="h-3 w-3" />
                        {category === 'comissaria' ? 'Comissário' : category === 'piloto' ? 'Piloto' : category === 'mecanico' ? 'Mecânico' : 'Carreira'}
                      </span>
                      <span className="rounded-sm bg-accent px-2 py-1 text-[9px] font-extrabold uppercase tracking-widest text-accent-foreground shadow-sm">
                        Guia
                      </span>
                    </div>

                    <div className="mt-auto">
                      <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                        Sua próxima etapa
                      </p>
                      <h3 className="mb-2 text-base font-extrabold leading-snug text-white line-clamp-2">
                        {guide.title}
                      </h3>
                      {guide.description && (
                        <p className="mb-4 text-xs leading-relaxed text-white/75 line-clamp-2">
                          {guide.description}
                        </p>
                      )}
                      <div className="flex items-center justify-between border-t border-white/20 pt-3">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-white/90">
                          <BookOpen className="h-3.5 w-3.5 text-accent" />
                          Explorar guia
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-foreground transition-transform duration-200 group-hover/card:translate-x-1">
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function GuiaCarreiraPage() {
  const { data: guides, isLoading } = useCareerGuides();
  const { user, isPremium, isLoading: authLoading } = useAuth();
  const { data: lastStartedGuideId } = useLastStartedCareerGuide(user?.id);
  const { canAccessGuideContent } = usePlan();
  const navigate = useNavigate();

  const [selectedCategory, setSelectedCategory] = useState<'todos' | 'comissaria' | 'piloto' | 'mecanico' | 'geral'>('todos');
  const [selectedFeaturedId, setSelectedFeaturedId] = useState<string | null>(null);
  const [heroPaused, setHeroPaused] = useState(false);

  const activeGuides = guides?.filter(guide => guide.is_active) ?? [];
  const lastStartedGuide = activeGuides.find(guide => guide.id === lastStartedGuideId);
  const featuredGuide =
    activeGuides.find(guide => guide.id === selectedFeaturedId) ??
    lastStartedGuide ??
    activeGuides[0];
  const { data: featuredGuideDetails } = useCareerGuideWithSteps(featuredGuide?.id);
  const { data: featuredProgress } = useGuideStepProgress(featuredGuide?.id);
  const featuredCategory = featuredGuide ? getGuideCategory(featuredGuide) : 'geral';
  const featuredCategoryGuides = activeGuides.filter(guide => getGuideCategory(guide) === featuredCategory);
  const featuredImageIndex = featuredGuide
    ? featuredCategoryGuides.findIndex(guide => guide.id === featuredGuide.id)
    : 0;
  const featuredImage = getGuideArtwork(featuredCategory, featuredImageIndex);

  const featuredSteps = featuredGuideDetails?.steps ?? [];
  const completedStepIds = new Set(
    (featuredProgress ?? []).filter(item => item.completed).map(item => item.step_id),
  );
  const completedSteps = featuredSteps.filter(step => completedStepIds.has(step.id)).length;
  const progressPercent = featuredSteps.length
    ? Math.round((completedSteps / featuredSteps.length) * 100)
    : 0;
  const nextFeaturedStep = featuredSteps.find(step => !completedStepIds.has(step.id));

  useEffect(() => {
    if (heroPaused || activeGuides.length < 2) return;

    const interval = window.setInterval(() => {
      const currentIndex = activeGuides.findIndex(guide => guide.id === featuredGuide?.id);
      const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % activeGuides.length : 0;
      setSelectedFeaturedId(activeGuides[nextIndex]?.id ?? null);
    }, 7000);

    return () => window.clearInterval(interval);
  }, [guides, featuredGuide?.id, heroPaused]);

  // Free users can see guide structure but linked content is locked
  const hasAccess = true; // Everyone can see the guides list

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="pt-16 md:pt-20">
        <section
          className="relative min-h-[520px] overflow-hidden bg-[#08182f] text-white md:min-h-[480px]"
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
        >
          <div className="absolute inset-0">
            <img
              key={featuredImage}
              src={featuredImage}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-[70%_20%] opacity-70 md:object-[78%_25%]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#08182f] via-[#08182f]/90 to-[#08182f]/10" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#08182f]/80 via-transparent to-transparent" />
          </div>

          <div className="container relative z-10 mx-auto flex min-h-[520px] items-center px-4 py-10 md:min-h-[480px] md:px-8 md:py-12">
            <div className="grid w-full items-center gap-8 md:grid-cols-[minmax(0,1.15fr)_minmax(280px,.65fr)] lg:grid-cols-[minmax(0,1fr)_360px]">
              <motion.div
                key={featuredGuide?.id ?? 'empty'}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="max-w-2xl"
              >
                {lastStartedGuide && lastStartedGuide.id === featuredGuide?.id && (
                  <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold tracking-wide text-white/80 backdrop-blur-sm">
                    <MapPin className="h-3 w-3 text-amber-400" />
                    Continue de onde parou
                  </span>
                )}

                <h1 className="mb-4 max-w-xl text-[clamp(2.25rem,6vw,4.25rem)] font-black leading-[0.98] tracking-[-0.035em] text-white">
                  {featuredGuide?.title || 'Sua rota de carreira na aviação'}
                </h1>

                <p className="mb-7 max-w-lg text-sm font-medium leading-6 text-white/75 md:text-base">
                  {featuredGuide?.description || 'Roteiros estruturados para ajudar você a dar o próximo passo na aviação.'}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    size="lg"
                    variant="hero"
                    className="h-12 gap-2 rounded-full px-6 text-sm font-extrabold shadow-xl shadow-black/20"
                    onClick={() => featuredGuide
                      ? navigate(`/guia-carreira/${featuredGuide.id}`)
                      : document.getElementById('guias-section')?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    <BookOpen className="h-4 w-4" />
                    {lastStartedGuide && lastStartedGuide.id === featuredGuide?.id ? 'Continuar guia' : 'Abrir guia'}
                    {featuredGuide && <ArrowRight className="h-4 w-4" />}
                  </Button>
                  <button
                    type="button"
                    className="inline-flex h-12 items-center gap-2 rounded-full px-5 text-sm font-bold text-white/75 transition-colors hover:bg-white/10 hover:text-white"
                    onClick={() => document.getElementById('guias-section')?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    Ver todos
                    <ChevronDown className="h-4 w-4" />
                  </button>
                </div>

                {activeGuides.length > 1 && (
                  <div className="mt-8 flex items-center gap-2">
                    {activeGuides.slice(0, 5).map((guide) => (
                      <button
                        key={guide.id}
                        type="button"
                        aria-label={`Mostrar ${guide.title}`}
                        onClick={() => setSelectedFeaturedId(guide.id)}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          guide.id === featuredGuide?.id
                            ? 'w-8 bg-amber-400'
                            : 'w-3 bg-white/35 hover:bg-white/70'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </motion.div>

              {featuredGuide && (
                <motion.div
                  key={`status-${featuredGuide.id}`}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.45, delay: 0.08 }}
                  className="hidden rounded-xl border border-white/15 bg-[#071328]/80 p-5 shadow-2xl backdrop-blur-lg md:block"
                >
                  <div className="mb-5 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
                      Seu progresso
                    </span>
                    <span className="rounded-full bg-amber-400 px-2.5 py-1 text-xs font-black text-[#071328]">
                      {progressPercent}%
                    </span>
                  </div>

                  <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPercent}%` }}
                      transition={{ duration: 0.6 }}
                      className="h-full rounded-full bg-amber-400"
                    />
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-amber-400">
                        <CheckCircle2 className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs text-white/50">Etapas concluídas</p>
                        <p className="mt-0.5 text-sm font-bold text-white">
                          {completedSteps} de {featuredSteps.length || 0}
                        </p>
                      </div>
                    </div>

                    {nextFeaturedStep && (
                      <div className="flex items-start gap-3 border-t border-white/10 pt-4">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sky-300">
                          <Target className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs text-white/50">Próxima etapa</p>
                          <p className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug text-white">
                            {nextFeaturedStep.title}
                          </p>
                          {nextFeaturedStep.estimated_time && (
                            <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-white/50">
                              <Clock3 className="h-3 w-3" />
                              {nextFeaturedStep.estimated_time}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </section>

        {/* Guides list - visible to all, content links locked for non-Tripulante+ */}
        <section id="guias-section" className="py-16 md:py-24 overflow-hidden">
          <div className="container mx-auto px-4 md:px-8">
            <div className="max-w-7xl mx-auto">
              <div className="mb-12 pl-2">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="text-left"
                >
                  <h2 className="text-2xl md:text-3xl font-black tracking-tight text-foreground mb-2 flex items-center gap-3">
                    Guias Disponíveis
                    {!isLoading && guides && guides.length > 0 && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="icon" 
                            className={`h-9 w-9 rounded-[5px] transition-all relative ${
                              selectedCategory !== 'todos' 
                              ? 'border-primary bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary' 
                              : 'bg-card border-border hover:bg-muted text-foreground'
                            }`}
                          >
                            <Filter className="w-4 h-4" />
                            {selectedCategory !== 'todos' && (
                              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-primary rounded-full border-2 border-background animate-pulse" />
                            )}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-64 p-2 rounded-[5px] border-border backdrop-blur-md bg-card/95 shadow-xl">
                          <DropdownMenuLabel className="px-2 pb-2 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                            Filtrar por Categoria
                          </DropdownMenuLabel>
                          <DropdownMenuSeparator className="bg-border/50 mb-1" />
                          <div className="space-y-1">
                            {[
                              { value: 'todos', label: 'Todas as Categorias', emoji: '✨', count: guides.filter(g => g.is_active).length },
                              { value: 'comissaria', label: 'Comissários', emoji: '✈️', count: guides.filter(g => g.is_active && getGuideCategory(g) === 'comissaria').length },
                              { value: 'piloto', label: 'Pilotos', emoji: '🛫', count: guides.filter(g => g.is_active && getGuideCategory(g) === 'piloto').length },
                              { value: 'mecanico', label: 'Mecânicos', emoji: '🔧', count: guides.filter(g => g.is_active && getGuideCategory(g) === 'mecanico').length },
                              { value: 'geral', label: 'Geral / Dicas', emoji: '📚', count: guides.filter(g => g.is_active && getGuideCategory(g) === 'geral').length }
                            ].map(cat => (
                              <DropdownMenuItem
                                key={cat.value}
                                onClick={() => setSelectedCategory(cat.value as any)}
                                className={`flex items-center gap-3 cursor-pointer py-2 px-2.5 rounded-[5px] transition-all ${
                                  selectedCategory === cat.value 
                                  ? 'bg-primary/10 text-primary font-semibold focus:bg-primary/15 focus:text-primary' 
                                  : 'text-foreground/80 font-medium focus:bg-accent focus:text-accent-foreground'
                                }`}
                              >
                                <span className="text-base shrink-0">{cat.emoji}</span>
                                <span className="flex-1 text-sm truncate">{cat.label}</span>
                                <span className="text-[10px] font-bold text-muted-foreground bg-muted border border-border px-1.5 py-0.5 rounded-[5px] shrink-0">
                                  {cat.count}
                                </span>
                                {selectedCategory === cat.value && (
                                  <Check className="w-4 h-4 text-primary shrink-0" />
                                )}
                              </DropdownMenuItem>
                            ))}
                          </div>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </h2>
                  <p className="text-muted-foreground text-sm md:text-base font-medium">
                    Escolha um guia e siga o passo a passo rumo à sua meta
                  </p>
                </motion.div>
              </div>

              {isLoading ? (
                <div className="flex flex-col gap-10">
                  {[1, 2].map(rowIndex => (
                    <div key={rowIndex} className="space-y-4 pl-2">
                      <Skeleton className="h-6 w-48 bg-slate-800 rounded" />
                      <div className="flex gap-6 overflow-hidden py-2">
                        {[1, 2, 3, 4].map(i => (
                          <Skeleton key={i} className="h-[270px] sm:h-[310px] md:h-[340px] w-[200px] sm:w-[260px] md:w-[310px] shrink-0 rounded-xl" />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : guides?.length === 0 ? (
                <div className="text-center py-20 bg-muted/30 rounded-[5px] pl-2">
                  <BookOpen className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
                  <p className="text-muted-foreground font-medium">Nenhum guia disponível no momento.</p>
                </div>
              ) : (() => {
                const comissariaGuides = guides?.filter(g => g.is_active && getGuideCategory(g) === 'comissaria') || [];
                const pilotoGuides = guides?.filter(g => g.is_active && getGuideCategory(g) === 'piloto') || [];
                const mecanicoGuides = guides?.filter(g => g.is_active && getGuideCategory(g) === 'mecanico') || [];
                const geralGuides = guides?.filter(g => g.is_active && getGuideCategory(g) === 'geral') || [];

                const hasVisibleGuides = guides && (
                  (selectedCategory === 'todos' && guides.some(g => g.is_active)) ||
                  (selectedCategory === 'comissaria' && comissariaGuides.length > 0) ||
                  (selectedCategory === 'piloto' && pilotoGuides.length > 0) ||
                  (selectedCategory === 'mecanico' && mecanicoGuides.length > 0) ||
                  (selectedCategory === 'geral' && geralGuides.length > 0)
                );

                if (!hasVisibleGuides) {
                  return (
                    <div className="text-center py-20 bg-muted/20 rounded-[5px] pl-2 border border-slate-800/50">
                      <BookOpen className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                      <p className="text-slate-400 font-medium text-sm">Nenhum guia encontrado nesta categoria no momento.</p>
                    </div>
                  );
                }

                return (
                  <div className="flex flex-col gap-4">
                    {(selectedCategory === 'todos' || selectedCategory === 'comissaria') && (
                      <CareerGuideRow
                        title="Comissários de Bordo"
                        icon={<Plane className="w-5 h-5 -rotate-45 text-primary" />}
                        guides={comissariaGuides}
                        navigate={navigate}
                      />
                    )}

                    {(selectedCategory === 'todos' || selectedCategory === 'piloto') && (
                      <CareerGuideRow
                        title="Pilotos"
                        icon={<Plane className="w-5 h-5 -rotate-45 text-primary" />}
                        guides={pilotoGuides}
                        navigate={navigate}
                      />
                    )}

                    {(selectedCategory === 'todos' || selectedCategory === 'mecanico') && (
                      <CareerGuideRow
                        title="Mecânicos de Voo"
                        icon={<Wrench className="w-5 h-5 text-primary" />}
                        guides={mecanicoGuides}
                        navigate={navigate}
                      />
                    )}

                    {(selectedCategory === 'todos' || selectedCategory === 'geral') && (
                      <CareerGuideRow
                        title="Geral / Dicas de Carreira"
                        icon={<BookOpen className="w-5 h-5 text-primary" />}
                        guides={geralGuides}
                        navigate={navigate}
                      />
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

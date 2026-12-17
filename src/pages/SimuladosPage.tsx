import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plane, BookOpen, Crown, ArrowRight, Timer, Zap, Layers, ShieldCheck, Lock, BadgeCheck, Users, Sparkles, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { usePlan } from '@/hooks/usePlan';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { PageTransition } from '@/components/PageTransition';
import { Skeleton } from '@/components/ui/skeleton';
import { getDrivePreviewUrl } from '@/lib/media-utils';
import airplaneSunsetImage from '@/assets/airplane-sunset.jpg';
import studyDeskImage from '@/assets/study-desk.jpg';

interface BlockInfo {
  id: string;
  name: string;
}

interface ProfessionWithBlocks {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  is_active: boolean | null;
  active_modes: string[] | null;
  total_time: number | null;
  image_url: string | null;
  block_count: number;
  question_count: number;
  blocks: BlockInfo[];
}

const getProfessionArtwork = (profession: ProfessionWithBlocks, index: number) => {
  const identity = `${profession.slug} ${profession.name}`.toLowerCase();

  if (identity.includes('comiss')) return '/images/landing/photo-comissario.png';
  if (identity.includes('pilot')) return '/images/landing/photo-piloto.png';
  if (identity.includes('mecânic') || identity.includes('mecanic') || identity.includes('manuten')) {
    return '/images/landing/photo-mecanico.png';
  }

  return index % 2 === 0 ? airplaneSunsetImage : studyDeskImage;
};

export default function SimuladosPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { canAccessModoLivre, canAccessModoBloco, canAccessModoBanca, currentPlan } = usePlan();
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [selectedProfession, setSelectedProfession] = useState<ProfessionWithBlocks | null>(null);
  
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);

  const scroll = (direction: 'left' | 'right') => {
    try {
      if (scrollContainerRef.current) {
        const { scrollLeft, clientWidth } = scrollContainerRef.current;
        const scrollTo = direction === 'left' 
          ? scrollLeft - clientWidth * 0.75 
          : scrollLeft + clientWidth * 0.75;
        scrollContainerRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
      }
    } catch (e) {
      console.error('Error scrolling:', e);
    }
  };

  const handleScroll = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      const hasOverflow = scrollWidth > clientWidth + 5;
      setShowLeftArrow(hasOverflow && scrollLeft > 10);
      setShowRightArrow(hasOverflow && scrollLeft < scrollWidth - clientWidth - 10);
    }
  };
  
  // Modais de conversão
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<'banca' | 'bloco'>('banca');

  const { data: professions, isLoading } = useQuery({
    queryKey: ['professions-with-blocks'],
    queryFn: async () => {
      try {
        const { data: cats, error } = await supabase
          .from('categories')
          .select('*')
          .eq('is_active', true)
          .order('display_order', { ascending: true });

        if (error) throw error;

        const resultsMap: Record<string, { blocks: BlockInfo[], questionCount: number }> = {};
        
        await Promise.all((cats || []).map(async (cat) => {
          const [blocksRes, questionsRes] = await Promise.all([
            supabase.from('subcategories').select('id, name').eq('category_id', cat.id).order('name').limit(100),
            supabase.from('questions').select('*', { count: 'exact', head: true }).eq('category_id', cat.id)
          ]);
          
          resultsMap[cat.id] = {
            blocks: (blocksRes.data || []).map(b => ({ id: b.id, name: b.name })),
            questionCount: questionsRes.count || 0
          };
        }));

        return (cats || [])
          .map(cat => ({
            ...cat,
            block_count: resultsMap[cat.id]?.blocks.length || 0,
            question_count: resultsMap[cat.id]?.questionCount || 0,
            blocks: resultsMap[cat.id]?.blocks || [],
          }))
          .filter(cat => cat.question_count > 0) as ProfessionWithBlocks[];
      } catch (err) {
        console.error('Error fetching professions with blocks:', err);
        return [];
      }
    },
  });

  useEffect(() => {
    const slider = scrollContainerRef.current;
    if (slider) {
      slider.addEventListener('scroll', handleScroll);
      handleScroll();
      window.addEventListener('resize', handleScroll);
    }
    return () => {
      if (slider) slider.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [professions]);

  useEffect(() => {
    const timer = setTimeout(() => handleScroll(), 150);
    return () => clearTimeout(timer);
  }, [professions]);

  const handleStartSimulado = (professionId: string, mode: string) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    if (mode === 'banca_anac' && !canAccessModoBanca) {
      setUpgradeReason('banca');
      setShowUpgradeModal(true);
      return;
    }
    
    navigate(`/simulado-profissao/${professionId}?modo=${mode}`);
  };

  const handleOpenBlockSelection = (profession: ProfessionWithBlocks) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    if (!canAccessModoBloco) {
      setUpgradeReason('bloco');
      setShowUpgradeModal(true);
      return;
    }
    setSelectedProfession(profession);
    setBlockDialogOpen(true);
  };

  const availableProfessions = professions ?? [];
  const totalQuestions = availableProfessions.reduce((total, profession) => total + profession.question_count, 0);

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        <Header />

        <section className="relative min-h-[470px] overflow-hidden bg-[#08182f] text-white md:min-h-[440px]">
          <div className="absolute inset-0">
            <img
              src={airplaneSunsetImage}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-[center_45%] opacity-70"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#08182f] via-[#08182f]/85 to-[#08182f]/15" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#08182f]/65 via-transparent to-transparent" />
          </div>

          <div className="container relative z-10 mx-auto flex min-h-[470px] items-center px-4 py-10 md:min-h-[440px] md:px-8">
            <div className="grid w-full items-center gap-8 md:grid-cols-[minmax(0,1.15fr)_minmax(260px,.65fr)] lg:grid-cols-[minmax(0,1fr)_340px]">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="max-w-2xl"
              >
                <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold tracking-wide text-white/85 backdrop-blur-sm">
                  <BadgeCheck className="h-3.5 w-3.5 text-amber-400" />
                  Preparação alinhada aos padrões reais da ANAC
                </span>
                <h1 className="mb-4 max-w-xl text-[clamp(2.25rem,6vw,4rem)] font-black leading-[0.98] tracking-[-0.035em] text-white">
                  Simulados por área, no formato da prova da ANAC
                </h1>
                <p className="mb-7 max-w-lg text-sm font-medium leading-6 text-white/75 md:text-base">
                  Escolha sua carreira e pratique no Modo Banca, Livre ou por Bloco, no seu ritmo.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    size="lg"
                    variant="hero"
                    className="h-12 gap-2 rounded-full px-6 text-sm font-extrabold shadow-xl shadow-black/20"
                    onClick={() => document.getElementById('areas')?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    Explorar simulados <ArrowRight className="h-4 w-4" />
                  </Button>
                  <button
                    type="button"
                    className="inline-flex h-12 items-center gap-2 rounded-full px-5 text-sm font-bold text-white/75 transition-colors hover:bg-white/10 hover:text-white"
                    onClick={() => document.getElementById('areas')?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    Ver áreas disponíveis <ChevronDown className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>

              <motion.aside
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45, delay: 0.08 }}
                className="hidden rounded-xl border border-white/15 bg-[#071328]/80 p-5 shadow-2xl backdrop-blur-lg md:block"
              >
                <p className="mb-5 text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
                  Seu centro de treinamento
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    {isLoading ? (
                      <Skeleton className="h-9 w-14 bg-white/15" aria-label="Carregando áreas" />
                    ) : (
                      <p className="text-3xl font-black tracking-tight text-white">{availableProfessions.length}</p>
                    )}
                    <p className="mt-1 text-xs text-white/55">áreas disponíveis</p>
                  </div>
                  <div>
                    {isLoading ? (
                      <Skeleton className="h-9 w-20 bg-white/15" aria-label="Carregando questões" />
                    ) : (
                      <p className="text-3xl font-black tracking-tight text-white">{totalQuestions.toLocaleString('pt-BR')}</p>
                    )}
                    <p className="mt-1 text-xs text-white/55">questões ativas</p>
                  </div>
                </div>
                <div className="mt-5 border-t border-white/10 pt-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white/85">
                    <Timer className="h-4 w-4 text-amber-400" />
                    3 modos de treinamento
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-white/55">
                    Simule a prova completa, pratique livremente ou foque em um bloco específico.
                  </p>
                </div>
              </motion.aside>
            </div>
          </div>
        </section>

        <section id="areas" className="overflow-hidden py-12 md:py-16">
          <div className="container mx-auto px-4 md:px-8">
            <div className="mb-8 flex items-end justify-between gap-5">
              <div>
                <h2 className="text-2xl font-black tracking-tight text-foreground md:text-3xl">Escolha sua área</h2>
                <p className="mt-2 text-sm font-medium text-muted-foreground">
                  Selecione uma profissão para ver os modos de simulado disponíveis.
                </p>
              </div>
              <div className="hidden shrink-0 items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground md:flex">
                <BadgeCheck className="h-4 w-4 text-success" />
                Questões baseadas nos padrões reais da ANAC
              </div>
            </div>

            {/* Profession carousel */}
            {isLoading ? (
              <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-none">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-[390px] w-[270px] shrink-0 rounded-xl bg-slate-200 dark:bg-slate-800 md:w-[290px]" />
                ))}
              </div>
            ) : professions?.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border py-16 text-center">
                <BookOpen className="mx-auto mb-4 h-10 w-10 text-muted-foreground/50" />
                <p className="font-medium text-muted-foreground">Nenhum simulado disponível no momento.</p>
              </div>
            ) : (
              <div className="relative group/slider">

                {showLeftArrow && (
                  <button
                    onClick={() => scroll('left')}
                    className="absolute -left-4 top-1/2 z-30 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#071328]/90 text-white shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:bg-[#071328] group-hover/slider:md:flex"
                    aria-label="Rolar simulados para a esquerda"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                )}

                {showRightArrow && (
                  <button
                    onClick={() => scroll('right')}
                    className="absolute -right-4 top-1/2 z-30 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#071328]/90 text-white shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:bg-[#071328] group-hover/slider:md:flex"
                    aria-label="Rolar simulados para a direita"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                )}

                <div
                  ref={scrollContainerRef}
                  className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-5 scrollbar-none"
                >
                  {availableProfessions.map((profession, index) => (
                    <motion.div
                      key={profession.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: Math.min(index * 0.05, 0.25) }}
                      className="w-[270px] flex-none snap-start sm:w-[290px] md:w-[300px]"
                    >
                      <article className="group/card relative flex h-[430px] flex-col overflow-hidden rounded-xl border border-white/10 bg-[#08182f] text-white shadow-lg shadow-slate-950/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                        <img
                          src={getProfessionArtwork(profession, index)}
                          alt=""
                          aria-hidden="true"
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover/card:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#08182f] via-[#08182f]/85 to-[#08182f]/15" />
                        <div className="absolute inset-0 bg-gradient-to-r from-[#08182f]/35 to-transparent" />

                        <div className="relative z-10 flex h-full flex-col p-4 sm:p-5">
                          <div className="flex items-start justify-between gap-3">
                            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#071328]/55 px-2.5 py-1.5 text-[10px] font-semibold text-white/90 backdrop-blur-sm">
                              {profession.image_url ? (
                                <>
                                  <img
                                    src={getDrivePreviewUrl(profession.image_url)}
                                    alt=""
                                    className="h-5 w-5 object-contain"
                                    onError={(event) => {
                                      event.currentTarget.classList.add('hidden');
                                      event.currentTarget.nextElementSibling?.classList.remove('hidden');
                                    }}
                                  />
                                  <span aria-hidden="true" className="hidden text-base leading-none">{profession.icon || '✈️'}</span>
                                </>
                              ) : (
                                <span aria-hidden="true" className="text-base leading-none">{profession.icon || '✈️'}</span>
                              )}
                              Simulado
                            </span>
                            <Badge variant="outline" className="shrink-0 rounded-full border-white/25 bg-white/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-white">
                              {profession.block_count} {profession.block_count === 1 ? 'bloco' : 'blocos'}
                            </Badge>
                          </div>

                          <div className="mt-auto">
                            <h3 className="mb-2 line-clamp-2 text-lg font-extrabold leading-snug text-white">
                              {profession.name}
                            </h3>
                            <p className="mb-4 line-clamp-2 min-h-10 text-xs leading-relaxed text-white/75">
                              {profession.description || 'Treine os conhecimentos desta área com questões baseadas nos padrões reais da ANAC.'}
                            </p>

                            <div className="mb-4 flex items-center gap-4 text-[10px] font-semibold text-white/70">
                              <span className="inline-flex items-center gap-1.5">
                                <Layers className="h-3.5 w-3.5 text-amber-400" />
                                {profession.question_count.toLocaleString('pt-BR')} questões
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <Timer className="h-3.5 w-3.5 text-amber-400" />
                                {profession.total_time || 120} min
                              </span>
                            </div>

                            <div className="space-y-1.5 border-t border-white/20 pt-3">
                          {profession.active_modes?.includes('banca_anac') && (
                            <Button
                              variant="outline"
                              size="sm"
                              className={`group/mode h-9 w-full justify-start rounded-lg border-white/20 bg-white/10 px-3 text-left text-xs font-semibold text-white transition-colors hover:bg-white/20 hover:text-white ${!canAccessModoBanca ? 'opacity-75' : ''}`}
                              onClick={() => handleStartSimulado(profession.id, 'banca_anac')}
                            >
                              <Timer className={`mr-2 h-4 w-4 ${canAccessModoBanca ? 'text-amber-400' : 'text-white/50'}`} />
                              Modo Banca
                              {!canAccessModoBanca
                                ? <Lock className="ml-auto h-3.5 w-3.5 text-white/55" />
                                : <ArrowRight className="ml-auto h-4 w-4 opacity-0 transition-opacity group-hover/mode:opacity-100" />}
                            </Button>
                          )}
                          {profession.active_modes?.includes('livre') && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="group/mode h-9 w-full justify-start rounded-lg border-white/20 bg-white/10 px-3 text-left text-xs font-semibold text-white transition-colors hover:bg-white/20 hover:text-white"
                              onClick={() => handleStartSimulado(profession.id, 'livre')}
                            >
                              <Zap className="mr-2 h-4 w-4 text-amber-400" />
                              Modo Livre
                              <ArrowRight className="ml-auto h-4 w-4 opacity-0 transition-opacity group-hover/mode:opacity-100" />
                            </Button>
                          )}
                          {profession.block_count > 0 && (
                            <Button
                              variant="outline"
                              size="sm"
                              className={`group/mode h-9 w-full justify-start rounded-lg border-white/20 bg-white/10 px-3 text-left text-xs font-semibold text-white transition-colors hover:bg-white/20 hover:text-white ${!canAccessModoBloco ? 'opacity-75' : ''}`}
                              onClick={() => handleOpenBlockSelection(profession)}
                            >
                              <Layers className={`mr-2 h-4 w-4 ${canAccessModoBloco ? 'text-amber-400' : 'text-white/50'}`} />
                              Modo Bloco
                              {!canAccessModoBloco
                                ? <Lock className="ml-auto h-3.5 w-3.5 text-white/55" />
                                : <ArrowRight className="ml-auto h-4 w-4 opacity-0 transition-opacity group-hover/mode:opacity-100" />}
                            </Button>
                          )}
                              {!profession.active_modes?.length && profession.block_count === 0 && (
                                <p className="text-xs text-white/65">Nenhum modo disponível para esta área.</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </article>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {currentPlan !== 'completo' && (
          <section className="py-12 md:py-16">
            <div className="container mx-auto px-4 md:px-8">
              <div className="relative overflow-hidden rounded-2xl bg-[#08182f] p-6 text-white md:p-10">
                <img
                  src={airplaneSunsetImage}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full object-cover opacity-20"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#08182f] via-[#08182f]/95 to-[#08182f]/55" />
                <div className="relative z-10 flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
                  <div className="max-w-2xl">
                    <div className="mb-3 flex items-center gap-2">
                      <Crown className="h-5 w-5 fill-amber-400/20 text-amber-400" />
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">Plano Completo</span>
                    </div>
                    <h3 className="mb-2 text-2xl font-black tracking-tight md:text-3xl">
                      Mais recursos para sua preparação
                    </h3>
                    <p className="text-sm font-medium leading-relaxed text-white/70">
                      Modo Banca ilimitado, Mike IA no simulado (até 10 msgs/questão e 80/dia), progresso completo e histórico para estudar com foco.
                    </p>
                  </div>
                  <Button
                    variant="hero"
                    size="lg"
                    asChild
                    className="h-11 shrink-0 rounded-full px-6 text-sm font-bold"
                  >
                    <Link to="/premium">Conhecer o Completo <ArrowRight className="ml-1 h-4 w-4" /></Link>
                  </Button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Modal de Autenticação */}
        <Dialog open={showAuthModal} onOpenChange={setShowAuthModal}>
          <DialogContent className="max-w-md rounded-[5px] p-0 overflow-hidden border-none shadow-2xl">
            <div className="bg-gradient-to-br from-primary via-primary to-primary/90 p-8 text-white relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Plane className="w-24 h-24 rotate-12" />
              </div>
              <div className="w-16 h-16 rounded-[5px] bg-white/10 backdrop-blur-sm flex items-center justify-center mb-6 border border-white/20">
                <Users className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-black mb-2 tracking-tight uppercase">Sua jornada começa aqui</h3>
              <p className="text-white/70 text-sm font-medium leading-relaxed">Crie sua conta gratuita em segundos para salvar seu progresso e acessar o Modo Livre.</p>
            </div>
            <div className="p-8 space-y-4 bg-white">
              <div className="space-y-3">
                <Button variant="hero" className="w-full h-12 rounded-[5px] font-bold text-base shadow-lg shadow-primary/20" onClick={() => navigate('/auth')}>
                  Criar minha conta agora <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
                <Button variant="outline" className="w-full h-12 rounded-[5px] font-bold border-border/60 hover:bg-muted" onClick={() => setShowAuthModal(false)}>
                  Talvez mais tarde
                </Button>
              </div>
              <p className="text-[10px] text-center text-muted-foreground uppercase font-bold tracking-widest pt-2">Já tem conta? <span className="text-primary cursor-pointer hover:underline" onClick={() => navigate('/auth')}>Entrar</span></p>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal de Upgrade */}
        <Dialog open={showUpgradeModal} onOpenChange={setShowUpgradeModal}>
          <DialogContent className="max-w-md rounded-[5px] p-0 overflow-hidden border-none shadow-2xl">
            <div className="bg-gradient-to-br from-accent via-accent to-accent/90 p-8 text-accent-foreground relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Crown className="w-24 h-24 rotate-12" />
              </div>
              <div className="w-16 h-16 rounded-[5px] bg-black/5 backdrop-blur-sm flex items-center justify-center mb-6 border border-black/10">
                <Sparkles className="w-8 h-8 text-accent-foreground" />
              </div>
              <h3 className="text-2xl font-black mb-2 tracking-tight uppercase">
                {upgradeReason === 'banca' ? 'Modo Banca sem o limite diário' : 'Desbloqueie o Modo Bloco'}
              </h3>
              <p className="text-accent-foreground/70 text-sm font-bold leading-relaxed">
                {upgradeReason === 'banca'
                  ? 'No Gratuito, o Modo Banca é 1 simulado por dia. No Completo, ele é ilimitado — com questões baseadas nos padrões reais da ANAC e o Mike IA no simulado.'
                  : 'O Modo Bloco é do plano Completo, com questões baseadas nos padrões reais da ANAC e o Mike IA no simulado.'}
              </p>
            </div>
            <div className="p-8 bg-white">
              <div className="space-y-4 mb-6">
                {[
                  'Modo Banca ilimitado, no formato da prova da ANAC',
                  'Mike IA no simulado (até 10 msgs/questão e 80/dia)',
                  'Progresso completo e histórico',
                  'Diagnóstico de Desempenho com Mike (após 3 simulados concluídos e 7 dias de cadastro)',
                  'Insígnias além do Bronze, até Platina, + Selo de honra ao mérito no LinkedIn'
                ].map((feature, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-success/10 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-3 h-3 text-success" />
                    </div>
                    <span className="text-sm font-bold text-foreground/80">{feature}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-3">
                <Button variant="hero" className="w-full h-12 rounded-[5px] font-bold text-base bg-accent text-accent-foreground hover:bg-accent/90 shadow-lg shadow-accent/20 border-none" onClick={() => navigate('/premium')}>
                   Assinar o Completo <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
                <Button variant="ghost" className="w-full h-12 rounded-[5px] font-bold text-muted-foreground" onClick={() => setShowUpgradeModal(false)}>
                  Agora não, quero continuar grátis
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={blockDialogOpen} onOpenChange={setBlockDialogOpen}>
          <DialogContent className="rounded-[5px]">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold">Seleção de Bloco</DialogTitle>
              <DialogDescription className="text-xs uppercase font-bold tracking-widest text-muted-foreground">Escolha o conteúdo específico para treinar</DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-6 max-h-[60vh] overflow-y-auto pr-2">
              {selectedProfession?.blocks?.length === 0 && (
                <p className="text-muted-foreground text-sm italic py-8 text-center bg-muted/20 rounded-[5px]">Nenhum bloco disponível para esta profissão.</p>
              )}
              {selectedProfession?.blocks?.map(block => (
                <Button
                  key={block.id}
                  variant="outline"
                  className="w-full justify-start text-left h-auto py-4 px-5 rounded-[5px] border-border/50 hover-yellow group transition-all"
                  onClick={() => {
                    setBlockDialogOpen(false);
                    navigate(`/simulado-profissao/${selectedProfession.id}?modo=bloco&bloco_id=${block.id}&nome_bloco=${encodeURIComponent(block.name)}`);
                  }}
                >
                  <div className="flex items-center w-full">
                    <div className="w-10 h-10 rounded-[5px] bg-muted flex items-center justify-center mr-4 group-hover:bg-primary/10 transition-colors">
                      <Layers className="w-5 h-5 text-muted-foreground group-hover:text-primary" />
                    </div>
                    <span className="font-bold text-foreground text-sm flex-1">{block.name}</span>
                    <ArrowRight className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </Button>
              ))}
            </div>
          </DialogContent>
        </Dialog>

        <Footer />
      </div>

    </PageTransition>
  );
}

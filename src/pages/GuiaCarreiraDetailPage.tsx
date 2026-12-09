import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import {
  useCareerGuideWithSteps,
  useGuideStepProgress,
  useToggleStepProgress,
  useUpdateGuideStepChecklist,
  type CareerGuideStep,
} from '@/hooks/useCareerGuides';
import { useSimuladoOptions } from '@/hooks/useGuiaEtapas';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { usePlan } from '@/hooks/usePlan';
import {
  ArrowLeft, ArrowRight, BookOpen, GraduationCap, CheckCircle2, Lock, Crown, Plane, Sparkles,
  PlayCircle, MapPin, Navigation, ListFilter, Map as MapIcon, X, Check,
  Clock3, CircleDollarSign, FileText, Target, ListChecks, Link as LinkIcon, Lightbulb, ExternalLink, Rocket,
} from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';

function useMicrocourseMap() {
  return useQuery({
    queryKey: ['microcourse-map'],
    queryFn: async () => {
      const { data } = await supabase.from('microcourses').select('id, title').eq('is_active', true);
      return new Map((data || []).map(m => [m.id, m.title]));
    },
  });
}

export default function GuiaCarreiraDetailPage() {
  const { guideId } = useParams<{ guideId: string }>();
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const { canAccessGuideContent } = usePlan();
  const { data: guide, isLoading } = useCareerGuideWithSteps(guideId);
  const { data: progress } = useGuideStepProgress(guideId);
  const toggleProgress = useToggleStepProgress();
  const { data: simuladoOptions } = useSimuladoOptions();
  const { data: microcourseMap } = useMicrocourseMap();
  const updateChecklist = useUpdateGuideStepChecklist();

  // Visualização: 'map' (Rota de Voo com Pins) ou 'list' (Visão em Lista)
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');

  // Modal para detalhar a etapa ao clicar no Pin
  const [selectedStepModal, setSelectedStepModal] = useState<{ step: CareerGuideStep; index: number } | null>(null);

  // Modal para conversão/login se o usuário não autenticado tentar fazer check
  const [showAuthModal, setShowAuthModal] = useState(false);
  const isStepModalOpen = Boolean(selectedStepModal);

  useEffect(() => {
    if (!isStepModalOpen) return;

    const bodyOverflow = document.body.style.overflow;
    const documentOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = bodyOverflow;
      document.documentElement.style.overflow = documentOverflow;
    };
  }, [isStepModalOpen]);

  const handleToggleStep = (stepId: string, currentCompleted: boolean) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    toggleProgress.mutate({ stepId, guideId: guideId!, completed: !currentCompleted });
  };

  const completedStepIds = new Set((progress || []).filter(p => p.completed).map(p => p.step_id));
  const totalSteps = guide?.steps?.length || 0;
  const completedCount = totalSteps > 0 ? guide!.steps!.filter(s => completedStepIds.has(s.id)).length : 0;
  const progressPercent = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;
  const selectedStep = selectedStepModal?.step;
  const selectedProgress = selectedStep
    ? progress?.find(item => item.step_id === selectedStep.id)
    : undefined;
  const storedCompletedItems = Array.isArray(selectedProgress?.completed_items)
    ? selectedProgress.completed_items.filter((item): item is number => typeof item === 'number')
    : [];
  const checkedItems = selectedProgress?.completed && !storedCompletedItems.length && selectedStep?.action_items?.length
    ? selectedStep.action_items.map((_: string, index: number) => index)
    : storedCompletedItems;
  const completedItemCount = checkedItems.length;
  const stepPercent = selectedStep?.action_items?.length
    ? Math.round((completedItemCount / selectedStep.action_items.length) * 100)
    : selectedProgress?.completed ? 100 : 0;
  const stepMetricCount = 1 + Number(Boolean(selectedStep?.estimated_time)) + Number(Boolean(selectedStep?.estimated_cost));

  const handleToggleChecklistItem = async (step: CareerGuideStep, itemIndex: number) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    const row = progress?.find(item => item.step_id === step.id);
    const previousItems = Array.isArray(row?.completed_items)
      ? row.completed_items.filter((item): item is number => typeof item === 'number')
      : row?.completed && !step.action_items?.length
        ? []
        : row?.completed && (!Array.isArray(row.completed_items) || row.completed_items.length === 0)
          ? step.action_items.map((_: string, index: number) => index)
          : [];
    const nextItems = previousItems.includes(itemIndex)
      ? previousItems.filter(index => index !== itemIndex)
      : [...previousItems, itemIndex];

    try {
      await updateChecklist.mutateAsync({
        stepId: step.id,
        guideId: guideId!,
        completedItems: nextItems,
        totalItems: step.action_items.length,
      });
    } catch (error) {
      toast.error('Não foi possível salvar seu progresso.');
      console.error(error);
    }
  };

  const getSimuladoLabel = (item: string) => {
    const [id, mode] = item.split(':');
    const opt = simuladoOptions?.find(o => o.id === id);
    if (!opt) return 'Simulado';
    const baseName = opt.type === 'subcategory' && opt.parentName ? `${opt.parentName} - ${opt.name}` : opt.name;
    if (mode === 'banca_anac') return `${baseName} (Modo Banca)`;
    if (mode === 'livre') return `${baseName} (Modo Livre)`;
    if (mode === 'bloco') return `${baseName} (Modo Bloco)`;
    return baseName;
  };

  const getSimuladoLink = (item: string) => {
    const [id, mode] = item.split(':');
    const opt = simuladoOptions?.find(o => o.id === id);
    if (!opt) return '/simulados';
    
    if (mode) {
      if (opt.type === 'category') {
        return `/simulado-profissao/${id}?modo=${mode}`;
      } else {
        return `/simulado-profissao/${opt.categoryId}?modo=${mode}&bloco_id=${id}&nome_bloco=${encodeURIComponent(opt.name)}`;
      }
    }
    
    if (opt.type === 'category') {
      return `/simulados`;
    } else {
      return `/simulado-profissao/${opt.categoryId}?modo=bloco&bloco_id=${id}&nome_bloco=${encodeURIComponent(opt.name)}`;
    }
  };

  const renderDescription = (text: string, compact = false) => {
    if (!text) return null;
    
    const parseLinks = (line: string) => {
      const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
      const parts = [];
      let lastIndex = 0;
      let match;
      while ((match = linkRegex.exec(line)) !== null) {
        if (match.index > lastIndex) {
          parts.push(line.substring(lastIndex, match.index));
        }
        parts.push(
          <a 
            key={`link-${match.index}`} 
            href={match[2]} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="text-primary hover:underline font-bold transition-all"
            onClick={(e) => e.stopPropagation()}
          >
            {match[1]}
          </a>
        );
        lastIndex = match.index + match[0].length;
      }
      if (lastIndex < line.length) {
        parts.push(line.substring(lastIndex));
      }
      return parts.length > 0 ? parts : line;
    };

    const lines = text.split('\n');
    return (
      <div className={compact ? 'mt-1 space-y-1' : 'mt-3 space-y-3'}>
        {lines.map((line, idx) => {
          const trimmed = line.trim();
          if (!trimmed)           return <div key={idx} className={compact ? 'h-0.5' : 'h-1.5'} />;
          
          if (trimmed.startsWith('-') || trimmed.startsWith('*') || trimmed.startsWith('•')) {
            const content = trimmed.substring(1).trim();
            return (
              <div key={idx} className={`flex items-start gap-2.5 ${compact ? 'my-1' : 'my-2'} pl-1`}>
                <span className="w-5 h-5 mt-0.5 rounded-full bg-accent/20 flex items-center justify-center text-accent shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </span>
                <span className={`text-muted-foreground ${compact ? 'text-xs' : 'text-sm'} font-medium leading-relaxed`}>
                  {parseLinks(content)}
                </span>
              </div>
            );
          }
          
          return (
            <p key={idx} className={`text-muted-foreground ${compact ? 'text-xs' : 'text-sm'} leading-relaxed`}>
              {parseLinks(line)}
            </p>
          );
        })}
      </div>
    );
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Plane className="w-10 h-10 text-primary animate-bounce" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero Section */}
      <section className="relative pt-32 pb-10 overflow-hidden bg-primary text-primary-foreground min-h-[300px] flex items-end">
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none opacity-20">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[60%] rounded-full bg-accent blur-[120px]" />
          <div className="absolute bottom-[10%] right-[-5%] w-[30%] h-[50%] rounded-full bg-sky-400 blur-[100px]" />
        </div>
        
        <div className="container mx-auto px-4 z-10 relative">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-2 mb-3"
              >
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => navigate('/guia-carreira')}
                  className="text-primary-foreground/70 hover:text-primary-foreground hover:bg-white/10 -ml-2 rounded-[5px]"
                >
                  <ArrowLeft className="w-4 h-4 mr-1" /> Voltar
                </Button>
                <Badge variant="outline" className="border-amber-400/40 text-amber-300 bg-amber-400/10 rounded-[5px]">
                  Plano de Voo & Carreira
                </Badge>
              </motion.div>
              <motion.h1 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-3xl md:text-5xl font-black tracking-tight mb-2"
              >
                {isLoading ? <Skeleton className="h-10 w-64 bg-white/20" /> : guide?.title}
              </motion.h1>
              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-primary-foreground/80 text-base md:text-lg max-w-xl"
              >
                {isLoading ? <Skeleton className="h-4 w-full bg-white/20 mt-2" /> : guide?.description}
              </motion.p>
            </div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white/10 backdrop-blur-md border border-white/20 rounded-[5px] p-6 flex flex-col items-center justify-center text-center min-w-[220px] shrink-0"
            >
              <div className="relative w-20 h-20 mb-3 flex items-center justify-center shrink-0" style={{ width: '80px', height: '80px' }}>
                <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 80 80" style={{ width: '80px', height: '80px' }}>
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    stroke="currentColor"
                    strokeWidth="5"
                    fill="transparent"
                    className="text-white/15"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    stroke="currentColor"
                    strokeWidth="5"
                    fill="transparent"
                    strokeDasharray={213.6}
                    strokeDashoffset={213.6 - (213.6 * progressPercent) / 100}
                    className="text-amber-400 transition-all duration-1000 ease-out"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="text-xl font-black text-white leading-none">{progressPercent}<span className="text-[11px]">%</span></span>
                </div>
              </div>
              <p className="text-xs font-extrabold text-primary-foreground uppercase tracking-wider">Progresso de Voo</p>
              <p className="text-[11px] text-primary-foreground/75 mt-0.5">{completedCount} de {totalSteps} etapas concluídas</p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="py-10 bg-background relative">
        <div className="container mx-auto px-4 max-w-5xl">

          {/* Controls Bar: Switch View Mode */}
          <div className="flex items-center justify-between mb-8 pb-4 border-b border-border flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <Navigation className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-black text-foreground">Rota de Aprendizado & Carreira</h2>
            </div>

            <div className="flex items-center gap-1.5 bg-muted/60 p-1 rounded-[5px] border border-border">
              <Button
                variant={viewMode === 'map' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('map')}
                className="gap-1.5 text-xs font-bold h-8 rounded-[5px]"
              >
                <MapIcon className="w-3.5 h-3.5" />
                Rota de Voo (Pins)
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="gap-1.5 text-xs font-bold h-8 rounded-[5px]"
              >
                <ListFilter className="w-3.5 h-3.5" />
                Visão em Lista
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-6 py-8">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full rounded-[5px]" />)}
            </div>
          ) : viewMode === 'map' ? (

            /* ================================================================= */
            /* VISUALIZAÇÃO 1: ROTA DE VOO COM PINS NUMERADOS (INTERATIVO)       */
            /* ================================================================= */
            <div className="relative py-8 px-2 sm:px-6 bg-muted/20 border border-border rounded-[5px] shadow-sm overflow-hidden">
              
              {/* Background flight chart grid lines pattern */}
              <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[radial-gradient(#000_1px,transparent_1px)] [background-size:16px_16px]" />

              <div className="text-center mb-8 max-w-md mx-auto relative z-10">
                <Badge variant="outline" className="mb-2 bg-primary/5 text-primary border-primary/20 text-[10px] uppercase font-bold">
                  Clique nos Pins para ver as orientações
                </Badge>
                <p className="text-xs text-muted-foreground">
                  Navegue pela rota de voo abaixo. Clique no Pin numerado de cada etapa para abrir as instruções detalhadas e conteúdos.
                </p>
              </div>

              {/* Flight Path Container with Zig-zag Pins */}
              <div className="relative max-w-3xl mx-auto py-4">

                {/* Vertical Winding Flight Route Line (Conecta do centro do primeiro Pin ao centro do último Pin) */}
                <div className="absolute left-1/2 top-[32px] bottom-[32px] w-1 -translate-x-1/2 border-r-2 border-dashed border-primary/30 z-0" />

                <div className="space-y-16 sm:space-y-20 relative z-10">
                  {guide?.steps?.map((step, index) => {
                    const isCompleted = completedStepIds.has(step.id);
                    const isCurrent = !isCompleted && (index === 0 || completedStepIds.has(guide.steps[index - 1]?.id));
                    const isLeft = index % 2 === 0; // Alterna posições esquerda/direita dos Pins

                    return (
                      <div
                        key={step.id}
                        className={`flex items-center gap-4 sm:gap-8 ${
                          isLeft ? 'flex-row' : 'flex-row-reverse'
                        }`}
                      >
                        {/* Card Preview ao lado do Pin */}
                        <div className={`flex-1 text-${isLeft ? 'right' : 'left'} hidden sm:block`}>
                          <div
                            onClick={() => setSelectedStepModal({ step, index })}
                            className={`inline-block text-left p-4 rounded-[5px] border transition-all cursor-pointer shadow-sm hover:shadow-md ${
                              isCompleted 
                                ? 'bg-success/5 border-success/30 hover:border-success' 
                                : isCurrent 
                                  ? 'bg-amber-500/10 border-amber-500/40 hover:border-amber-500 ring-2 ring-amber-500/20' 
                                  : 'bg-card border-border hover:border-primary/40'
                            }`}
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[10px] font-black uppercase text-muted-foreground">Etapa {index + 1}</span>
                              {isCompleted && (
                                <Badge variant="secondary" className="text-[9px] bg-success/20 text-success font-bold">
                                  Concluído
                                </Badge>
                              )}
                              {isCurrent && (
                                <Badge variant="secondary" className="text-[9px] bg-amber-500/20 text-amber-600 font-bold">
                                  Atual
                                </Badge>
                              )}
                            </div>
                            <h4 className="font-bold text-sm text-foreground line-clamp-1">{step.title}</h4>
                            <p className="text-[11px] text-primary hover:underline font-bold mt-1.5 flex items-center gap-1">
                              <span>Abrir orientações</span>
                              <ArrowRight className="w-3 h-3" />
                            </p>
                          </div>
                        </div>

                        {/* PIN NUMERADO DA ROTA (ESTILO MARCADOR ANAC/AVIATION MAP PIN) */}
                        <div className="relative shrink-0 mx-auto sm:mx-0">
                          <motion.button
                            whileHover={{ scale: 1.12 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setSelectedStepModal({ step, index })}
                            className="relative flex flex-col items-center group cursor-pointer focus:outline-none"
                          >
                            {/* Aviation Pin Drop Shape */}
                            <div
                              className={`
                                w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 border-2 relative z-10
                                ${
                                  isCompleted
                                    ? 'bg-success border-white text-white shadow-success/40'
                                    : isCurrent
                                      ? 'bg-amber-500 border-white text-white shadow-amber-500/40 ring-4 ring-amber-400/20'
                                      : 'bg-primary border-white text-white shadow-primary/30 hover:bg-sky-600'
                                }
                              `}
                            >
                              {isCompleted ? (
                                <Check className="w-8 h-8 stroke-[3]" />
                              ) : (
                                <span className="text-xl sm:text-2xl font-black font-mono">{index + 1}</span>
                              )}

                              {/* Pointer Needle at bottom */}
                              <div
                                className={`
                                  absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-0 h-0 
                                  border-l-[8px] border-l-transparent 
                                  border-r-[8px] border-r-transparent 
                                  border-t-[10px]
                                  ${isCompleted ? 'border-t-success' : isCurrent ? 'border-t-amber-500' : 'border-t-primary'}
                                `}
                              />
                            </div>

                            {/* Label Mobile abaixo do Pin */}
                            <div className="sm:hidden mt-3 text-center max-w-[220px] bg-card border border-border/80 shadow-md rounded-[8px] px-3.5 py-2 relative z-20">
                              <span className="text-[10px] font-black text-primary uppercase tracking-wider block">Etapa {index + 1}</span>
                              <p className="text-xs font-bold text-foreground line-clamp-2 leading-snug mt-0.5">{step.title}</p>
                            </div>
                          </motion.button>
                        </div>

                        {/* Espaçador oposto no desktop para manter alinhamento */}
                        <div className="flex-1 hidden sm:block" />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (

            /* ================================================================= */
            /* VISUALIZAÇÃO 2: VISÃO EM LISTA EXPANDIDA                         */
            /* ================================================================= */
            <div className="space-y-6">
              {guide?.steps?.map((step, index) => {
                const isCompleted = completedStepIds.has(step.id);
                const isCurrent = !isCompleted && (index === 0 || completedStepIds.has(guide.steps[index - 1]?.id));

                return (
                  <Card
                    key={step.id}
                    className={`rounded-[5px] border transition-all ${
                      isCompleted ? 'bg-card/50 opacity-80' : isCurrent ? 'bg-card ring-2 ring-amber-500/30 border-amber-500/40 shadow-md' : 'bg-card border-border'
                    }`}
                  >
                    <CardHeader className="p-5 pb-3">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div
                            onClick={() => handleToggleStep(step.id, isCompleted)}
                            className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm cursor-pointer transition-transform hover:scale-105 shrink-0 ${
                              isCompleted ? 'bg-success text-white' : isCurrent ? 'bg-amber-500 text-white' : 'bg-primary text-white'
                            }`}
                          >
                            {isCompleted ? <Check className="w-5 h-5" /> : index + 1}
                          </div>
                          <div>
                            <button
                              type="button"
                              className="text-left"
                              onClick={() => setSelectedStepModal({ step, index })}
                            >
                              <h3 className="text-base font-bold text-foreground hover:text-primary sm:text-lg">{step.title}</h3>
                              <p className="text-xs text-muted-foreground">Etapa {index + 1} de {totalSteps}</p>
                            </button>
                          </div>
                        </div>

                        <Button
                          variant={isCompleted ? 'outline' : 'default'}
                          size="sm"
                          onClick={() => handleToggleStep(step.id, isCompleted)}
                          className="gap-1.5 text-xs font-bold rounded-[5px] shrink-0"
                        >
                          {isCompleted ? <CheckCircle2 className="w-4 h-4 text-success" /> : <Check className="w-4 h-4" />}
                          {isCompleted ? 'Concluída' : 'Marcar como Concluída'}
                        </Button>
                      </div>
                    </CardHeader>

                    <CardContent className="p-5 pt-0 space-y-4">
                      {step.description && renderDescription(step.description)}

                      {(step.simulado_ids?.length > 0 || step.microcourse_ids?.length > 0) && (
                        <div className="pt-3 border-t border-border">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-primary" /> Recursos da Etapa:
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {step.simulado_ids?.map(id => (
                              <Link key={id} to={getSimuladoLink(id)} className="block group">
                                <div className="p-3 rounded-[5px] border border-border bg-muted/30 hover:border-primary flex items-center justify-between transition-colors">
                                  <span className="text-xs font-semibold text-foreground truncate group-hover:text-primary">{getSimuladoLabel(id)}</span>
                                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
                                </div>
                              </Link>
                            ))}
                            {step.microcourse_ids?.map(id => (
                              <Link key={id} to="/microcursos" className="block group">
                                <div className="p-3 rounded-[5px] border border-border bg-muted/30 hover:border-primary flex items-center justify-between transition-colors">
                                  <span className="text-xs font-semibold text-foreground truncate group-hover:text-primary">{microcourseMap?.get(id) || 'Microcurso'}</span>
                                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* =================================================================== */}
      {/* MODAL DETALHADO AO CLICAR NO PIN DO MAPA                           */}
      {/* =================================================================== */}
      <Dialog open={!!selectedStepModal} onOpenChange={(open) => !open && setSelectedStepModal(null)}>
        <DialogContent
          tabIndex={-1}
          onOpenAutoFocus={event => {
            event.preventDefault();
            if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus();
          }}
          className="flex h-[calc(100dvh-1rem)] max-h-[900px] w-[calc(100vw-1rem)] max-w-[900px] flex-col gap-0 overflow-hidden rounded-xl border-border bg-card p-0 shadow-2xl focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 md:h-[85vh] md:max-h-[90vh]"
        >
          {selectedStepModal && (
            <>
              <div className="shrink-0 bg-gradient-to-r from-blue-50 via-white to-sky-100 text-slate-900">
                <div className="relative overflow-hidden px-5 pb-2 pt-4 sm:px-7 sm:pb-2.5 sm:pt-4">
                  <img
                    src="/images/landing/hero-bg.jpg"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_35%]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-blue-50/85 via-blue-50/55 to-blue-50/25" />
                  <div className="relative">
                    <Badge variant="outline" className="mb-1 border-blue-200 bg-white/70 text-blue-700">
                      Guia de carreira
                    </Badge>
                    <DialogTitle className="text-lg font-extrabold leading-tight text-slate-900 sm:text-xl">
                      {guide?.title || 'Visão geral da jornada'}
                    </DialogTitle>
                    {guide?.description && (
                      <p className="mt-1 line-clamp-2 max-w-[620px] text-xs leading-relaxed text-slate-600 sm:text-[13px]">{guide.description}</p>
                    )}
                  </div>
                </div>
                <nav aria-label="Etapas do guia" className="relative flex gap-1 overflow-x-auto border-t border-blue-100 px-4 py-1.5 sm:px-7 sm:py-2">
                  {guide?.steps?.map((step, index) => {
                    const isDone = completedStepIds.has(step.id);
                    const isSelected = index === selectedStepModal.index;
                    return (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => setSelectedStepModal({ step, index })}
                        aria-current={isSelected ? 'step' : undefined}
                        className={`flex min-w-[72px] flex-1 flex-col items-center gap-1 border-b-2 px-1 pb-1.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-0 sm:min-w-[88px] ${
                          isSelected ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-blue-700'
                        }`}
                      >
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-bold ${
                          isDone ? 'border-blue-600 bg-blue-600 text-white' : isSelected ? 'border-blue-600 text-blue-700' : 'border-slate-300 bg-white'
                        }`}>
                          {isDone ? <Check className="h-3.5 w-3.5" /> : index + 1}
                        </span>
                        <span className="max-w-full truncate text-[10px] font-semibold sm:text-[11px]">{step.title}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="grid min-h-0 flex-1 grid-cols-1 content-start gap-3 overflow-y-auto overscroll-contain bg-white px-3 py-3 sm:px-5 sm:py-4 md:grid-cols-[minmax(0,1fr)_192px] md:grid-rows-[auto_minmax(0,1fr)] md:overflow-hidden">
                <div
                  className="order-1 grid gap-2 md:col-start-1 md:row-start-1"
                  style={{ gridTemplateColumns: `repeat(${stepMetricCount}, minmax(0, 1fr))` }}
                >
                  {selectedStep.estimated_time && (
                    <div className="flex min-w-0 items-center gap-2 rounded-lg bg-blue-50 px-2.5 py-2.5 sm:px-3">
                      <Clock3 className="h-5 w-5 shrink-0 text-blue-600" />
                      <div className="min-w-0">
                        <p className="text-[9px] text-slate-500 sm:text-[10px]">Tempo estimado</p>
                        <p className="truncate text-[11px] font-bold text-slate-900 sm:text-xs">{selectedStep.estimated_time}</p>
                      </div>
                    </div>
                  )}
                  {selectedStep.estimated_cost && (
                    <div className="flex min-w-0 items-center gap-2 rounded-lg bg-blue-50 px-2.5 py-2.5 sm:px-3">
                      <CircleDollarSign className="h-5 w-5 shrink-0 text-blue-600" />
                      <div className="min-w-0">
                        <p className="text-[9px] text-slate-500 sm:text-[10px]">Custo estimado</p>
                        <p className="truncate text-[11px] font-bold text-slate-900 sm:text-xs">{selectedStep.estimated_cost}</p>
                      </div>
                    </div>
                  )}
                  <div className="flex min-w-0 items-center gap-2 rounded-lg bg-blue-50 px-2.5 py-2.5 sm:px-3">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-600" />
                    <div className="min-w-0">
                      <p className="text-[9px] text-slate-500 sm:text-[10px]">Status</p>
                      <p className="flex items-center gap-1 truncate text-[11px] font-bold text-slate-900 sm:text-xs">
                        <span className={`h-1.5 w-1.5 rounded-full ${selectedProgress?.completed ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                        {selectedProgress?.completed ? 'Concluída' : 'Pendente'}
                      </p>
                    </div>
                  </div>
                </div>

                  <aside className="order-2 flex flex-col rounded-xl border border-blue-100 bg-slate-50 p-3 md:col-start-2 md:row-span-2 md:row-start-1">
                    <div className="flex items-center gap-3 md:flex-col md:gap-1">
                      <div className="relative h-[104px] w-[104px] shrink-0">
                        <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100" aria-label={`${stepPercent}% da etapa concluída`}>
                          <circle cx="50" cy="50" r="42" fill="none" stroke="#dbe5f5" strokeWidth="8" />
                          <circle
                            cx="50"
                            cy="50"
                            r="42"
                            fill="none"
                            stroke="#fbbf24"
                            strokeWidth="8"
                            strokeLinecap="round"
                            strokeDasharray={263.9}
                            strokeDashoffset={263.9 - (263.9 * stepPercent) / 100}
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                          <span className="text-lg font-extrabold leading-none text-slate-900">{stepPercent}%</span>
                          <span className="mt-1 text-[8px] text-slate-500">da etapa concluída</span>
                        </div>
                      </div>
                      <div className="min-w-0 md:mt-2 md:w-full md:border-t md:border-slate-200 md:pt-3">
                        <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                          <FileText className="h-4 w-4 text-blue-700" />Resumo da etapa
                        </h3>
                        {selectedStep.estimated_time && (
                          <p className="mt-2 flex items-center gap-1.5 text-[10px] text-slate-600">
                            <Clock3 className="h-3.5 w-3.5 text-blue-600" />{selectedStep.estimated_time}
                          </p>
                        )}
                        {selectedStep.estimated_cost && (
                          <p className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-600">
                            <CircleDollarSign className="h-3.5 w-3.5 text-blue-600" />{selectedStep.estimated_cost}
                          </p>
                        )}
                        <p className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-600">
                          <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
                          {selectedProgress?.completed ? 'Concluída' : 'Pendente'}
                        </p>
                        {selectedStep.action_items?.length > 0 && (
                          <p className="mt-1 text-[10px] text-slate-500">
                            {completedItemCount} de {selectedStep.action_items.length} ações concluídas
                          </p>
                        )}
                      </div>
                    </div>
                    {!selectedStep.action_items?.length && (
                      <Button
                        type="button"
                        variant={selectedProgress?.completed ? 'outline' : 'default'}
                        size="sm"
                        className="mt-3 h-8 w-full gap-1.5 text-[10px]"
                        onClick={() => handleToggleStep(selectedStep.id, !!selectedProgress?.completed)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {selectedProgress?.completed ? 'Desmarcar etapa' : 'Marcar concluída'}
                      </Button>
                    )}
                    {selectedStepModal.index < totalSteps - 1 && (
                      <div className="mt-3 hidden rounded-lg bg-blue-100/70 p-2.5 md:block">
                        <p className="flex items-center gap-1.5 text-[10px] font-bold text-blue-900">
                          <Rocket className="h-4 w-4" />Próximo passo
                        </p>
                        <p className="mt-1 text-[9px] leading-relaxed text-slate-600">
                          {guide?.steps?.[selectedStepModal.index + 1]?.title}
                        </p>
                      </div>
                    )}
                    <Button
                      type="button"
                      className="mt-4 hidden h-10 w-full gap-2 bg-amber-400 text-xs font-bold text-slate-900 hover:bg-amber-500 md:mt-auto md:flex"
                      onClick={() => {
                        if (selectedStepModal.index < totalSteps - 1) {
                          const nextIndex = selectedStepModal.index + 1;
                          setSelectedStepModal({ step: guide!.steps![nextIndex], index: nextIndex });
                        } else {
                          setSelectedStepModal(null);
                        }
                      }}
                    >
                      {selectedStepModal.index < totalSteps - 1 ? 'Continuar' : 'Concluir guia'}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </aside>

                  <div className="order-3 min-w-0 space-y-2 md:col-start-1 md:row-start-2 md:min-h-0 md:overflow-y-auto md:overscroll-contain md:pr-1">
                    {(selectedStep.what_is || selectedStep.description) && (
                      <section className="rounded-xl border border-blue-100 p-3">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><FileText className="h-5 w-5" /></span>
                          O que é
                        </h3>
                        <div className="pl-10">{renderDescription(selectedStep.what_is || selectedStep.description, true)}</div>
                      </section>
                    )}
                    {selectedStep.why_it_matters && (
                      <section className="rounded-xl border border-blue-100 p-3">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><Target className="h-5 w-5" /></span>
                          Por que importa
                        </h3>
                        <div className="pl-10">{renderDescription(selectedStep.why_it_matters, true)}</div>
                      </section>
                    )}
                    {selectedStep.action_items?.length > 0 && (
                      <section className="rounded-xl border border-blue-100 p-3">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><ListChecks className="h-5 w-5" /></span>
                          O que fazer
                        </h3>
                        <div className="mt-2 space-y-1.5 pl-1 sm:pl-10">
                          {selectedStep.action_items.map((item: string, index: number) => (
                            <label key={`${index}-${item}`} className="flex cursor-pointer items-start gap-2 text-xs leading-relaxed text-slate-700">
                              <Checkbox
                                checked={checkedItems.includes(index)}
                                onCheckedChange={() => handleToggleChecklistItem(selectedStep, index)}
                                className="mt-0.5 h-4 w-4 shrink-0 border-slate-400 data-[state=checked]:border-blue-700 data-[state=checked]:bg-blue-700"
                              />
                              <span>{item}</span>
                            </label>
                          ))}
                        </div>
                      </section>
                    )}
                    {selectedStep.useful_links?.some((link: { title: string; url: string }) => link.title && /^https?:\/\//i.test(link.url)) && (
                      <section className="rounded-xl border border-blue-100 p-3">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><LinkIcon className="h-5 w-5" /></span>
                          Links úteis
                        </h3>
                        <div className="mt-2 space-y-1 pl-1 sm:pl-10">
                          {selectedStep.useful_links
                            .filter((link: { title: string; url: string }) => link.title && /^https?:\/\//i.test(link.url))
                            .map((link: { title: string; url: string }, index: number) => (
                              <a
                                key={`${link.url}-${index}`}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between gap-2 rounded-md bg-blue-50 px-2.5 py-1.5 text-[11px] font-medium text-blue-800 hover:bg-blue-100"
                              >
                                <span className="flex min-w-0 items-center gap-1.5 truncate"><ExternalLink className="h-3.5 w-3.5 shrink-0" />{link.title}</span>
                                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                              </a>
                            ))}
                        </div>
                      </section>
                    )}
                    {selectedStep.mike_tip && (
                      <section className="flex items-center gap-3 overflow-hidden rounded-xl bg-blue-50 p-3">
                        <Lightbulb className="h-7 w-7 shrink-0 text-blue-600" />
                        <div className="min-w-0">
                          <h3 className="text-xs font-bold text-blue-900">Dica do Mike</h3>
                          <div className="text-[11px] leading-relaxed text-slate-700">{renderDescription(selectedStep.mike_tip, true)}</div>
                        </div>
                      </section>
                    )}
                    {(selectedStep.simulado_ids?.length > 0 || selectedStep.microcourse_ids?.length > 0) && (
                      <section className="rounded-xl border border-blue-100 p-3">
                        <h3 className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-900">
                          <BookOpen className="h-4 w-4 text-blue-700" />Simulados e cursos
                        </h3>
                        {!canAccessGuideContent ? (
                          <div className="flex items-center justify-between gap-3 rounded-lg bg-blue-50 p-3">
                            <span className="flex items-center gap-2 text-[11px] text-slate-600"><Lock className="h-4 w-4 text-blue-700" />Assine para liberar os exercícios.</span>
                            <Button size="sm" asChild className="h-8 text-[10px]">
                              <Link to="/premium"><Crown className="mr-1 h-3.5 w-3.5" />Upgrade</Link>
                            </Button>
                          </div>
                        ) : (
                          <div className="grid gap-1.5 sm:grid-cols-2">
                            {selectedStep.simulado_ids?.map((id: string) => (
                              <Link key={id} to={getSimuladoLink(id)} onClick={() => setSelectedStepModal(null)} className="flex items-center justify-between gap-2 rounded-md bg-blue-50 px-2.5 py-2 text-[11px] font-semibold text-slate-700 hover:bg-blue-100">
                                <span className="truncate">{getSimuladoLabel(id)}</span><ArrowRight className="h-3.5 w-3.5 shrink-0 text-blue-700" />
                              </Link>
                            ))}
                            {selectedStep.microcourse_ids?.map((id: string) => (
                              <Link key={id} to="/microcursos" onClick={() => setSelectedStepModal(null)} className="flex items-center justify-between gap-2 rounded-md bg-blue-50 px-2.5 py-2 text-[11px] font-semibold text-slate-700 hover:bg-blue-100">
                                <span className="truncate">{microcourseMap?.get(id) || 'Microcurso'}</span><ArrowRight className="h-3.5 w-3.5 shrink-0 text-blue-700" />
                              </Link>
                            ))}
                          </div>
                        )}
                      </section>
                    )}
                  </div>
              </div>

              <div className="shrink-0 border-t border-blue-100 bg-white px-4 py-3 sm:px-6 md:hidden">
                <Button
                  type="button"
                  className="h-10 w-full gap-2 bg-amber-400 text-slate-900 hover:bg-amber-500"
                  onClick={() => {
                    if (selectedStepModal.index < totalSteps - 1) {
                      const nextIndex = selectedStepModal.index + 1;
                      setSelectedStepModal({ step: guide!.steps![nextIndex], index: nextIndex });
                    } else {
                      setSelectedStepModal(null);
                    }
                  }}
                >
                  {selectedStepModal.index < totalSteps - 1 ? 'Continuar' : 'Concluir guia'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* =================================================================== */}
      {/* MODAL DE CONVERSÃO / LOGIN PARA CHECK DE ETAPA                      */}
      {/* =================================================================== */}
      <Dialog open={showAuthModal} onOpenChange={setShowAuthModal}>
        <DialogContent className="max-w-md rounded-[8px] p-0 overflow-hidden border-none shadow-2xl bg-card">
          <div className="bg-primary p-8 text-primary-foreground relative">
            <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
              <Plane className="w-28 h-28 rotate-12" />
            </div>
            <div className="w-14 h-14 rounded-[8px] bg-white/10 backdrop-blur-sm flex items-center justify-center mb-5 border border-white/20">
              <CheckCircle2 className="w-7 h-7 text-amber-400" />
            </div>
            <h3 className="text-2xl font-black mb-2 tracking-tight">Salve seu Progresso na Rota</h3>
            <p className="text-primary-foreground/80 text-sm font-medium leading-relaxed">
              Crie sua conta gratuita em segundos para marcar etapas concluídas, acompanhar sua rota de carreira e salvar todo o seu avanço.
            </p>
          </div>
          <div className="p-6 sm:p-8 space-y-4 bg-card">
            <div className="space-y-3">
              <Button 
                variant="hero" 
                className="w-full h-12 rounded-[6px] font-bold text-sm shadow-md hover-yellow" 
                onClick={() => navigate('/auth?mode=signup')}
              >
                Criar conta gratuita <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button 
                variant="outline" 
                className="w-full h-11 rounded-[6px] font-bold text-xs border-border/70 hover:bg-muted" 
                onClick={() => setShowAuthModal(false)}
              >
                Continuar apenas visualizando
              </Button>
            </div>
            <p className="text-xs text-center text-muted-foreground font-medium pt-2">
              Já possui uma conta?{' '}
              <button 
                className="text-primary font-bold hover:underline" 
                onClick={() => navigate('/auth?mode=login')}
              >
                Fazer Login
              </button>
            </p>
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}

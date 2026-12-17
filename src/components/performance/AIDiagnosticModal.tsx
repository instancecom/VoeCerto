import React, { useState, useEffect } from 'react';
import {
  AlertTriangle, ArrowRight, CheckCircle2, ChevronDown, CircleHelp, Clock3, Crown,
  Loader2, Lock, ShieldCheck, Sparkles, Target, TrendingUp, XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { usePlan } from '@/hooks/usePlan';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import airplaneSunset from '@/assets/airplane-sunset.jpg';

interface AIDiagnosticModalProps {
  isOpen: boolean;
  onClose: () => void;
  examResults?: any[];
  subcategories?: any[];
  exams?: any[];
  userCreatedAt?: string;
  userEmail?: string;
}

interface DiagnosticResult {
  critical_point: { title: string; description: string; topics: string[] };
  positive_point: { title: string; description: string; topics: string[] };
  trend: { title: string; description: string; status: 'improving' | 'stable' | 'declining' };
  recommendation: { title: string; description: string; suggested_exam_type?: string };
}

function sanitizeMojibake(text?: string): string {
  if (!text) return '';
  return String(text)
    .replace(/ðŸ[^\s]+/g, '')
    .replace(/âœ[^\s]+/g, '')
    .replace(/â[^\s]+/g, '')
    .replace(/Ã¡/g, 'á')
    .replace(/Ã /g, 'à')
    .replace(/Ã¢/g, 'â')
    .replace(/Ã£/g, 'ã')
    .replace(/Ã©/g, 'é')
    .replace(/Ãª/g, 'ê')
    .replace(/Ã­/g, 'í')
    .replace(/Ã³/g, 'ó')
    .replace(/Ã´/g, 'ô')
    .replace(/Ãµ/g, 'õ')
    .replace(/Ãº/g, 'ú')
    .replace(/Ã§/g, 'ç')
    .replace(/Ã/g, 'Á')
    .replace(/Á¡/g, 'á')
    .replace(/Á£/g, 'ã')
    .replace(/Á©/g, 'é')
    .replace(/Á³/g, 'ó')
    .replace(/Áº/g, 'ú')
    .replace(/Á§/g, 'ç')
    .replace(/[\uFFFD\u007F-\u009F]/g, '')
    .trim();
}

function formatDateSafe(val: any, fmt: string, fallback = ''): string {
  if (!val) return fallback;
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return fallback;
    return format(d, fmt, { locale: ptBR });
  } catch {
    return fallback;
  }
}

export function AIDiagnosticModal({
  isOpen, onClose, examResults = [], subcategories = [], exams = [], userCreatedAt, userEmail,
}: AIDiagnosticModalProps) {
  const navigate = useNavigate();
  const { canAccessDiagnostic, isLoading: planLoading } = usePlan();
  const [selectedPeriod, setSelectedPeriod] = useState<'7d' | '30d' | 'all'>('7d');
  const [isGenerating, setIsGenerating] = useState(false);
  const [diagnostic, setDiagnostic] = useState<DiagnosticResult | null>(null);
  const [lastGeneratedAt, setLastGeneratedAt] = useState<number | null>(null);

  useEffect(() => {
    try {
      const savedData = localStorage.getItem('voecerto_ai_diagnostic_data');
      const savedTime = localStorage.getItem('voecerto_ai_diagnostic_timestamp');
      if (savedData && savedTime) {
        const parsed = JSON.parse(savedData);
        if (parsed && typeof parsed === 'object') {
          setDiagnostic(parsed);
        }
        let parsedTime = Number(savedTime);
        if (isNaN(parsedTime)) {
          parsedTime = new Date(savedTime).getTime();
        }
        if (!isNaN(parsedTime)) {
          setLastGeneratedAt(parsedTime);
        }
      }
    } catch (e) {
      console.warn('Erro ao carregar cache do diagnóstico:', e);
    }
  }, []);

  let accountAgeDays = 30;
  if (userCreatedAt) {
    try {
      const d = new Date(userCreatedAt);
      if (!isNaN(d.getTime()))
        accountAgeDays = Math.max(0, Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24)));
    } catch { accountAgeDays = 30; }
  }

  const safeExamResults = Array.isArray(examResults) ? examResults : [];
  const safeExams = Array.isArray(exams) ? exams : [];
  const safeSubcategories = Array.isArray(subcategories) ? subcategories : [];

  const totalCompletedExams = safeExamResults.length;
  const hasMinExams = totalCompletedExams >= 3;
  const isAdminUser = userEmail?.includes('admin') || userEmail?.includes('instancecom') || userEmail?.includes('kamimura');
  const hasMinAccountAge = accountAgeDays >= 7 || isAdminUser;

  const now = Date.now();
  const hoursSince = lastGeneratedAt && !isNaN(lastGeneratedAt) ? (now - lastGeneratedAt) / (1000 * 60 * 60) : 999;
  const isCooldownActive = hoursSince < 24;
  const remainingHours = Math.max(0, Math.floor(24 - hoursSince));
  const remainingMinutes = Math.max(0, Math.floor((24 - hoursSince - remainingHours) * 60));

  const getFilteredResults = () => {
    if (safeExamResults.length === 0) return [];
    if (selectedPeriod === 'all') return safeExamResults;
    const days = selectedPeriod === '7d' ? 7 : 30;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return safeExamResults.filter((r) => {
      if (!r?.completed_at) return false;
      try { const t = new Date(r.completed_at).getTime(); return !isNaN(t) && t >= cutoff; }
      catch { return false; }
    });
  };

  const filteredResults = getFilteredResults();
  // Diagnóstico com Mike é benefício do Plano Completo (admin tem acesso total via usePlan).
  const showPlanPaywall = !planLoading && !canAccessDiagnostic;
  const canRequest = canAccessDiagnostic && hasMinExams && hasMinAccountAge && !isCooldownActive && !isGenerating;
  const showWarning = !hasMinExams || !hasMinAccountAge;

  const handleGenerateDiagnostic = async () => {
    if (!canAccessDiagnostic) { toast.error('O Diagnóstico de Desempenho com Mike é um benefício do Plano Completo.'); return; }
    if (!hasMinExams) { toast.error('Realize pelo menos 3 simulados para gerar o diagnóstico.'); return; }
    if (!hasMinAccountAge) { toast.error('Você precisa de pelo menos 7 dias de cadastro na plataforma.'); return; }
    if (filteredResults.length === 0) { toast.error('Nenhum simulado no período selecionado. Tente "Histórico completo".'); return; }

    setIsGenerating(true);
    toast.info('Mike analisando seu histórico de simulados...');

    try {
      const simplifiedResults = filteredResults.map((r) => {
        const exam = safeExams.find((e) => e?.id === r?.exam_id);
        const sub = safeSubcategories.find((s) => s?.id === exam?.subcategory_id);
        return {
          score: Number(r?.score) || 0,
          correct: Number(r?.correct_answers) || 0,
          total: Number(r?.total_questions) || 0,
          date: r?.completed_at || new Date().toISOString(),
          exam_title: exam?.title || 'Simulado ANAC',
          category: sub?.name || 'Geral',
        };
      });

      const { data, error } = await supabase.functions.invoke('performance-ai-diagnostic', {
        body: { period: selectedPeriod, examResults: simplifiedResults },
      });

      if (error) throw error;
      if (!data?.diagnostic) throw new Error('O Mike não retornou os dados do diagnóstico.');

      setDiagnostic(data.diagnostic);
      const ts = Date.now();
      setLastGeneratedAt(ts);
      localStorage.setItem('voecerto_ai_diagnostic_data', JSON.stringify(data.diagnostic));
      localStorage.setItem('voecerto_ai_diagnostic_timestamp', ts.toString());
      toast.success('Diagnóstico gerado com sucesso!');
    } catch (err: any) {
      console.error('Erro ao gerar diagnóstico:', err);
      toast.error('Erro ao gerar diagnóstico. Tente novamente em instantes!');
    } finally {
      setIsGenerating(false);
    }
  };

  const PERIODS = [
    { value: '7d' as const, label: '7 dias' },
    { value: '30d' as const, label: '30 dias' },
    { value: 'all' as const, label: 'Completo' },
  ];

  const averageScore = totalCompletedExams > 0
    ? Math.round(safeExamResults.reduce((total, result) => total + (Number(result?.score) || 0), 0) / totalCompletedExams)
    : 0;

  const subcategoryPerformance = safeSubcategories.map((subcategory) => {
    const scores = safeExamResults.flatMap((result) => {
      const exam = safeExams.find((item) => item?.id === result?.exam_id);
      return exam?.subcategory_id === subcategory?.id ? [Number(result?.score) || 0] : [];
    });

    return {
      id: subcategory?.id,
      name: subcategory?.name || 'Matéria',
      average: scores.length ? Math.round(scores.reduce((total, score) => total + score, 0) / scores.length) : null,
    };
  });
  const evaluatedSubcategories = subcategoryPerformance.filter(
    (subcategory): subcategory is typeof subcategory & { average: number } => subcategory.average !== null,
  );
  const strongCount = evaluatedSubcategories.filter((subcategory) => subcategory.average >= 70).length;
  const attentionCount = evaluatedSubcategories.filter((subcategory) => subcategory.average >= 50 && subcategory.average < 70).length;
  const criticalCount = evaluatedSubcategories.filter((subcategory) => subcategory.average < 50).length;
  const notEvaluatedCount = subcategoryPerformance.length - evaluatedSubcategories.length;

  const performanceCards = [
    { label: 'Ponto forte', value: strongCount, caption: 'Meta de 70% atingida', Icon: CheckCircle2, color: 'text-emerald-600', background: 'bg-emerald-500/10', border: 'border-emerald-500/25' },
    { label: 'Em atenção', value: attentionCount, caption: 'Pode melhorar', Icon: AlertTriangle, color: 'text-amber-600', background: 'bg-amber-500/10', border: 'border-amber-500/25' },
    { label: 'Ponto crítico', value: criticalCount, caption: 'Requer atenção', Icon: XCircle, color: 'text-rose-600', background: 'bg-rose-500/10', border: 'border-rose-500/25' },
    { label: 'Não avaliado', value: notEvaluatedCount, caption: 'Ainda sem dados', Icon: CircleHelp, color: 'text-blue-600', background: 'bg-blue-500/10', border: 'border-blue-500/25' },
  ];

  const readinessPercentage = averageScore;
  const performanceLabel = diagnostic?.trend?.status === 'improving'
    ? 'Em evolução'
    : diagnostic?.trend?.status === 'declining'
    ? 'Precisa de atenção'
    : diagnostic?.trend?.status === 'stable'
    ? 'Estável'
    : averageScore >= 70
    ? 'Meta atingida'
    : averageScore > 0
    ? 'Em evolução'
    : 'Sem resultados';

  const analysisItems = diagnostic ? [
    {
      title: sanitizeMojibake(diagnostic.critical_point?.title || 'Ponto crítico'),
      description: sanitizeMojibake(diagnostic.critical_point?.description),
      topics: diagnostic.critical_point?.topics || [],
      tone: 'critical' as const,
    },
    {
      title: sanitizeMojibake(diagnostic.positive_point?.title || 'Ponto positivo'),
      description: sanitizeMojibake(diagnostic.positive_point?.description),
      topics: diagnostic.positive_point?.topics || [],
      tone: 'positive' as const,
    },
    {
      title: sanitizeMojibake(diagnostic.recommendation?.title || 'Seu próximo passo'),
      description: sanitizeMojibake(diagnostic.recommendation?.description),
      topics: diagnostic.recommendation?.suggested_exam_type ? [diagnostic.recommendation.suggested_exam_type] : [],
      tone: 'recommendation' as const,
    },
  ].filter((item) => item.description) : [];

  const generatedTopics = [
    ...(diagnostic?.critical_point?.topics || []).map((name) => ({ name: sanitizeMojibake(name), label: 'Ponto crítico', tone: 'critical' as const })),
    ...(diagnostic?.positive_point?.topics || []).map((name) => ({ name: sanitizeMojibake(name), label: 'Ponto forte', tone: 'positive' as const })),
  ].filter((topic) => topic.name);
  const analyzedTopics = generatedTopics.length
    ? Array.from(new Map(generatedTopics.map((topic) => [topic.name, topic])).values()).slice(0, 4)
    : [...evaluatedSubcategories]
      .sort((a, b) => a.average - b.average)
      .slice(0, 4)
      .map((subcategory) => ({
        name: subcategory.name,
        label: `${subcategory.average}% de acertos`,
        tone: subcategory.average >= 70 ? 'positive' as const : 'critical' as const,
      }));

  // Plano Gratuito: teaser/paywall — nenhum conteúdo do diagnóstico é exibido.
  if (showPlanPaywall) {
    return (
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="w-[calc(100vw-1rem)] overflow-hidden rounded-xl border-border bg-card p-0 shadow-xl sm:max-w-md">
          <header
            className="relative overflow-hidden bg-cover bg-[center_55%] px-4 py-3.5 text-white sm:px-5"
            style={{
              backgroundImage: `linear-gradient(90deg, rgba(7, 24, 57, .92) 0%, rgba(12, 45, 93, .76) 58%, rgba(12, 45, 93, .16) 100%), url(${airplaneSunset})`,
            }}
          >
            <div className="pr-8">
              <DialogTitle className="text-sm font-bold tracking-tight text-white sm:text-base">
                Diagnóstico de desempenho
              </DialogTitle>
              <DialogDescription className="mt-1 max-w-[260px] text-[10px] leading-tight text-white/75 sm:text-xs">
                Análise personalizada com base nas suas respostas
              </DialogDescription>
            </div>
          </header>
          <div className="space-y-3 p-4 text-center sm:p-5">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
              <Lock className="h-6 w-6" />
            </span>
            <p className="text-sm font-bold text-foreground">Benefício do Plano Completo</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              O Diagnóstico de Desempenho com Mike analisa seu histórico e aponta pontos fortes,
              pontos críticos e o próximo passo de estudo. No Plano Gratuito ele não está disponível.
            </p>
            <p className="rounded-lg border border-border bg-muted/30 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
              Para gerar o diagnóstico no Completo, é preciso ter pelo menos 3 simulados concluídos
              e 7 dias de cadastro (uma nova análise a cada 24h).
              {' '}Você tem {totalCompletedExams} {totalCompletedExams === 1 ? 'simulado concluído' : 'simulados concluídos'}
              {' '}e {accountAgeDays} {accountAgeDays === 1 ? 'dia' : 'dias'} de cadastro.
            </p>
            <Button
              onClick={() => { onClose(); navigate('/premium'); }}
              className="h-10 w-full gap-2 rounded-lg bg-amber-400 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              <Crown className="h-4 w-4" />
              Assinar o Completo
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-1rem)] flex-col gap-0 overflow-hidden rounded-xl border-border bg-card p-0 shadow-xl sm:max-w-xl [&>button]:z-20 [&>button]:text-white [&>button]:opacity-100 [&>button]:hover:bg-white/10 [&>button]:focus:ring-white [&>button]:focus:ring-offset-0">
        <header
          className="relative shrink-0 overflow-hidden bg-cover bg-[center_55%] px-4 py-3.5 text-white sm:px-5"
          style={{
            backgroundImage: `linear-gradient(90deg, rgba(7, 24, 57, .92) 0%, rgba(12, 45, 93, .76) 58%, rgba(12, 45, 93, .16) 100%), url(${airplaneSunset})`,
          }}
        >
          <div className="pr-8">
            <DialogTitle className="text-sm font-bold tracking-tight text-white sm:text-base">
              Diagnóstico de desempenho
            </DialogTitle>
            <DialogDescription className="mt-1 max-w-[260px] text-[10px] leading-tight text-white/75 sm:text-xs">
              Análise personalizada com base nas suas respostas
            </DialogDescription>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-card p-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-500/10 text-blue-600">
                  <Clock3 className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[9px] font-semibold leading-tight text-muted-foreground">Próxima análise liberada em</p>
                  <p className="truncate text-[11px] font-bold text-foreground">
                    {isCooldownActive ? `${remainingHours}h ${remainingMinutes}min` : 'Disponível agora'}
                  </p>
                </div>
              </div>
              <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-card p-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-amber-500/10 text-amber-600">
                  <TrendingUp className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[9px] font-semibold leading-tight text-muted-foreground">Seu desempenho atual</p>
                  <p className="truncate text-[11px] font-bold text-foreground">{averageScore}% · {performanceLabel}</p>
                </div>
              </div>
            </div>

            {showWarning && (
              <p className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-2 text-[10px] font-medium leading-relaxed text-amber-700 dark:text-amber-300">
                {!hasMinExams && !hasMinAccountAge
                  ? 'Realize pelo menos 3 simulados e complete 7 dias de cadastro para liberar o diagnóstico.'
                  : !hasMinExams
                  ? `Você realizou ${totalCompletedExams} de 3 simulados necessários.`
                  : 'Aguarde pelo menos 7 dias de cadastro na plataforma.'}
              </p>
            )}

            <div className="flex items-center gap-2">
              <div className="grid min-w-0 flex-1 grid-cols-3 gap-1 rounded-lg border border-border bg-muted/30 p-1" role="group" aria-label="Período da análise">
                {PERIODS.map((period) => {
                  const isActive = selectedPeriod === period.value;
                  return (
                    <button
                      key={period.value}
                      type="button"
                      disabled={isCooldownActive}
                      onClick={() => setSelectedPeriod(period.value)}
                      className={`rounded-md px-1 py-1.5 text-[9px] font-semibold transition-colors sm:text-[10px] ${
                        isActive
                          ? 'bg-background text-foreground shadow-sm'
                          : isCooldownActive
                          ? 'cursor-not-allowed text-muted-foreground/50'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {period.label}
                    </button>
                  );
                })}
              </div>
              <Button
                onClick={handleGenerateDiagnostic}
                disabled={!canRequest}
                aria-label="Solicitar diagnóstico com Mike"
                className={`h-9 shrink-0 gap-1.5 rounded-lg px-2.5 text-[10px] font-bold sm:px-3 ${
                  canRequest
                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    : 'cursor-not-allowed bg-muted text-muted-foreground opacity-70'
                }`}
              >
                {isGenerating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">{isGenerating ? 'Analisando...' : 'Solicitar diagnóstico'}</span>
                <span className="sm:hidden">{isGenerating ? 'Analisando' : 'Solicitar'}</span>
              </Button>
            </div>
            <p className="-mt-2 text-right text-[9px] text-muted-foreground">
              {filteredResults.length} {filteredResults.length === 1 ? 'simulado no período' : 'simulados no período'}
            </p>

            <div className="grid gap-3 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,0.85fr)]">
              <div className="space-y-3">
                <section className="rounded-xl border border-border bg-card p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-foreground">Seu desempenho até agora</h3>
                    <span className="text-[9px] text-muted-foreground">{totalCompletedExams} simulados</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {performanceCards.map(({ label, value, caption, Icon, color, background, border }) => (
                      <div key={label} className={`min-w-0 rounded-lg border ${border} ${background} p-2.5 sm:p-3`}>
                        <div className="flex items-center gap-1.5">
                          <Icon className={`h-4 w-4 shrink-0 ${color}`} />
                          <span className="min-w-0 break-words text-[10px] sm:text-xs font-semibold text-muted-foreground leading-tight">{label}</span>
                        </div>
                        <p className={`mt-1.5 text-sm font-black leading-none ${color}`}>{value}</p>
                        <p className="mt-1 break-words text-[9px] sm:text-xs leading-tight text-muted-foreground">{caption}</p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-xl border border-border bg-card p-3">
                  <div className="mb-2 flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    <h3 className="text-xs font-bold text-foreground">Resultados da análise</h3>
                    {lastGeneratedAt && (
                      <span className="ml-auto text-[8px] text-muted-foreground">
                        {formatDateSafe(lastGeneratedAt, 'dd/MM HH:mm', 'Atualizado')}
                      </span>
                    )}
                  </div>

                  {diagnostic?.trend?.description && (
                    <p className="mb-2 rounded-md bg-blue-500/5 px-2 py-1.5 text-[9px] leading-snug text-muted-foreground">
                      {sanitizeMojibake(diagnostic.trend.description)}
                    </p>
                  )}

                  {analysisItems.length ? (
                    <div className="space-y-1.5">
                      {analysisItems.map((item) => {
                        const Icon = item.tone === 'critical'
                          ? XCircle
                          : item.tone === 'positive'
                          ? CheckCircle2
                          : Target;
                        const toneClasses = item.tone === 'critical'
                          ? { icon: 'bg-rose-500/10 text-rose-600', border: 'border-l-rose-500', badge: 'bg-rose-500/10 text-rose-600' }
                          : item.tone === 'positive'
                          ? { icon: 'bg-emerald-500/10 text-emerald-600', border: 'border-l-emerald-500', badge: 'bg-emerald-500/10 text-emerald-600' }
                          : { icon: 'bg-amber-500/10 text-amber-600', border: 'border-l-amber-500', badge: 'bg-amber-500/10 text-amber-700' };

                        return (
                          <details key={item.tone} className={`group rounded-lg border border-border border-l-2 ${toneClasses.border} bg-card`}>
                            <summary className="flex cursor-pointer list-none items-center gap-2 p-2 [&::-webkit-details-marker]:hidden">
                              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${toneClasses.icon}`}>
                                <Icon className="h-3.5 w-3.5" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[9px] font-bold text-foreground">{item.title}</span>
                                <span className="block truncate text-[8px] text-muted-foreground">{item.description}</span>
                              </span>
                              {item.topics[0] && (
                                <span className={`hidden max-w-[62px] truncate rounded-full px-1.5 py-0.5 text-[8px] font-semibold sm:block ${toneClasses.badge}`}>
                                  {sanitizeMojibake(item.topics[0])}
                                </span>
                              )}
                              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                            </summary>
                            <div className="space-y-1.5 px-2 pb-2 pl-10">
                              <p className="text-[9px] leading-relaxed text-muted-foreground">{item.description}</p>
                              {!!item.topics.length && (
                                <div className="flex flex-wrap gap-1">
                                  {item.topics.map((topic, index) => (
                                    <span key={`${topic}-${index}`} className={`rounded-full px-1.5 py-0.5 text-[8px] font-semibold ${toneClasses.badge}`}>
                                      {sanitizeMojibake(topic)}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </details>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="rounded-lg border border-dashed border-border p-3 text-[10px] leading-relaxed text-muted-foreground">
                      Solicite o diagnóstico para receber seus pontos fortes, pontos de atenção e recomendações personalizadas.
                    </p>
                  )}
                </section>
              </div>

              <aside className="space-y-3">
                <section className="rounded-xl bg-gradient-to-br from-[#0b1c42] to-[#16427d] p-3.5 text-white shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[9px] font-bold uppercase tracking-wide text-amber-300">Prontidão para a banca</p>
                      <p className="mt-1 text-2xl font-black leading-none">{readinessPercentage}%</p>
                      <p className="mt-1 text-[9px] text-white/75">Aproveitamento atual</p>
                    </div>
                    <div
                      className="relative flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-full"
                      style={{
                        background: `conic-gradient(#fbbf24 ${readinessPercentage}%, rgba(255,255,255,.2) ${readinessPercentage}%)`,
                      }}
                    >
                      <div className="absolute inset-[5px] flex items-center justify-center rounded-full bg-[#12366b] text-[11px] font-bold">
                        {readinessPercentage}%
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/20">
                    <div className="h-full rounded-full bg-amber-400" style={{ width: `${averageScore}%` }} />
                  </div>
                  <p className="mt-1 text-[8px] text-white/75">Meta ANAC: 70%</p>
                </section>

                <section className="hidden rounded-xl border border-border bg-card p-3 sm:block">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="text-[10px] font-bold text-foreground">Principais temas analisados</h3>
                    <span className="text-[9px] text-muted-foreground">{analyzedTopics.length}</span>
                  </div>
                  {analyzedTopics.length ? (
                    <div className="space-y-1.5">
                      {analyzedTopics.map((topic) => (
                        <div key={topic.name} className="flex items-center justify-between gap-2 rounded-md bg-muted/40 px-2 py-1.5">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${topic.tone === 'positive' ? 'bg-emerald-500' : 'bg-blue-500'}`} />
                          <span className="min-w-0 flex-1 truncate text-[9px] font-medium text-foreground">{topic.name}</span>
                          <span className="shrink-0 text-[8px] text-muted-foreground">{topic.label}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[9px] text-muted-foreground">Os temas aparecem após a análise dos simulados.</p>
                  )}
                </section>

                <details className="group rounded-xl border border-border bg-card p-3 sm:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[10px] font-bold text-foreground [&::-webkit-details-marker]:hidden">
                    Principais temas analisados
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="mt-2 space-y-1.5">
                    {analyzedTopics.length ? analyzedTopics.map((topic) => (
                      <div key={topic.name} className="flex items-center justify-between gap-2 rounded-md bg-muted/40 px-2 py-1.5">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${topic.tone === 'positive' ? 'bg-emerald-500' : 'bg-blue-500'}`} />
                        <span className="min-w-0 flex-1 truncate text-[9px] font-medium text-foreground">{topic.name}</span>
                        <span className="shrink-0 text-[8px] text-muted-foreground">{topic.label}</span>
                      </div>
                    )) : (
                      <p className="text-[9px] text-muted-foreground">Os temas aparecem após a análise dos simulados.</p>
                    )}
                  </div>
                </details>
              </aside>
            </div>

            <footer className="flex flex-col gap-2 border-t border-border/60 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-1.5 text-[9px] text-muted-foreground">
                <CheckCircle2 className="h-3 w-3 shrink-0 text-blue-600" />
                {diagnostic ? 'Seu progresso é salvo automaticamente.' : 'Seu diagnóstico será salvo automaticamente.'}
              </p>
              {diagnostic?.recommendation && (
                <Button
                  size="sm"
                  onClick={() => { onClose(); navigate('/simulados'); }}
                  className="h-8 w-full gap-2 rounded-lg bg-amber-400 text-[10px] font-bold text-slate-950 hover:bg-amber-300 sm:w-auto"
                >
                  <span className="truncate">Ir para Simulado Recomendado</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </Button>
              )}
            </footer>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
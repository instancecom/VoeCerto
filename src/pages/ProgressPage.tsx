import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3, Loader2, Flame, Zap, Hash, Trophy, Sparkles, Search,
  ShieldCheck, AlertTriangle, CheckCircle2, XCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card } from '@/components/ui/card';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  ReferenceLine, PieChart, Pie, Cell,
} from 'recharts';
import { useUserResults, useExams, useSubcategories } from '@/hooks/useExams';
import { useAuth } from '@/contexts/AuthContext';
import { usePlan } from '@/hooks/usePlan';
import { AIDiagnosticModal } from '@/components/performance/AIDiagnosticModal';
import { PlanGate } from '@/components/PlanGate';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AVIATION_ROLES } from './ProfilePage';
import { format, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';

function formatDateSafe(val: any, fmt: string, fallback = '--'): string {
  if (!val) return fallback;
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return fallback;
    return format(d, fmt, { locale: ptBR });
  } catch {
    return fallback;
  }
}

export default function ProgressPage() {
  const { user, profile, isLoading: authLoading } = useAuth();
  const { canAccessProgress, canAccessFullProgress, planLabel } = usePlan();
  const { data: examResults, isLoading: resultsLoading } = useUserResults();
  const { data: exams, isLoading: examsLoading } = useExams();
  const { data: subcategories } = useSubcategories();

  const [historyFilter, setHistoryFilter] = useState<'all' | 'bloco' | 'livre' | 'banca'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDiagnosticOpen, setIsDiagnosticOpen] = useState(false);
  const [chartRange, setChartRange] = useState<'10' | '20' | 'all'>('10');
  const [targetRole, setTargetRole] = useState<string>('');

  useEffect(() => {
    if (!user?.id) return;
    try {
      const stored = localStorage.getItem(`voecerto_user_prefs_${user.id}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.targetRole) {
          setTargetRole(parsed.targetRole);
        }
      }
    } catch {}
  }, [user?.id]);

  const targetRoleLabel = useMemo(() => {
    if (!targetRole) return 'Aeronauta';
    const found = AVIATION_ROLES.find(r => r.value === targetRole || r.label === targetRole);
    return found ? found.label : targetRole;
  }, [targetRole]);

  // Process data with enhanced safety
  const stats = useMemo(() => {
    try {
      if (!examResults || !exams || !subcategories) return null;

      const userResults = [...examResults]
        .filter(r => r && r.completed_at)
        .sort((a, b) => {
          const dateA = new Date(a.completed_at).getTime();
          const dateB = new Date(b.completed_at).getTime();
          return (isNaN(dateB) ? 0 : dateB) - (isNaN(dateA) ? 0 : dateA);
        });

      const totalExams = userResults.length;
      if (totalExams === 0) return { totalExams: 0 };

      const averageScore = Math.round(userResults.reduce((acc, r) => acc + (Number(r.score) || 0), 0) / totalExams);
      const totalQuestions = userResults.reduce((acc, r) => acc + (Number(r.total_questions) || 0), 0);
      const totalCorrect = userResults.reduce((acc, r) => acc + (Number(r.correct_answers) || 0), 0);
      const totalTime = userResults.reduce((acc, r) => acc + (Number(r.time_spent) || 0), 0);
      const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

      // Streak calculation
      let currentStreak = 0;
      const sortedDates = [...new Set(userResults.map(r => {
        const d = new Date(r.completed_at);
        return isNaN(d.getTime()) ? null : d.toDateString();
      }))]
        .filter((d): d is string => d !== null)
        .map(d => new Date(d))
        .sort((a, b) => b.getTime() - a.getTime());

      if (sortedDates.length > 0) {
        let checkDate = new Date();
        const lastExamDate = sortedDates[0];

        if (lastExamDate && !isNaN(lastExamDate.getTime()) && differenceInDays(checkDate, lastExamDate) <= 1) {
          currentStreak = 1;
          for (let i = 1; i < sortedDates.length; i++) {
            if (differenceInDays(sortedDates[i - 1], sortedDates[i]) === 1) {
              currentStreak++;
            } else {
              break;
            }
          }
        }
      }

      // Subcategory stats
      const subStats = (subcategories || []).map((sub, index) => {
        if (!sub) return null;
        const relevantScores: number[] = [];
        userResults.forEach(result => {
          if (!result) return;
          const exam = exams?.find(e => e.id === result.exam_id);
          if (exam?.subcategory_id === sub.id) {
            relevantScores.push(Number(result.score) || 0);
          } else if (result.block_results && Array.isArray(result.block_results)) {
            const block = result.block_results.find((b: any) =>
              b && (b.blockNumber === index + 1 || b.blockName?.toLowerCase().includes(sub.name?.toLowerCase() || ''))
            );
            if (block) relevantScores.push(Number(block.percentage) || 0);
          }
        });

        const count = relevantScores.length;
        const avg = count ? Math.round(relevantScores.reduce((a, b) => a + b, 0) / count) : 0;
        return { ...sub, avg, count, best: count ? Math.max(...relevantScores) : 0 };
      }).filter((s): s is any => s !== null && s.count > 0);

      const weakPoints = subStats.filter(s => (s.avg || 0) < 70).sort((a, b) => (a.avg || 0) - (b.avg || 0)).slice(0, 3);
      const strengths = subStats.filter(s => (s.avg || 0) >= 70).sort((a, b) => (b.avg || 0) - (a.avg || 0)).slice(0, 3);

      // Prontidão ANAC: percentual de matérias estudadas que atingiram a nota de corte (>= 70%)
      const masteredSubjectsCount = subStats.filter(s => (s.avg || 0) >= 70).length;
      const anacReadiness = subStats.length > 0
        ? Math.round((masteredSubjectsCount / subStats.length) * 100)
        : 0;

      // Evolução temporal invertida para ordem cronológica
      const allEvolution = [...userResults].reverse().map((r) => {
        return {
          date: formatDateSafe(r?.completed_at, 'dd/MM', '--'),
          score: Number(r?.score) || 0
        };
      });

      const pieData = [
        { name: 'Corretas', value: totalCorrect, color: '#10b981' },
        { name: 'Incorretas', value: Math.max(0, totalQuestions - totalCorrect), color: '#ef4444' }
      ];

      return {
        userResults,
        totalExams,
        averageScore,
        totalTime,
        totalQuestions,
        totalCorrect,
        accuracy,
        currentStreak,
        weakPoints,
        strengths,
        subStats,
        anacReadiness,
        masteredSubjectsCount,
        allEvolution,
        pieData
      };
    } catch (error) {
      console.error("Error processing progress stats:", error);
      return {
        totalExams: 0,
        error: true,
        userResults: [],
        allEvolution: [],
        pieData: [],
        weakPoints: [],
        strengths: [],
        subStats: [],
        anacReadiness: 0,
        masteredSubjectsCount: 0,
        averageScore: 0,
        accuracy: 0,
        currentStreak: 0,
        totalQuestions: 0,
        totalCorrect: 0,
        totalTime: 0
      };
    }
  }, [examResults, exams, subcategories]);

  // Gráfico filtrado por range (10, 20 ou all)
  const displayedEvolutionData = useMemo(() => {
    if (!stats?.allEvolution) return [];
    if (chartRange === '10') return stats.allEvolution.slice(-10);
    if (chartRange === '20') return stats.allEvolution.slice(-20);
    return stats.allEvolution;
  }, [stats, chartRange]);

  const filteredHistory = useMemo(() => {
    if (!stats || !stats.userResults) return [];
    return stats.userResults.filter(r => {
      if (!r) return false;
      const exam = exams?.find(e => e.id === r.exam_id);
      const matchesSearch = !searchQuery || (exam?.title?.toLowerCase()?.includes(searchQuery.toLowerCase()) ?? false);
      const matchesFilter = historyFilter === 'all' || r.exam_mode === historyFilter;
      return matchesSearch && matchesFilter;
    });
  }, [stats, historyFilter, searchQuery, exams]);

  if (authLoading || resultsLoading || examsLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center pt-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || !canAccessProgress) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-32 pb-20 container mx-auto px-4 max-w-lg">
          <PlanGate requiredPlan="completo" feature="Ver Progresso Detalhado">
            <div />
          </PlanGate>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />

      <main className="flex-1 pt-20 sm:pt-24 pb-12">
        <div className="container mx-auto px-3 sm:px-6 max-w-6xl">
          <ErrorBoundary fallbackTitle="Painel de Progresso">
            <AIDiagnosticModal
              isOpen={isDiagnosticOpen}
              onClose={() => setIsDiagnosticOpen(false)}
              examResults={examResults || []}
              subcategories={subcategories || []}
              exams={exams || []}
              userCreatedAt={user?.created_at}
              userEmail={user?.email}
            />

            {!stats || stats.totalExams === 0 ? (
              <>
                <div className="mb-4 flex justify-end">
                  <Button
                    onClick={() => setIsDiagnosticOpen(true)}
                    className="gap-2 rounded-lg bg-blue-600 px-3 text-xs font-bold text-white shadow-sm hover:bg-blue-700 sm:h-10 sm:px-5 sm:text-sm"
                  >
                    <Sparkles className="h-4 w-4 shrink-0" />
                    Diagnóstico com Mike
                  </Button>
                </div>
                <Card className="rounded-xl border-dashed p-8 text-center sm:p-12">
                  <BarChart3 className="mx-auto mb-4 h-12 w-12 text-muted-foreground/30" />
                  <h2 className="mb-2 text-lg font-bold">Nenhum simulado concluído ainda</h2>
                  <p className="mx-auto mb-6 max-w-md text-xs text-muted-foreground sm:text-sm">
                    Conclua seu primeiro simulado para ver aqui o seu progresso resumido: média geral e total de questões respondidas.
                  </p>
                  <Button asChild className="rounded-lg font-semibold hover-yellow">
                    <Link to="/simulados">Encontrar Simulados</Link>
                  </Button>
                  {!canAccessFullProgress && (
                    <div className="mx-auto mt-8 max-w-lg rounded-lg border border-primary/20 bg-primary/5 p-4 text-left">
                      <p className="text-sm font-bold text-foreground">No Plano Completo, seu progresso vai além do resumo</p>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-muted-foreground sm:text-sm">
                        <li>Curva de aprendizado e histórico completo de simulados</li>
                        <li>Pontos de atenção por matéria e prontidão para a prova</li>
                        <li>Diagnóstico de Desempenho com Mike (após 3 simulados concluídos e 7 dias de cadastro)</li>
                      </ul>
                      <Button asChild variant="outline" size="sm" className="mt-4 rounded-lg font-semibold">
                        <Link to="/premium">Conhecer o Completo</Link>
                      </Button>
                    </div>
                  )}
                </Card>
              </>
            ) : (
              <>
                <section
                  aria-label="Resumo do estudante"
                  className="relative isolate overflow-hidden rounded-xl border border-primary/20 bg-cover bg-center px-4 py-4 sm:px-6 sm:py-5 text-white shadow-md"
                  style={{
                    backgroundImage: "linear-gradient(90deg, rgba(7, 24, 57, .94) 0%, rgba(12, 45, 93, .78) 48%, rgba(12, 45, 93, .12) 100%), url('/images/landing/hero-bg.jpg')",
                  }}
                >
                  <div className="relative z-10 flex min-h-[88px] items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wide text-amber-300">
                          Estudante Voe Certo
                        </span>
                        <Link
                          to="/perfil"
                          title="Defina ou altere sua meta no perfil"
                          className="max-w-[120px] truncate rounded-full bg-white/15 px-2 py-0.5 text-[9px] sm:text-[10px] text-white/90 hover:bg-white/25"
                        >
                          {targetRoleLabel}
                        </Link>
                      </div>
                      <p className="mt-2 text-[10px] uppercase tracking-wider text-white/70">Aeronauta</p>
                      <p className="truncate text-lg sm:text-2xl font-black">
                        {profile?.full_name || user?.email?.split('@')[0] || 'Aeronauta'}
                      </p>
                      <p className="mt-1 hidden text-[10px] font-semibold text-amber-300 lg:block sm:text-xs">
                        Meta da Banca: Mínimo 70% por Bloco
                      </p>
                      <div className="mt-1 flex items-center justify-between gap-2 lg:hidden">
                        <p className="min-w-0 flex-1 text-[10px] font-semibold leading-tight text-amber-300">
                          Meta da Banca: Mínimo 70% por Bloco
                        </p>
                        <Button
                          onClick={() => setIsDiagnosticOpen(true)}
                          aria-label="Abrir diagnóstico com Mike"
                          className="h-7 shrink-0 gap-1 rounded-md bg-blue-600 px-2 text-[9px] font-bold text-white shadow-sm hover:bg-blue-700"
                        >
                          <Sparkles className="h-3 w-3" />
                          Diagnóstico com Mike
                        </Button>
                      </div>
                    </div>

                    <div className="hidden shrink-0 flex-col items-end gap-2 lg:flex">
                      <Button
                        onClick={() => setIsDiagnosticOpen(true)}
                        className="h-9 gap-2 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
                      >
                        <Sparkles className="h-4 w-4" />
                        Diagnóstico com Mike
                      </Button>
                      <div className="flex gap-3">
                        <div className="min-w-[118px] rounded-lg border border-white/15 bg-slate-950/25 px-3 py-2">
                          <span className="block text-[10px] font-bold uppercase tracking-wide text-white/70">Sequência</span>
                          <span className="flex items-center gap-1.5 text-lg font-black">
                            <Flame className="w-4 h-4 text-orange-400" />
                            {stats.currentStreak} {stats.currentStreak === 1 ? 'dia' : 'dias'}
                          </span>
                        </div>
                        <div className="min-w-[118px] rounded-lg border border-white/15 bg-slate-950/25 px-3 py-2">
                          <span className="block text-[10px] font-bold uppercase tracking-wide text-white/70">Questões</span>
                          <span className="flex items-center gap-1.5 text-lg font-black">
                            <Hash className="w-4 h-4 text-sky-300" />
                            {stats.totalQuestions}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                <div className="mt-3 grid grid-cols-2 gap-3 lg:hidden">
                  <div className="flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2.5 shadow-sm">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Sequência</span>
                      <p className="text-lg font-black">{stats.currentStreak} {stats.currentStreak === 1 ? 'dia' : 'dias'}</p>
                    </div>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/10 text-orange-500">
                      <Flame className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2.5 shadow-sm">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Questões</span>
                      <p className="text-lg font-black">{stats.totalQuestions}</p>
                    </div>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/10 text-sky-500">
                      <Hash className="w-4 h-4" />
                    </span>
                  </div>
                </div>

                {/* Plano Gratuito: progresso resumido (média geral e total de questões).
                    Progresso completo/histórico é benefício do Plano Completo. */}
                {!canAccessFullProgress && (
                  <>
                    <section aria-label="Progresso resumido" className="mt-3 grid grid-cols-3 gap-3">
                      <div className="rounded-xl border border-border bg-card px-3 py-3 text-center shadow-sm">
                        <span className="block text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Média geral</span>
                        <p className="mt-1 text-xl font-black text-primary">{stats.averageScore}%</p>
                      </div>
                      <div className="rounded-xl border border-border bg-card px-3 py-3 text-center shadow-sm">
                        <span className="block text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Simulados</span>
                        <p className="mt-1 text-xl font-black">{stats.totalExams}</p>
                      </div>
                      <div className="rounded-xl border border-border bg-card px-3 py-3 text-center shadow-sm">
                        <span className="block text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Questões</span>
                        <p className="mt-1 text-xl font-black">{stats.totalQuestions}</p>
                      </div>
                    </section>
                    <div className="mt-3">
                      <PlanGate
                        requiredPlan="completo"
                        feature="Progresso completo e histórico"
                        message="Curva de desempenho, pontos de atenção, melhores matérias, prontidão da banca, histórico de simulados e o Diagnóstico de Desempenho com Mike são benefícios do Plano Completo. No Gratuito você acompanha o progresso resumido acima."
                      >
                        <div />
                      </PlanGate>
                    </div>
                  </>
                )}

                {canAccessFullProgress && (
                <div className="mt-3 grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
                  <div className="contents lg:col-span-7 lg:col-start-1 lg:flex lg:flex-col lg:gap-3">
                    <section className="order-2 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:order-none">
                    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                      <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-destructive">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Pontos de Atenção (&lt;70%)</span>
                      </div>
                      <div className="space-y-3">
                        {stats.weakPoints && stats.weakPoints.length > 0 ? stats.weakPoints.map(wp => (
                          <div key={wp?.id || wp?.name} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="max-w-[170px] truncate font-semibold">{wp?.name || 'Bloco'}</span>
                              <span className="font-bold text-destructive">{wp?.avg || 0}%</span>
                            </div>
                            <Progress value={wp?.avg || 0} className="h-1.5 rounded-sm bg-destructive/15 [&>div]:bg-destructive" />
                            <div className="flex justify-end">
                              <Link
                                to={`/simulado-profissao/${wp?.category_id || ''}?modo=bloco&bloco_id=${wp?.id || ''}&nome_bloco=${encodeURIComponent(wp?.name || '')}`}
                                className="flex items-center gap-0.5 text-[10px] font-bold text-accent hover:underline"
                              >
                                <Zap className="w-2.5 h-2.5 fill-current" /> Treinar Bloco
                              </Link>
                            </div>
                          </div>
                        )) : (
                          <p className="py-2 text-xs italic text-muted-foreground">Nenhum bloco crítico detectado no momento.</p>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                      <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                        <Trophy className="w-3.5 h-3.5" />
                        <span>Melhores Matérias (&ge;70%)</span>
                      </div>
                      <div className="space-y-3">
                        {stats.strengths && stats.strengths.length > 0 ? stats.strengths.map(s => (
                          <div key={s?.id || s?.name} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="max-w-[170px] truncate font-semibold">{s?.name || 'Matéria'}</span>
                              <span className="font-bold text-emerald-600 dark:text-emerald-400">{s?.avg || 0}%</span>
                            </div>
                            <Progress value={s?.avg || 0} className="h-1.5 rounded-sm bg-emerald-500/15 [&>div]:bg-emerald-500" />
                            <p className="pt-0.5 text-right text-[10px] font-medium text-muted-foreground">
                              {s?.count || 0} simulados realizados
                            </p>
                          </div>
                        )) : (
                          <p className="py-2 text-xs italic text-muted-foreground">Realize mais simulados para consolidar suas matérias fortes.</p>
                        )}
                      </div>
                    </div>
                    </section>

                    <section className="order-5 min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5 lg:order-none">
                      <div className="mb-3 flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
                        <h2 className="text-sm font-bold sm:text-base">Histórico de Simulados</h2>
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="relative min-w-0 flex-1 sm:flex-none">
                            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/60" />
                            <Input
                              placeholder="Buscar prova..."
                              value={searchQuery}
                              onChange={e => setSearchQuery(e.target.value)}
                              className="h-8 w-full rounded-lg pl-8 text-xs sm:w-40"
                            />
                          </div>
                          <Select
                            value={historyFilter}
                            onValueChange={value => {
                              if (value === 'all' || value === 'bloco' || value === 'livre' || value === 'banca') {
                                setHistoryFilter(value);
                              }
                            }}
                          >
                            <SelectTrigger className="h-8 w-[116px] rounded-lg text-[10px] sm:w-32 sm:text-xs">
                              <SelectValue placeholder="Modo" />
                            </SelectTrigger>
                            <SelectContent className="rounded-lg">
                              <SelectItem value="all">Todos Modos</SelectItem>
                              <SelectItem value="bloco">Bloco</SelectItem>
                              <SelectItem value="livre">Livre</SelectItem>
                              <SelectItem value="banca">Modo Banca</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="max-h-[320px] divide-y divide-border/60 overflow-y-auto overscroll-contain pr-1 sm:max-h-[360px]">
                        {filteredHistory.map(result => {
                          const exam = exams?.find(e => e.id === result.exam_id);
                          const passed = (Number(result.score) || 0) >= 70;

                          return (
                            <div key={result.id} className="flex items-center justify-between gap-2 rounded-lg px-1 py-2.5 transition-colors hover:bg-muted/30 sm:gap-3">
                              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-[10px] font-black sm:h-10 sm:w-10 sm:text-xs ${
                                  passed
                                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                    : 'border-destructive/30 bg-destructive/10 text-destructive'
                                }`}>
                                  {Number(result.score) || 0}%
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-[11px] font-bold sm:text-sm">{exam?.title || 'Simulado Geral'}</p>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[9px] text-muted-foreground sm:gap-2 sm:text-[11px]">
                                    <span className="font-semibold uppercase text-accent">{result.exam_mode || 'Livre'}</span>
                                    <span>•</span>
                                    <span>{formatDateSafe(result.completed_at, "dd 'de' MMM, HH:mm", 'Data indisponível')}</span>
                                    <span className="sm:hidden">• {Math.round((Number(result.time_spent) || 0) / 60)} min</span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                                <div className="hidden text-right sm:block">
                                  <span className="block text-[10px] font-bold uppercase text-muted-foreground">Tempo</span>
                                  <span className="text-xs font-semibold">{Math.round((Number(result.time_spent) || 0) / 60)} min</span>
                                </div>
                                <Button asChild size="sm" variant="outline" className="h-7 rounded-lg px-2 text-[10px] sm:px-2.5 sm:text-xs">
                                  <Link to={`/resultado/${result.id}`}>Ver Detalhes</Link>
                                </Button>
                              </div>
                            </div>
                          );
                        })}

                        {filteredHistory.length === 0 && (
                          <div className="py-8 text-center text-xs italic text-muted-foreground">
                            Nenhum simulado encontrado para os filtros selecionados.
                          </div>
                        )}
                      </div>

                    </section>
                  </div>

                  <div className="contents lg:col-span-5 lg:col-start-8 lg:flex lg:flex-col lg:gap-3">
                    <section className="order-3 min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5 lg:order-none">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Média Geral de Acertos</span>
                      <span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${
                        stats.averageScore >= 70
                          ? 'bg-emerald-500/10 text-emerald-600'
                          : 'bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-300'
                      }`}>
                        {stats.averageScore >= 70 ? 'Apto ANAC' : 'Abaixo da Meta'}
                      </span>
                    </div>
                    <p className="text-3xl font-black tracking-tight text-primary sm:text-4xl">{stats.averageScore}%</p>

                    <div className="mt-2 flex items-center gap-1 border-b border-border/60 pb-2">
                      {(['10', '20', 'all'] as const).map(range => (
                        <button
                          key={range}
                          onClick={() => setChartRange(range)}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                            chartRange === range
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-muted/70 text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {range === 'all' ? 'Todos' : `Últimos ${range}`}
                        </button>
                      ))}
                    </div>

                    <div className="mt-2 flex items-center justify-between text-xs font-bold">
                      <span className="text-foreground">Curva de Desempenho</span>
                      <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">Meta ANAC: 70%</span>
                    </div>
                    <div className="h-[165px] min-h-[165px] w-full pt-1">
                      {displayedEvolutionData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={165}>
                          <AreaChart data={displayedEvolutionData} margin={{ top: 8, right: 4, left: -25, bottom: 0 }}>
                            <defs>
                              <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <XAxis dataKey="date" stroke="#888888" fontSize={9} tickLine={false} axisLine={false} />
                            <YAxis domain={[0, 100]} stroke="#888888" fontSize={9} tickLine={false} axisLine={false} ticks={[0, 50, 70, 100]} />
                            <ReferenceLine y={70} stroke="#10b981" strokeDasharray="3 3" />
                            <Tooltip
                              content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                  const data = payload[0].payload;
                                  return (
                                    <div className="rounded-lg border border-border bg-popover p-2 text-xs text-popover-foreground shadow-md">
                                      <p className="font-bold">{data.score}% de acertos</p>
                                      <p className="text-[10px] text-muted-foreground">{data.date}</p>
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                            <Area type="monotone" dataKey="score" stroke="#F59E0B" strokeWidth={2.5} fillOpacity={1} fill="url(#scoreGradient)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs italic text-muted-foreground">
                          Dados insuficientes para gerar a curva
                        </div>
                      )}
                    </div>
                    </section>

                    <section className="order-4 flex min-w-0 items-center justify-between gap-4 overflow-hidden rounded-xl border border-blue-900 bg-gradient-to-r from-[#0b1c42] to-[#123b78] p-4 text-white shadow-sm sm:p-5 lg:order-none">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wide text-amber-300">Prontidão da Banca</span>
                      <p className="mt-0.5 text-base font-black">{stats.anacReadiness}% Concluído</p>
                      <p className="mt-1 max-w-[220px] text-[11px] leading-snug text-white/75">
                        {stats.masteredSubjectsCount} de {stats.subStats?.length || 0} matérias acima de 70%
                      </p>
                    </div>
                    <div className="relative flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full border-[6px] border-white/15">
                      <div
                        className="absolute inset-[-6px] rounded-full"
                        style={{
                          background: `conic-gradient(#60a5fa ${stats.anacReadiness}%, transparent ${stats.anacReadiness}%)`,
                          mask: 'radial-gradient(farthest-side, transparent calc(100% - 6px), #000 calc(100% - 5px))',
                          WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 6px), #000 calc(100% - 5px))',
                        }}
                      />
                      <span className="text-xs font-black">{stats.anacReadiness}%</span>
                    </div>
                    </section>

                    <div className="order-6 grid min-h-[160px] grid-cols-2 gap-3 lg:order-none lg:min-h-0 lg:flex-1">
                      <article className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-emerald-500/25 bg-card p-3 text-center shadow-sm sm:p-4">
                        <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-5 w-5" />
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Total de Acertos</span>
                        <span className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">{stats.totalCorrect}</span>
                      </article>
                      <article className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-destructive/25 bg-card p-3 text-center shadow-sm sm:p-4">
                        <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                          <XCircle className="h-5 w-5" />
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Total de Erros</span>
                        <span className="mt-1 text-2xl font-black text-destructive">{Math.max(0, stats.totalQuestions - stats.totalCorrect)}</span>
                      </article>
                    </div>
                  </div>
                </div>
                )}
              </>
            )}
          </ErrorBoundary>
        </div>
      </main>

      <Footer />
    </div>
  );
}

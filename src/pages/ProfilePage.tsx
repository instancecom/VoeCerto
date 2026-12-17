import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Edit2, Loader2, ArrowRight, ExternalLink, Plus,
  Award, FileText, ChevronRight, SlidersHorizontal,
  TrendingUp, Target, Check, Clock3,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { BadgePreviewModal } from '@/components/badges/BadgePreviewModal';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { getInsigniaFallback } from '@/hooks/useInsigniasFallback';
import { useAuth } from '@/contexts/AuthContext';
import { usePlan } from '@/hooks/usePlan';
import { useUserInsignias, type Insignia } from '@/hooks/useInsignias';
import { useUserResults } from '@/hooks/useExams';
import {
  useCareerGuideWithSteps,
  useGuideStepProgress,
  useLastStartedCareerGuide,
} from '@/hooks/useCareerGuides';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const AVIATION_ROLES = [
  { value: 'piloto_privado', label: 'Piloto Privado (PP)' },
  { value: 'piloto_comercial', label: 'Piloto Comercial (PC)' },
  { value: 'comissario_voo', label: 'Comissário de Voo (CMS)' },
  { value: 'mecanico_manutencao', label: 'Mecânico de Manutenção (MMA)' },
  { value: 'agente_aeroporto', label: 'Agente de Aeroporto' },
  { value: 'controlador_voo', label: 'Controlador de Tráfego Aéreo' },
  { value: 'outro', label: 'Outra área na aviação' },
];

const getDriveImageUrl = (url: string | null): string | null => {
  if (!url) return null;
  if (url.includes('lh3.googleusercontent.com')) return url;
  const ucMatch = url.match(/drive\.google\.com\/uc\?export=view&id=([^&]+)/);
  if (ucMatch) return `https://lh3.googleusercontent.com/d/${ucMatch[1]}`;
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (fileMatch) return `https://lh3.googleusercontent.com/d/${fileMatch[1]}`;
  return url;
};

interface UserPreferences {
  bio: string;
  targetRole: string;
  targetExamDate: string;
}

export default function ProfilePage() {
  const { user, profile, signOut, refreshProfile, isAdmin } = useAuth();
  const { currentPlan, planLabel } = usePlan();
  const navigate = useNavigate();
  const { data: examResults = [], isLoading: loadingResults } = useUserResults();
  const { data: lastStartedGuideId } = useLastStartedCareerGuide(user?.id);
  const { data: lastStartedGuide, isLoading: loadingGuide } = useCareerGuideWithSteps(lastStartedGuideId ?? undefined);
  const { data: guideProgress = [] } = useGuideStepProgress(lastStartedGuideId ?? undefined);

  // ── Preferências e Edição ──
  const storageKey = user?.id ? `voecerto_user_prefs_${user.id}` : 'voecerto_user_prefs_guest';

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [bio, setBio] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [targetExamDate, setTargetExamDate] = useState('');
  const [recebeMarketing, setRecebeMarketing] = useState(profile?.recebe_marketing ?? true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);
  const [daysRemaining, setDaysRemaining] = useState<number | null>(null);

  // Modal de preview da insígnia
  const [selectedBadge, setSelectedBadge] = useState<Insignia | null>(null);
  const [selectedEarnedAt, setSelectedEarnedAt] = useState<string | undefined>(undefined);

  // Carrega preferências salvas
  useEffect(() => {
    if (profile?.full_name) {
      setFullName(profile.full_name);
    }
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed: UserPreferences = JSON.parse(stored);
        if (parsed.bio !== undefined) setBio(parsed.bio);
        if (parsed.targetRole !== undefined) setTargetRole(parsed.targetRole);
        if (parsed.targetExamDate !== undefined) setTargetExamDate(parsed.targetExamDate);
      }
    } catch {}
  }, [profile?.full_name, storageKey]);

  useEffect(() => {
    setRecebeMarketing(profile?.recebe_marketing ?? true);
  }, [profile?.recebe_marketing]);

  // ── Dias restantes da assinatura ──
  useEffect(() => {
    if (profile?.plan_expires_at) {
      const expiresAt = new Date(profile.plan_expires_at);
      const now = new Date();
      const diffMs = expiresAt.getTime() - now.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      setDaysRemaining(diffDays > 0 ? diffDays : 0);
    } else {
      setDaysRemaining(null);
    }
  }, [profile?.plan_expires_at]);

  // ── Insígnias Conquistadas ──
  const { data: userInsignias = [], isLoading: loadingInsignias } = useUserInsignias();
  const earnedInsignias = userInsignias.filter(ui => ui.insignia);
  const guideSteps = lastStartedGuide?.steps ?? [];
  const completedGuideStepIds = new Set(
    guideProgress.filter(progress => progress.completed).map(progress => progress.step_id),
  );
  const completedGuideSteps = guideSteps.filter(step => completedGuideStepIds.has(step.id)).length;
  const guideProgressPercent = guideSteps.length
    ? Math.round((completedGuideSteps / guideSteps.length) * 100)
    : 0;
  const nextGuideStep = guideSteps.find(step => !completedGuideStepIds.has(step.id));

  // ── Currículos Criados ──
  const { data: savedCurriculums = [], isLoading: loadingCurriculums } = useQuery({
    queryKey: ['curriculums-profile', user?.id],
    queryFn: async () => {
      if (!user) return [];

      // 1. Supabase
      const { data: list } = await supabase
        .from('curriculum_data')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

      // 2. Armazenamento local
      const localKey = `voo_certo_curriculums_${user.id}`;
      let localList: any[] = [];
      try {
        const stored = localStorage.getItem(localKey);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) localList = parsed;
        }
      } catch {}

      const merged = new Map<string, { id: string; title: string; updatedAt: string; summary?: string }>();

      (list || []).forEach(c => {
        merged.set(c.id, {
          id: c.id,
          title: c.profession || 'Currículo de Aviação',
          updatedAt: c.updated_at || c.created_at,
          summary: c.summary,
        });
      });

      localList.forEach(c => {
        const key = c.id || c.profession;
        if (!merged.has(key)) {
          merged.set(key, {
            id: c.id || key,
            title: c.profession || 'Currículo de Aviação',
            updatedAt: c.updated_at || new Date().toISOString(),
            summary: c.summary,
          });
        }
      });

      return Array.from(merged.values());
    },
    enabled: !!user?.id,
  });

  // ── Salvar Perfil ──
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSaving(true);
    try {
      // 1. Atualiza no Supabase
      const trimmedName = fullName.trim();
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: trimmedName,
          recebe_marketing: recebeMarketing,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id);

      if (error) throw error;

      // 2. Salva preferências
      const prefs: UserPreferences = {
        bio: bio.trim().slice(0, 200),
        targetRole,
        targetExamDate,
      };
      localStorage.setItem(storageKey, JSON.stringify(prefs));

      await refreshProfile();
      setIsEditModalOpen(false);
      toast.success('Perfil atualizado com sucesso!');
    } catch {
      toast.error('Não foi possível salvar as alterações.');
    } finally {
      setIsSaving(false);
    }
  };

  // ── Cancelar Assinatura via Cakto API ──
  const handleManageOrCancelSubscription = async () => {
    if (!profile?.cakto_subscription_id && !isAdmin) {
      toast.error("Nenhuma assinatura ativa encontrada para cancelar.");
      return;
    }
    setShowCancelDialog(true);
  };

  const handleCancelSubscription = async () => {
    if (isAdmin) {
      toast.error("Administradores não possuem assinatura para cancelar.");
      setShowCancelDialog(false);
      return;
    }
    setIsCanceling(true);
    try {
      const { data, error } = await supabase.functions.invoke("cancel-subscription", {
        body: {},
      });

      if (error) throw new Error(error.message || "Erro ao cancelar assinatura");

      toast.success("Assinatura cancelada. Seu acesso Completo continua até o fim do período já pago.");
      setShowCancelDialog(false);
      await refreshProfile();
    } catch {
      toast.error("Não foi possível cancelar a assinatura. Tente novamente.");
    } finally {
      setIsCanceling(false);
    }
  };

  const getInitials = () => {
    const name = profile?.full_name || user?.email || '';
    const parts = name.trim().split(/[\s@]+/);
    if (parts.length >= 2 && parts[0] && parts[1]) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const selectedRoleLabel = AVIATION_ROLES.find(r => r.value === targetRole)?.label;

  const examDateFormatted = targetExamDate
    ? format(new Date(targetExamDate + 'T12:00:00'), "MMMM 'de' yyyy", { locale: ptBR })
    : null;

  const planExpiryFormatted = profile?.plan_expires_at
    ? format(new Date(profile.plan_expires_at), "dd/MM/yyyy", { locale: ptBR })
    : null;
  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Aeronauta';
  const firstName = displayName.trim().split(/\s+/)[0];
  const avatarUrl = getDriveImageUrl(profile?.avatar_url ?? null);

  if (!user) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center pt-20 px-4">
          <p className="text-muted-foreground text-sm">Faça login para acessar seu perfil.</p>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />

      <main className="flex-1 pt-20 sm:pt-24 pb-16">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-3 text-[11px] text-muted-foreground">
            <Link to="/" className="hover:text-foreground/75">Início</Link>
            <span className="mx-2">/</span>
            <span className="font-semibold text-foreground">Meu perfil</span>
          </div>

          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="relative isolate min-h-[260px] overflow-hidden rounded-[18px] bg-[#071b37] shadow-md shadow-slate-950/10 sm:min-h-[280px]"
          >
            <img
              src="/images/landing/hero-bg.jpg"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_43%]"
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-blue-950/80 via-blue-900/45 to-transparent" />

            <div className="flex min-h-[260px] flex-col justify-center p-5 font-sans sm:min-h-[280px] sm:p-8 md:p-10">
              <div className="max-w-2xl">
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/70 bg-white/15 text-sm font-bold text-white backdrop-blur-md sm:h-16 sm:w-16">
                    {avatarUrl ? (
                      <>
                        <img
                          src={avatarUrl}
                          alt=""
                          className="h-full w-full object-cover"
                          onError={(event) => {
                            event.currentTarget.classList.add('hidden');
                            event.currentTarget.nextElementSibling?.classList.remove('hidden');
                          }}
                        />
                        <span className="hidden">{getInitials()}</span>
                      </>
                    ) : getInitials()}
                  </div>

                  <div className="min-w-0">
                    <h1 className="text-[clamp(2rem,4vw,3rem)] font-bold leading-tight tracking-[-0.035em] text-white">
                      Olá, {firstName}.
                    </h1>
                    <p className="mt-1 truncate text-xs text-white/80 sm:text-sm">{user.email}</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-white/90 sm:text-xs">
                  <span>{selectedRoleLabel || 'Aeronauta em formação'}</span>
                  {examDateFormatted && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Meta ANAC: {examDateFormatted}</span>
                    </>
                  )}
                </div>

                {bio && (
                  <p className="mt-2 max-w-xl text-xs leading-relaxed text-white/75 line-clamp-2">
                    {bio}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-1">
                  <Button
                    variant="ghost"
                    onClick={() => setIsEditModalOpen(true)}
                    className="group h-8 gap-1.5 rounded-full bg-transparent px-3 text-[11px] font-medium text-white shadow-none hover:bg-transparent hover:text-white"
                  >
                    <Edit2 className="h-3 w-3 text-white transition-colors group-hover:text-[#0868f9]" />
                    <span className="transition-colors group-hover:text-[#0868f9]">Editar perfil</span>
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => setIsEditModalOpen(true)}
                    className="group h-8 gap-1.5 rounded-full bg-transparent px-3 text-[11px] font-medium text-white/75 shadow-none hover:bg-transparent hover:text-white/75"
                  >
                    <SlidersHorizontal className="h-3 w-3 text-white/75 transition-all group-hover:text-white group-hover:drop-shadow-[0_0_6px_rgba(255,255,255,0.55)]" />
                    <span className="transition-all group-hover:text-white group-hover:drop-shadow-[0_0_6px_rgba(255,255,255,0.55)]">
                      Preferências
                    </span>
                  </Button>
                </div>
              </div>
            </div>
          </motion.section>

          <div className="mb-3 mt-7 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[#08234a] dark:text-white sm:text-2xl">
                Visão geral
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Progresso, conquistas e documentos em um só lugar.
              </p>
            </div>
            <Link
              to="/meu-progresso"
              className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-foreground hover:text-foreground/75"
            >
              Ver meu progresso <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-3 divide-x divide-slate-200 border-y border-slate-200 py-3 dark:divide-slate-800 dark:border-slate-800">
            {[
              { label: 'Simulados concluídos', value: loadingResults ? '—' : examResults.length, Icon: TrendingUp },
              { label: 'Insígnias conquistadas', value: earnedInsignias.length, Icon: Award },
              { label: 'Currículos salvos', value: savedCurriculums.length, Icon: FileText },
            ].map(({ label, value, Icon }) => (
              <div
                key={label}
                className="flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 text-center sm:flex-row sm:gap-3 sm:px-5 sm:text-left"
              >
                <Icon className="h-4 w-4 shrink-0 text-slate-500 sm:h-5 sm:w-5" />
                <div className="min-w-0">
                  <p className="text-lg font-bold leading-tight text-[#10213a] dark:text-white sm:text-2xl">{value}</p>
                  <p className="text-[8px] leading-tight text-muted-foreground sm:text-[10px]">{label}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 grid gap-0 border-b border-slate-200 dark:border-slate-800 lg:grid-cols-[1.25fr_.85fr]">
            <section className="min-w-0 py-5 lg:pr-7">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold tracking-tight text-[#10213a] dark:text-white">Minha preparação</h3>
                  <p className="mt-1 text-[10px] text-muted-foreground">Mais um passo de cada vez. Você está evoluindo.</p>
                </div>
                {lastStartedGuide && (
                  <Link to={`/guia-carreira/${lastStartedGuide.id}`} className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-foreground hover:text-foreground/75">
                    Abrir guia <ChevronRight className="h-3 w-3" />
                  </Link>
                )}
              </div>

              {loadingGuide ? (
                <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Carregando sua jornada...
                </div>
              ) : lastStartedGuide && guideSteps.length > 0 ? (
                <>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#10213a] dark:text-white">
                    <span className="truncate">{lastStartedGuide.title}</span>
                    <span className="shrink-0 text-foreground">{guideProgressPercent}% concluído</span>
                  </div>
                  <div
                    className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                    role="progressbar"
                    aria-label="Progresso do guia de carreira"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={guideProgressPercent}
                  >
                    <div
                      className="h-full rounded-full bg-[#0868f9] transition-all"
                      style={{ width: `${guideProgressPercent}%` }}
                    />
                  </div>
                  <div className="mt-4 flex items-start gap-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <Target className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#10213a] dark:text-white">
                        {nextGuideStep ? `Próximo passo: ${nextGuideStep.title}` : 'Parabéns! Você concluiu este guia.'}
                      </p>
                      {nextGuideStep?.estimated_time && (
                        <p className="mt-1 inline-flex items-center gap-1 text-[9px] text-muted-foreground">
                          <Clock3 className="h-3 w-3" />
                          {nextGuideStep.estimated_time}
                        </p>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-2.5">
                    <Target className="h-4 w-4 shrink-0 text-slate-500" />
                    <p className="text-[11px] text-muted-foreground">Escolha um guia para acompanhar sua preparação.</p>
                  </div>
                  <Button asChild size="sm" className="h-8 shrink-0 rounded-full bg-[#0868f9] px-3 text-[10px] font-semibold text-white hover:bg-blue-700">
                    <Link to="/guia-carreira">Ver guias</Link>
                  </Button>
                </div>
              )}
            </section>

            <section className="border-t border-slate-200 py-5 dark:border-slate-800 lg:border-l lg:border-t-0 lg:pl-7">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-muted-foreground">Seu plano atual</p>
                <span className="inline-flex items-center gap-1 text-[8px] font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Ativo
                </span>
              </div>
              <h3 className="mt-2 text-2xl font-bold tracking-tight text-[#10213a] dark:text-white">
                {planLabel}
              </h3>
              <p className="mt-1 max-w-md text-[11px] leading-relaxed text-muted-foreground">
                {currentPlan === 'completo'
                  ? `Acesso completo${planExpiryFormatted ? ` até ${planExpiryFormatted}` : ''}. Aproveite todos os recursos da plataforma.`
                  : 'No Gratuito você já estuda com simulados, guias, Modo Banca e 1 Currículo IA. Conheça o plano Completo para desbloquear mais recursos.'}
              </p>
              <div className="my-3 flex flex-wrap gap-x-3 gap-y-1.5 text-[10px] font-medium text-muted-foreground">
                {(currentPlan === 'completo'
                  ? [
                      'Simulados',
                      'Guias',
                      'Modo Banca ilimitado',
                      'Mike IA (10 msgs/questão, até 80/dia)',
                      'Diagnóstico (a partir de 3 simulados + 7 dias)',
                      'Progresso completo',
                      'Currículos ilimitados + revisões IA',
                      'Insígnias acima de Bronze + Selo de honra ao mérito (LinkedIn)',
                    ]
                  : [
                      'Simulados',
                      'Guias',
                      '1 Currículo IA (ATS)',
                      'Modo Banca 1/dia',
                      'Insígnias até Bronze',
                    ]
                ).map((item) => (
                  <span key={item} className="inline-flex items-center gap-1">
                    <Check className="h-3 w-3 shrink-0 text-slate-500" /> {item}
                  </span>
                ))}
              </div>
              {currentPlan === 'completo' ? (
                <Button
                  onClick={handleManageOrCancelSubscription}
                  className="h-9 w-full max-w-sm rounded-full bg-[#0868f9] text-[11px] font-semibold text-white shadow-none hover:bg-[#0057df]"
                >
                  Gerenciar assinatura
                </Button>
              ) : (
                <Button asChild className="h-9 w-full max-w-sm rounded-full bg-[#0868f9] text-[11px] font-semibold text-white shadow-none hover:bg-blue-700">
                  <Link to="/premium">
                    Conhecer o Completo <ArrowRight className="ml-2 h-3.5 w-3.5" />
                  </Link>
                </Button>
              )}
            </section>
          </div>

          <div className="mt-5 grid gap-6 border-b border-slate-200 pb-5 dark:border-slate-800 lg:grid-cols-[1fr_1.05fr]">
            <section className="min-w-0 lg:pr-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold tracking-tight text-[#10213a] dark:text-white">
                    Conquistas recentes
                    <span className="text-xs font-medium text-muted-foreground">({earnedInsignias.length})</span>
                  </h2>
                  <p className="mt-1 text-[10px] text-muted-foreground">Cada etapa merece ser celebrada.</p>
                </div>
                <Link to="/conquistas" className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-foreground hover:text-foreground/75">
                  Ver todas <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {loadingInsignias ? (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : earnedInsignias.length === 0 ? (
                <div className="py-4">
                  <Award className="mb-2 h-7 w-7 text-slate-400" />
                  <p className="text-sm font-semibold text-foreground">Você ainda não conquistou insígnias</p>
                  <p className="mt-1 text-xs text-muted-foreground">Complete simulados para desbloquear suas medalhas.</p>
                  <Button asChild size="sm" variant="outline" className="mt-3 h-8 rounded-full text-xs font-semibold">
                    <Link to="/simulados">Iniciar simulado</Link>
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
                  {earnedInsignias.map((ui) => {
                    const insignia = ui.insignia!;
                    const fallback = getInsigniaFallback(insignia.name);
                    const imageUrl = getDriveImageUrl(insignia.model_url) || fallback?.model_url || null;

                    return (
                      <div
                        key={ui.id}
                        onClick={() => {
                          setSelectedBadge(insignia);
                          setSelectedEarnedAt(ui.earned_at);
                        }}
                        role="button"
                        tabIndex={0}
                        aria-label={`Ver insígnia ${insignia.name}`}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setSelectedBadge(insignia);
                            setSelectedEarnedAt(ui.earned_at);
                          }
                        }}
                        className="group flex min-w-0 cursor-pointer flex-col items-start rounded-md py-2 transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="mb-2 flex h-12 w-12 items-center justify-center sm:h-14 sm:w-14">
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={insignia.name}
                              className="h-full w-full object-contain"
                              onError={(event) => {
                                event.currentTarget.classList.add('hidden');
                                event.currentTarget.nextElementSibling?.classList.remove('hidden');
                              }}
                            />
                          ) : null}
                          <DynamicIcon
                            name={insignia.icon}
                            size={26}
                            className={imageUrl ? 'hidden text-slate-500' : 'text-slate-500'}
                          />
                        </div>
                        <span className="w-full truncate text-left text-[10px] font-semibold text-foreground sm:text-[11px]">
                          {insignia.name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="min-w-0 border-t border-slate-200 pt-5 dark:border-slate-800 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold tracking-tight text-[#10213a] dark:text-white">
                    Meus currículos <span className="ml-1 text-xs font-medium text-muted-foreground">({savedCurriculums.length})</span>
                  </h2>
                  <p className="mt-1 text-[10px] text-muted-foreground">Documentos para sua próxima oportunidade.</p>
                </div>
                <Button asChild size="sm" variant="ghost" className="h-8 rounded-full px-2 text-[10px] font-semibold text-foreground hover:bg-slate-100 dark:hover:bg-slate-800">
                  <Link to="/curriculo" className="flex items-center gap-1">
                    <Plus className="h-3.5 w-3.5" /> Criar
                  </Link>
                </Button>
              </div>

              {loadingCurriculums ? (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : savedCurriculums.length === 0 ? (
                <div className="py-4">
                  <FileText className="mb-2 h-6 w-6 text-slate-400" />
                  <p className="text-sm font-semibold text-foreground">Nenhum currículo salvo ainda</p>
                  <p className="mt-1 text-xs text-muted-foreground">Crie seu currículo com IA no padrão das companhias aéreas.</p>
                  <Button asChild size="sm" className="mt-3 h-8 rounded-full bg-[#0868f9] px-4 text-[10px] font-semibold text-white hover:bg-blue-700">
                    <Link to="/curriculo">Criar currículo</Link>
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {savedCurriculums.map((curr) => {
                    const dateFormatted = curr.updatedAt
                      ? format(new Date(curr.updatedAt), 'dd/MM/yyyy', { locale: ptBR })
                      : 'Recente';

                    return (
                      <div key={curr.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <FileText className="h-4 w-4 shrink-0 text-slate-500" />
                          <div className="min-w-0">
                            <p className="truncate text-[10px] font-semibold text-foreground sm:text-xs">{curr.title}</p>
                            <p className="mt-0.5 text-[9px] text-muted-foreground">Atualizado em {dateFormatted}</p>
                          </div>
                        </div>
                        <Button asChild size="sm" variant="ghost" className="h-8 shrink-0 rounded-full px-2 text-[9px] font-semibold text-foreground hover:bg-slate-100 dark:hover:bg-slate-800">
                          <Link to="/curriculo" className="flex items-center gap-1">
                            Abrir <ExternalLink className="h-3 w-3" />
                          </Link>
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <section className="border-b border-slate-200 py-5 dark:border-slate-800">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold tracking-tight text-[#10213a] dark:text-white">Dados do perfil</h2>
                <p className="mt-1 text-[10px] text-muted-foreground">Informações principais da sua conta.</p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setIsEditModalOpen(true)}
                className="h-8 rounded-full px-2 text-[10px] font-semibold text-foreground hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Edit2 className="mr-1.5 h-3.5 w-3.5" /> Editar
              </Button>
            </div>
            <dl className="grid grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-4">
              <div className="min-w-0">
                <dt className="text-[9px] font-semibold text-muted-foreground">Nome</dt>
                <dd className="mt-1 truncate text-[11px] font-medium">{displayName}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[9px] font-semibold text-muted-foreground">Área de interesse</dt>
                <dd className="mt-1 truncate text-[11px] font-medium">{selectedRoleLabel || 'Não informada'}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[9px] font-semibold text-muted-foreground">E-mail</dt>
                <dd className="mt-1 truncate text-[11px] font-medium">{user.email}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[9px] font-semibold text-muted-foreground">Meta ANAC</dt>
                <dd className="mt-1 truncate text-[11px] font-medium">{examDateFormatted || 'Não definida'}</dd>
              </div>
              {bio && (
                <div className="col-span-2 border-t border-slate-100 pt-3 dark:border-slate-800 sm:col-span-4">
                  <dt className="text-[9px] font-semibold text-muted-foreground">Sobre você</dt>
                  <dd className="mt-1 line-clamp-2 text-[11px] leading-relaxed">{bio}</dd>
                </div>
              )}
            </dl>
          </section>

          <div className="text-center pt-2">
            <button
              onClick={signOut}
              className="text-[10px] font-semibold text-muted-foreground transition-colors hover:text-destructive"
            >
              Desconectar da conta
            </button>
          </div>

        </div>
      </main>

      {/* ═════════════════════════════════════════════════════════
          MODAL DE EDIÇÃO DE PERFIL com rounded-[5px]
         ═════════════════════════════════════════════════════════ */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="sm:max-w-md rounded-[5px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Editar Perfil</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Atualize seu nome, resumo e objetivos na aviação.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveProfile} className="space-y-4 pt-2">
            {/* Nome de Usuário */}
            <div className="space-y-1">
              <Label htmlFor="modalName" className="text-xs font-bold text-foreground">
                Nome de Usuário
              </Label>
              <Input
                id="modalName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Seu nome completo"
                style={{ fontSize: '16px' }}
                className="rounded-[5px] h-10 text-sm"
              />
            </div>

            {/* Sobre Você (Bio até 200 caracteres) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label htmlFor="modalBio" className="text-xs font-bold text-foreground">
                  Sobre Você (Bio)
                </Label>
                <span className={`text-[10px] ${bio.length >= 200 ? 'text-destructive font-bold' : 'text-muted-foreground'}`}>
                  {bio.length}/200
                </span>
              </div>
              <Textarea
                id="modalBio"
                value={bio}
                onChange={(e) => setBio(e.target.value.slice(0, 200))}
                placeholder="Ex: Estudante dedicado de aviação civil com foco na prova de piloto comercial..."
                style={{ fontSize: '16px' }}
                className="rounded-[5px] min-h-[85px] text-sm resize-none"
              />
            </div>

            {/* O que quer se tornar */}
            <div className="space-y-1">
              <Label htmlFor="modalRole" className="text-xs font-bold text-foreground">
                O que você quer se tornar?
              </Label>
              <select
                id="modalRole"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                style={{ fontSize: '16px' }}
                className="w-full h-10 rounded-[5px] border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
              >
                <option value="">Selecione sua meta</option>
                {AVIATION_ROLES.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Data prevista para exame ANAC */}
            <div className="space-y-1">
              <Label htmlFor="modalExamDate" className="text-xs font-bold text-foreground">
                Data que pretende realizar o exame ANAC
              </Label>
              <Input
                id="modalExamDate"
                type="date"
                value={targetExamDate}
                onChange={(e) => setTargetExamDate(e.target.value)}
                style={{ fontSize: '16px' }}
                className="rounded-[5px] h-10 text-sm"
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-[5px] border border-border p-3">
              <div className="space-y-1">
                <Label htmlFor="marketingPreference" className="text-xs font-bold text-foreground">
                  Receber novidades e promoções
                </Label>
                <p className="text-xs text-muted-foreground">
                  Você pode alterar essa preferência quando quiser.
                </p>
              </div>
              <Switch
                id="marketingPreference"
                checked={recebeMarketing}
                onCheckedChange={setRecebeMarketing}
                aria-label="Receber e-mails de marketing"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsEditModalOpen(false)}
                className="rounded-[5px] text-xs font-semibold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="rounded-[5px] text-xs font-bold px-5 bg-accent text-accent-foreground hover:bg-accent/90"
              >
                {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Salvar Alterações'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Preview 3D da Insígnia */}
      {selectedBadge && (
        <BadgePreviewModal
          open={!!selectedBadge}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedBadge(null);
              setSelectedEarnedAt(undefined);
            }
          }}
          insignia={selectedBadge}
          earnedAt={selectedEarnedAt}
        />
      )}
      {/* Modal de Cancelamento de Assinatura */}
      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent className="rounded-[5px] max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold">
              Cancelar assinatura
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-muted-foreground leading-relaxed">
              Ao cancelar, a renovação mensal é encerrada e você não será cobrado
              novamente. Seu acesso ao plano Completo permanece ativo até o fim
              do período já pago{planExpiryFormatted ? ` (${planExpiryFormatted})` : ''};
              depois disso, sua conta volta ao plano Gratuito.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {daysRemaining !== null && daysRemaining !== undefined && (
            <div className="py-2 text-center">
              <p className="text-sm font-medium text-foreground mb-1">
                Dias restantes de acesso:
              </p>
              <p className="text-lg font-bold text-foreground">{daysRemaining} dia(s)</p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Você continua com o Completo por esses dias restantes do período já pago.
              </p>
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-[5px] text-xs font-semibold h-9">
              Voltar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelSubscription}
              disabled={isCanceling}
              className="rounded-[5px] text-xs font-bold h-9 bg-destructive text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
            >
              {isCanceling ? "Cancelando..." : "Cancelar assinatura"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Footer />
    </div>
  );
}

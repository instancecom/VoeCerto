import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { BancaANACExam } from '@/components/exam/BancaANACExam';
import { LivreExam } from '@/components/exam/LivreExam';
import { BlockExam } from '@/components/exam/BlockExam';
import { ExamResults } from '@/components/exam/ExamResults';
import { DbQuestion, useSubmitResult } from '@/hooks/useExams';
import { useAuth } from '@/contexts/AuthContext';
import { usePlan } from '@/hooks/usePlan';
import { PlanGate } from '@/components/PlanGate';
import { LoaderCircle, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ExamMode } from '@/components/exam/ExamModeSelector';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import {
  BancaAttempt, fetchTodayBancaAttempt, startBancaAttempt, consumeBancaAttempt,
  completeBancaAttempt, discardBancaAttempt, loadBancaState, saveBancaState, clearBancaState,
} from '@/lib/bancaQuota';

type ExamPhase = 'in_progress' | 'results';

interface ExamResultData {
  blockResults: {
    blockNumber: number;
    totalQuestions: number;
    correctAnswers: number;
    percentage: number;
    passed: boolean;
    timeSpent?: number;
  }[];
  totalCorrect: number;
  totalQuestions: number;
  overallPassed: boolean;
  answers: Record<string, number>;
  totalTimeSpent?: number;
}

export default function ProfessionExamPage() {
  const navigate = useNavigate();
  const { professionId } = useParams<{ professionId: string }>();
  const [searchParams] = useSearchParams();
  const modo = searchParams.get('modo') as ExamMode | 'bloco' | null;
  const blocoId = searchParams.get('bloco_id');
  const nomeBloco = searchParams.get('nome_bloco') || 'Bloco Específico';
  const { user, isLoading: authLoading } = useAuth();
  const { canAccessSimulados, canAccessModoBloco, currentPlan } = usePlan();
  // Modo Bloco é benefício do Plano Completo (cards da home/premium): a URL direta
  // ?modo=bloco&bloco_id=... recebe o mesmo paywall do clique na lista.
  const isBlocoLocked = modo === 'bloco' && !canAccessModoBloco;
  const isFreeBanca = modo === 'banca_anac' && currentPlan === 'free';
  const [bancaAttempt, setBancaAttempt] = useState<BancaAttempt | null>(null);
  const [bancaGateChecked, setBancaGateChecked] = useState(false);
  const [bancaStarted, setBancaStarted] = useState(false);
  const [bancaStarting, setBancaStarting] = useState(false);
  const [phase, setPhase] = useState<ExamPhase>('in_progress');
  const [examResult, setExamResult] = useState<ExamResultData | null>(null);
  const submitResult = useSubmitResult();

  const { data: questions, isLoading } = useQuery({
    queryKey: ['profession-questions', professionId, modo, blocoId],
    queryFn: async () => {
      let query = supabase
        .from('questions')
        .select('*')
        .eq('category_id', professionId!)
        .order('block_number');

      if (modo === 'bloco' && blocoId) {
        query = query.eq('subcategory_id', blocoId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return (data || []).map(q => ({
        ...q,
        options: q.options as string[],
      })) as DbQuestion[];
    },
    enabled: !!professionId && !isBlocoLocked,
  });

  const { data: subcategory } = useQuery({
    queryKey: ['admin-subcategory', blocoId],
    queryFn: async () => {
      if (!blocoId) return null;
      const { data, error } = await supabase
        .from('subcategories')
        .select('*')
        .eq('id', blocoId)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!blocoId && modo === 'bloco',
  });

  const { data: exam } = useQuery({
    queryKey: ['profession-exam', professionId, modo, blocoId],
    queryFn: async () => {
      let query = supabase.from('exams').select('id, subcategory_id').eq('category_id', professionId!);
      
      if (modo === 'bloco' && blocoId) {
        query = query.eq('subcategory_id', blocoId);
      } else {
        query = query.is('subcategory_id', null);
      }
      
      const { data, error } = await query.limit(1).maybeSingle();
      if (data) return data;

      // Fallback: if exact match not found, get ANY exam for this profession
      const { data: fallbackData } = await supabase
        .from('exams')
        .select('id, subcategory_id')
        .eq('category_id', professionId!)
        .limit(1)
        .maybeSingle();
        
      if (fallbackData) return fallbackData;

      // If absolutely no exam exists for this profession, attempt to create a generic one
      // This solves the database missing initial seeds for new professions
      if (user) {
        try {
          const examData: any = {
            title: modo === 'bloco' ? `Simulado: ${nomeBloco} (Auto)` : `Simulado (Auto-gerado)`,
            category_id: professionId,
            duration: 120,
            question_count: 50,
            is_active: true,
          };

          // If in block mode, try to link the auto-generated exam to the subcategory
          if (modo === 'bloco' && blocoId) {
            examData.subcategory_id = blocoId;
          }

          const { data: newExam, error: insertError } = await supabase
            .from('exams')
            .insert(examData)
            .select('id, subcategory_id')
            .single();
            
          if (!insertError && newExam) {
            return newExam;
          }
        } catch (e) {
          console.error("Auto-create exam failed:", e);
        }
      }

      return null;
    },
    enabled: !!professionId && !!user && !isBlocoLocked,
  });

  // Cota diária do Modo Banca no gratuito: confere a tentativa de hoje.
  useEffect(() => {
    if (!isFreeBanca || !user) return;
    let cancelled = false;
    fetchTodayBancaAttempt(user.id)
      .then((attempt) => { if (!cancelled) setBancaAttempt(attempt); })
      .catch((error) => console.error('Erro ao conferir cota do Modo Banca:', error))
      .finally(() => { if (!cancelled) setBancaGateChecked(true); });
    return () => { cancelled = true; };
  }, [isFreeBanca, user]);

  const handleStartBanca = async () => {
    if (!user || bancaStarting) return;
    setBancaStarting(true);
    try {
      const attempt = bancaAttempt || await startBancaAttempt(user.id, professionId || null);
      setBancaAttempt(attempt);
      setBancaStarted(true);
    } catch (error) {
      console.error('Erro ao iniciar Modo Banca:', error);
      toast.error('Não foi possível iniciar o Modo Banca. Tente novamente.');
    } finally {
      setBancaStarting(false);
    }
  };

  const handleBancaToleranceExceeded = useCallback(() => {
    if (!bancaAttempt || bancaAttempt.status !== 'in_progress') return;
    consumeBancaAttempt(bancaAttempt.id)
      .then(() => setBancaAttempt((prev) => prev ? { ...prev, status: 'consumed' } : prev))
      .catch((error) => console.error('Erro ao consumir cota do Modo Banca:', error));
  }, [bancaAttempt]);

  const handleBancaExitWithinTolerance = useCallback(async () => {
    if (user) clearBancaState(user.id);
    if (bancaAttempt) {
      try { await discardBancaAttempt(bancaAttempt.id); } catch (error) { console.error(error); }
    }
    toast.info('Você saiu dentro da tolerância: seu Modo Banca de hoje não foi consumido.');
    navigate('/simulados');
  }, [user, bancaAttempt, navigate]);

  const handleFinish = async (result: ExamResultData) => {
    setExamResult(result);
    setPhase('results');

    if (isFreeBanca && user) {
      clearBancaState(user.id);
      if (bancaAttempt) {
        completeBancaAttempt(bancaAttempt.id).catch((error) => console.error(error));
      }
    }

    if (!user) return;
    
    if (!exam?.id) {
      console.error('Nenhum exame correspondente encontrado para a profissão:', professionId);
      toast.error('Erro ao salvar progresso: Configuração de prova (exam) não encontrada.');
      return;
    }

    try {
      const answersArray = Object.entries(result.answers).map(([questionId, selectedAnswer]) => {
        const question = questions?.find(q => q.id === questionId);
        return {
          questionId,
          selectedAnswer,
          isCorrect: question ? selectedAnswer === question.correct_answer : false,
        };
      });

      await submitResult.mutateAsync({
        exam_id: exam.id,
        score: Math.round((result.totalCorrect / result.totalQuestions) * 100),
        total_questions: result.totalQuestions,
        correct_answers: result.totalCorrect,
        time_spent: result.totalTimeSpent || 0,
        answers: answersArray,
        exam_mode: modo || 'livre',
        block_results: result.blockResults,
      });
      toast.success('Resultado salvo com sucesso!');
    } catch (error: any) {
      console.error('Error saving result:', error);
      toast.error(error.message || 'Erro ao salvar resultado');
    }
  };

  const handleRetry = () => {
    if (isFreeBanca) {
      toast.info('No plano gratuito é 1 Modo Banca por dia. Assine o Completo para treinar sem limite.');
      navigate('/simulados');
      return;
    }
    setPhase('in_progress');
    setExamResult(null);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoaderCircle className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="max-w-md text-center p-8 rounded-2xl bg-card border border-border">
          <Lock className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-foreground mb-2">Acesso Restrito</h2>
          <p className="text-muted-foreground mb-6">
            Faça login para acessar o simulado e salvar seu progresso.
          </p>
          <Button asChild>
            <Link to="/auth">Fazer Login</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!canAccessSimulados) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-24 pb-12">
          <div className="container mx-auto px-4 max-w-lg">
            <PlanGate requiredPlan="completo" feature="Simulados">
              <div />
            </PlanGate>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (isBlocoLocked) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-24 pb-12">
          <div className="container mx-auto px-4 max-w-lg">
            <PlanGate
              requiredPlan="completo"
              feature="Modo Bloco"
              message="Este recurso é exclusivo do plano Completo. Treine por bloco com questões baseadas nos padrões reais da ANAC e explicações detalhadas do Mike IA."
            >
              <div />
            </PlanGate>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <LoaderCircle className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Carregando questões...</p>
        </div>
      </div>
    );
  }

  // Portão da cota diária: aviso antes de começar / bloqueio / retomada.
  if (isFreeBanca && phase === 'in_progress' && !bancaStarted) {
    if (!bancaGateChecked) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center">
            <LoaderCircle className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Conferindo seu Modo Banca de hoje...</p>
          </div>
        </div>
      );
    }
    const sameProfession = bancaAttempt?.category_id === professionId;
    const canResume = !!bancaAttempt && bancaAttempt.status !== 'completed' && sameProfession;
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-24 pb-12 px-4">
          <div className="container mx-auto max-w-lg rounded-2xl bg-card border border-border p-8 text-center">
            <Lock className="w-14 h-14 text-amber-500 mx-auto mb-4" />
            {!bancaAttempt && (
              <>
                <h2 className="text-2xl font-bold text-foreground mb-3">Modo Banca de hoje</h2>
                <p className="text-foreground font-semibold mb-3">Você tem 1 Modo Banca hoje. Ao começar, ele é consumido.</p>
                <p className="text-muted-foreground text-sm mb-6">
                  Tolerância só no comecinho: se sair em até 2 minutos e com menos de 3 questões respondidas, não consome.
                  Passou de 2 minutos ou respondeu 3 questões, a tentativa do dia fica consumida e o progresso fica salvo para continuar esta mesma tentativa hoje.
                </p>
                <div className="flex flex-col gap-2">
                  <Button onClick={handleStartBanca} disabled={bancaStarting}>
                    {bancaStarting ? 'Iniciando...' : 'Começar Modo Banca'}
                  </Button>
                  <Button variant="outline" onClick={() => navigate('/simulados')}>Voltar</Button>
                </div>
              </>
            )}
            {canResume && (
              <>
                <h2 className="text-2xl font-bold text-foreground mb-3">Continue sua tentativa de hoje</h2>
                <p className="text-muted-foreground text-sm mb-6">
                  Seu Modo Banca de hoje já foi iniciado nesta área. Continue de onde parou — no plano gratuito não é possível começar outra tentativa hoje.
                </p>
                <div className="flex flex-col gap-2">
                  <Button onClick={handleStartBanca} disabled={bancaStarting}>Continuar Modo Banca</Button>
                  <Button variant="outline" onClick={() => navigate('/simulados')}>Voltar</Button>
                </div>
              </>
            )}
            {bancaAttempt && !canResume && (
              <>
                <h2 className="text-2xl font-bold text-foreground mb-3">Modo Banca de hoje já utilizado</h2>
                <p className="text-muted-foreground text-sm mb-6">
                  No plano gratuito é 1 Modo Banca por dia. Assine o Completo para treinar no Modo Banca sem limite.
                </p>
                <div className="flex flex-col gap-2">
                  <Button asChild><Link to="/premium">Conhecer o Completo</Link></Button>
                  <Button variant="outline" onClick={() => navigate('/simulados')}>Voltar</Button>
                </div>
              </>
            )}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (phase === 'in_progress' && questions) {
    const defaultLimit = 20;
    const currentLimit = modo === 'bloco' ? (subcategory?.num_questions_expected || defaultLimit) : defaultLimit;

    if (modo === 'banca_anac') {
      const savedState = isFreeBanca && user ? loadBancaState(user.id) : null;
      return (
        <BancaANACExam
          questions={questions}
          onFinish={handleFinish}
          onExit={() => {
            if (isFreeBanca) toast.info('Progresso salvo. Você pode continuar esta mesma tentativa hoje.');
            navigate('/simulados');
          }}
          initialState={savedState && savedState.categoryId === professionId ? savedState : null}
          onStateChange={isFreeBanca && user ? (state) => saveBancaState(user.id, { ...state, categoryId: professionId || null }) : undefined}
          quotaAlreadyConsumed={bancaAttempt?.status === 'consumed' || bancaAttempt?.status === 'completed'}
          onToleranceExceeded={isFreeBanca ? handleBancaToleranceExceeded : undefined}
          onExitWithinTolerance={isFreeBanca ? handleBancaExitWithinTolerance : undefined}
        />
      );
    }

    if (modo === 'bloco') {
      return (
        <BlockExam
          questions={questions}
          blockName={nomeBloco}
          questionLimit={currentLimit}
          onFinish={handleFinish}
          onExit={() => navigate('/simulados')}
        />
      );
    }

    return (
      <LivreExam
        questions={questions}
        questionLimit={currentLimit}
        onFinish={handleFinish}
        onExit={() => navigate('/simulados')}
      />
    );
  }

  if (phase === 'results' && examResult) {
    return (
      <ExamResults
        mode={(modo as any) || 'livre'}
        blockName={modo === 'bloco' ? nomeBloco : undefined}
        blockResults={examResult.blockResults}
        totalCorrect={examResult.totalCorrect}
        totalQuestions={examResult.totalQuestions}
        overallPassed={examResult.overallPassed}
        totalTimeSpent={examResult.totalTimeSpent}
        onRetry={handleRetry}
        onHome={() => navigate('/')}
      />
    );
  }

  return null;
}

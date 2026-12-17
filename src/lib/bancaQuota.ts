import { supabase } from '@/integrations/supabase/client';

// Cota diária do Modo Banca no plano gratuito: 1 tentativa por dia.
// Consome ao começar, com tolerância só no comecinho: sair em até
// 2 minutos E com menos de 3 questões respondidas não consome;
// passou de 2 minutos OU respondeu 3 questões, consumiu mesmo
// fechando no meio, e o progresso fica salvo para continuar a mesma
// tentativa no dia, sem poder começar outra.

export const BANCA_TOLERANCE_SECONDS = 120;
export const BANCA_TOLERANCE_QUESTIONS = 3;

export interface BancaAttempt {
  id: string;
  user_id: string;
  category_id: string | null;
  attempt_date: string;
  status: 'in_progress' | 'consumed' | 'completed';
  started_at: string;
  consumed_at: string | null;
  completed_at: string | null;
}

export function bancaToday(): string {
  // Data do dia em America/Sao_Paulo (YYYY-MM-DD)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

const table = () => (supabase as any).from('banca_daily_attempts');

export async function fetchTodayBancaAttempt(userId: string): Promise<BancaAttempt | null> {
  const { data, error } = await table()
    .select('*')
    .eq('user_id', userId)
    .eq('attempt_date', bancaToday())
    .maybeSingle();
  if (error) throw error;
  return (data as BancaAttempt) || null;
}

export async function startBancaAttempt(userId: string, categoryId: string | null): Promise<BancaAttempt> {
  const { data, error } = await table()
    .insert({ user_id: userId, category_id: categoryId, attempt_date: bancaToday(), status: 'in_progress' })
    .select('*')
    .single();
  if (error) {
    // Corrida/clique duplo: já existe tentativa hoje, devolve a existente.
    const existing = await fetchTodayBancaAttempt(userId);
    if (existing) return existing;
    throw error;
  }
  return data as BancaAttempt;
}

export async function consumeBancaAttempt(attemptId: string): Promise<void> {
  const { error } = await table()
    .update({ status: 'consumed', consumed_at: new Date().toISOString() })
    .eq('id', attemptId)
    .eq('status', 'in_progress');
  if (error) throw error;
}

export async function completeBancaAttempt(attemptId: string): Promise<void> {
  const { error } = await table()
    .update({ status: 'completed', completed_at: new Date().toISOString() })
    .eq('id', attemptId);
  if (error) throw error;
}

export async function discardBancaAttempt(attemptId: string): Promise<void> {
  const { error } = await table().delete().eq('id', attemptId).eq('status', 'in_progress');
  if (error) throw error;
}

// Progresso da tentativa em andamento (para retomar a mesma tentativa).
export interface BancaSavedState {
  categoryId: string | null;
  answers: Record<string, number>;
  currentBlock: number;
  currentQuestionIndex: number;
  timeRemaining: number;
  blockResults: unknown[];
  totalTimeSpent: number;
  questionOrder: { id: string; block_number: number | null; optionMap: number[] }[];
}

const storageKey = (userId: string) => `voe_banca_attempt_${userId}_${bancaToday()}`;

export function loadBancaState(userId: string): BancaSavedState | null {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    return raw ? (JSON.parse(raw) as BancaSavedState) : null;
  } catch {
    return null;
  }
}

export function saveBancaState(userId: string, state: BancaSavedState): void {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(state));
  } catch {
    // armazenamento indisponível: a cota no banco continua valendo
  }
}

export function clearBancaState(userId: string): void {
  try {
    localStorage.removeItem(storageKey(userId));
  } catch {
    // ignore
  }
}

-- Cota diária do Modo Banca no plano gratuito: 1 tentativa por dia.
-- A linha nasce ao começar (in_progress), vira consumed ao passar da
-- tolerância (2 minutos ou 3 questões) e completed ao finalizar.
-- Sair dentro da tolerância apaga a linha e não consome a cota.

CREATE TABLE IF NOT EXISTS public.banca_daily_attempts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id UUID,
  attempt_date DATE NOT NULL DEFAULT ((now() AT TIME ZONE 'America/Sao_Paulo')::date),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'consumed', 'completed')),
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  consumed_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, attempt_date)
);

ALTER TABLE public.banca_daily_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their banca attempts"
  ON public.banca_daily_attempts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their banca attempts"
  ON public.banca_daily_attempts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their banca attempts"
  ON public.banca_daily_attempts FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Só apaga tentativa ainda não consumida (saída dentro da tolerância).
CREATE POLICY "Users can delete unconsumed banca attempts"
  ON public.banca_daily_attempts FOR DELETE
  USING (auth.uid() = user_id AND status = 'in_progress');

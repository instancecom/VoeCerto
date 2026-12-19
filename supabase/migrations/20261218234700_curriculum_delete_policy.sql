-- Currículo IA: permitir que o dono exclua o próprio currículo.
-- Faltava policy de DELETE em curriculum_data, então o delete do front
-- não removia o registro (só limpava o localStorage).
-- Mesmo padrão das policies de SELECT/UPDATE existentes.

DROP POLICY IF EXISTS "Users can delete their curriculum" ON public.curriculum_data;

CREATE POLICY "Users can delete their curriculum"
  ON public.curriculum_data FOR DELETE
  USING (auth.uid() = user_id);

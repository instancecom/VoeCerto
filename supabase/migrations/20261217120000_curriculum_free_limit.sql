-- Currículo IA: plano gratuito salva apenas 1 currículo.
-- Plano Completo (ativo) e admins salvam sem limite.
-- A política de INSERT anterior permitia qualquer quantidade para o dono.

DROP POLICY IF EXISTS "Users can insert their curriculum" ON public.curriculum_data;

CREATE POLICY "Users can insert their curriculum"
  ON public.curriculum_data FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND (
      -- Ainda não tem currículo salvo (o 1 gratuito)
      NOT EXISTS (
        SELECT 1 FROM public.curriculum_data existing
        WHERE existing.user_id = auth.uid()
      )
      -- Plano Completo ativo
      OR EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.user_id = auth.uid()
          AND p.plan_type = 'completo'
          AND (p.plan_expires_at IS NULL OR p.plan_expires_at >= now())
      )
      -- Admin
      OR EXISTS (
        SELECT 1 FROM public.user_roles r
        WHERE r.user_id = auth.uid() AND r.role = 'admin'
      )
    )
  );

-- Correção de copy das insígnias (auditoria 17/12/2026):
-- - Selo "Aprovado ANAC": sem "aprovação oficial"/"certificado"; é selo único,
--   compartilhável e verificável de honra ao mérito por ter passado na ANAC,
--   benefício do Plano Completo.
-- - Versos sem "oficial" referindo-se às aprovações no simulado da plataforma.
-- Rodar no SQL Editor do Supabase (projeto Voe Certo) após o merge.

UPDATE public.insignias
SET description = 'Selo único, compartilhável e verificável de honra ao mérito por ter passado na ANAC. Benefício do Plano Completo, verificado pela equipe Voe Certo.',
    updated_at = now()
WHERE name = 'Aprovado ANAC';

UPDATE public.insignias
SET verso_texto = 'Vinte aprovações no Modo Banca! A prova da ANAC não tem segredos para você. Sua história já se tornou lendária.',
    updated_at = now()
WHERE name = 'Lenda da ANAC';

UPDATE public.insignias
SET verso_texto = REPLACE(verso_texto, 'O reconhecimento oficial está', 'O reconhecimento está'),
    updated_at = now()
WHERE verso_texto LIKE '%O reconhecimento oficial está%';

-- Typo residual, se existir em alguma descrição/verso:
UPDATE public.insignias
SET description = REPLACE(description, 'Voo Certo', 'Voe Certo'),
    verso_texto = REPLACE(COALESCE(verso_texto, ''), 'Voo Certo', 'Voe Certo'),
    updated_at = now()
WHERE description LIKE '%Voo Certo%' OR verso_texto LIKE '%Voo Certo%';

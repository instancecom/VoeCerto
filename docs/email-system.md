# Sistema de e-mails

## Compilar e visualizar templates

- `npm run email:dev` abre o preview do React Email. Na primeira execução, o CLI pode pedir para instalar `@react-email/preview-server`.
- `npm run email:build` exporta os previews para `emails/.dist`.
- `npm run email:templates` gera os HTMLs em `supabase/functions/_shared/email-templates` e um módulo TypeScript importado pelas Edge Functions, para o CLI da Supabase incluir os templates no bundle publicado.

Execute `npm run email:templates` antes de implantar as Edge Functions que enviam e-mails.

## Resend e Supabase Auth

1. Verifique no Resend o domínio `email.voecerto.com.br` e configure nele os remetentes usados pelos templates.
2. Gere um segredo em **Supabase Dashboard → Authentication → Hooks → Send Email Hook** e salve o valor completo como secret `SEND_EMAIL_HOOK_SECRET`.
3. Configure `RESEND_API_KEY` e `SITE_URL=https://www.voecerto.com.br` nos secrets do projeto Supabase. O projeto também fornece `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
4. Em **Authentication → URL Configuration**, defina `Site URL` como `https://www.voecerto.com.br` e permita `https://www.voecerto.com.br/**` nas URLs de redirecionamento. Mantenha URLs da Vercel apenas se ainda forem necessárias para previews.
5. Gere os HTMLs e implante `send-auth-email` com `verify_jwt` desativado; a função valida a assinatura do hook com `SEND_EMAIL_HOOK_SECRET`.
6. Em **Authentication → Hooks → Send Email Hook**, selecione a Edge Function `send-auth-email` e habilite o hook.
7. Mantenha o provedor de e-mail habilitado em **Authentication → Providers → Email**. Com o hook ativo, o Auth envia os e-mails pelo Resend; não desative o provedor de autenticação.

O hook substitui o envio SMTP do Auth. A alteração do painel e a definição dos secrets precisam ser feitas no projeto Supabase de destino; não são aplicadas por esta migration.

Depois de vincular a CLI ao projeto, aplique a migration e publique todas as funções atualizadas:

```sh
supabase db push
npm run email:templates
supabase functions deploy send-auth-email --no-verify-jwt
supabase functions deploy send-email
supabase functions deploy send-welcome-email
supabase functions deploy invite-tester
supabase functions deploy cakto-webhook
```

## Preferência de marketing

Aplique a migration `20261129230000_add_recebe_marketing.sql` antes de publicar `send-email`. As ações `promotional` e `newsletter` só enviam se `profiles.recebe_marketing` estiver ativo e sempre exigem um link de descadastro.

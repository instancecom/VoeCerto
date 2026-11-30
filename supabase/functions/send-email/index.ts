import { createClient } from "npm:@supabase/supabase-js@2";
import {
  buildBodyHtml,
  buildNewsletterItemsHtml,
  EmailInputError,
  renderEmailTemplate,
  requireHttpUrl,
  type EmailTemplateName,
} from "../_shared/email.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const replyTo = "contato@voecerto.com.br";

function requiredString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new EmailInputError(`${fieldName} is required`);
  }
  return value.trim();
}

function optionalString(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function requiredUrl(value: unknown, fieldName: string): string {
  try {
    return requireHttpUrl(value, fieldName);
  } catch (error) {
    if (error instanceof EmailInputError) throw error;
    throw new EmailInputError(`${fieldName} must be a valid http or https URL`);
  }
}

function formatSubject(value: string): string {
  return value.replace(/[\r\n]/g, " ").trim();
}

async function hasMarketingConsent(email: string): Promise<boolean> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for marketing emails");
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });
  const { data, error } = await supabase
    .from("profiles")
    .select("recebe_marketing")
    .eq("email", email)
    .maybeSingle();

  if (error) throw new Error(`Could not verify marketing preference: ${error.message}`);
  return data?.recebe_marketing === true;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return new Response("Method not allowed", {
      status: 405,
      headers: corsHeaders,
    });
  }

  try {
    const apiKey = Deno.env.get("RESEND_API_KEY");
    if (!apiKey) throw new Error("RESEND_API_KEY is not configured");

    let payload: Record<string, unknown>;
    try {
      const body: unknown = await request.json();
      if (typeof body !== "object" || body === null || Array.isArray(body)) {
        throw new EmailInputError("Request body must be a JSON object");
      }
      payload = body as Record<string, unknown>;
    } catch {
      throw new EmailInputError("Request body must be a valid JSON object");
    }

    const action = requiredString(payload.action, "action");
    const email = requiredString(payload.email, "email").toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new EmailInputError("email must be a valid email address");
    }
    const name = optionalString(payload.name, "Tripulante");
    const siteUrl = Deno.env.get("SITE_URL") || "https://www.voecerto.com.br";
    const appLink = (path: string) => new URL(path, siteUrl).toString();

    let template: EmailTemplateName;
    let subject: string;
    let from: string;
    let values: Record<string, string>;
    let rawHtmlKeys: string[] = [];
    let marketing = false;

    switch (action) {
      case "welcome":
        template = "WelcomeEmail";
        from = "Voe Certo <boasvindas@email.voecerto.com.br>";
        subject = `Bem-vindo a bordo, ${name} — vamos começar`;
        values = {
          nome: name,
          linkSimulado: appLink("/simulados"),
        };
        break;

      case "plan_activated":
      case "plan_confirmation":
        template = "SubscriptionConfirmedEmail";
        from = "Voe Certo <pagamentos@email.voecerto.com.br>";
        subject = "Pagamento confirmado — plano Completo ativado";
        values = {
          dataProximaCobranca: requiredString(
            payload.dataProximaCobranca,
            "dataProximaCobranca",
          ),
          linkPainel: appLink("/perfil"),
        };
        break;

      case "subscription_canceled":
        template = "SubscriptionCanceledEmail";
        from = "Voe Certo <pagamentos@email.voecerto.com.br>";
        subject = "Sua assinatura foi cancelada";
        values = {
          dataFimAcesso: requiredString(payload.dataFimAcesso, "dataFimAcesso"),
          linkReativar: appLink("/premium"),
        };
        break;

      case "payment_failed":
        template = "PaymentFailedEmail";
        from = "Voe Certo <pagamentos@email.voecerto.com.br>";
        subject = "Não conseguimos processar seu pagamento";
        values = {
          diasPrazo: requiredString(payload.diasPrazo, "diasPrazo"),
          linkPagamento: requiredUrl(payload.linkPagamento, "linkPagamento"),
        };
        break;

      case "renewal_reminder":
        template = "RenewalReminderEmail";
        from = "Voe Certo <pagamentos@email.voecerto.com.br>";
        subject = "Sua renovação acontece em 3 dias";
        values = {
          dataRenovacao: requiredString(payload.dataRenovacao, "dataRenovacao"),
          linkAssinatura: appLink("/perfil"),
        };
        break;

      case "inactive_reminder":
      case "inactive": {
        const days = requiredString(payload.dias ?? payload.daysInactive, "dias");
        template = "InactivityReminderEmail";
        from = "Voe Certo <lembretes@email.voecerto.com.br>";
        subject = `${name}, já faz ${days} dias sem treinar`;
        values = {
          nome: name,
          dias: days,
          linkSimulado: appLink("/simulados"),
        };
        break;
      }

      case "achievement_unlocked":
        template = "AchievementUnlockedEmail";
        from = "Voe Certo <lembretes@email.voecerto.com.br>";
        subject = `Você desbloqueou a insígnia ${requiredString(payload.nomeInsignia, "nomeInsignia")}`;
        values = {
          nome: name,
          nomeInsignia: requiredString(payload.nomeInsignia, "nomeInsignia"),
          nivel: requiredString(payload.nivel, "nivel"),
          descricaoConquista: requiredString(payload.descricaoConquista, "descricaoConquista"),
          linkInsignias: appLink("/conquistas"),
        };
        break;

      case "weekly_progress":
        template = "WeeklyProgressEmail";
        from = "Voe Certo <lembretes@email.voecerto.com.br>";
        subject = "Seu resumo da semana no Voe Certo";
        values = {
          nome: name,
          totalSimulados: requiredString(payload.totalSimulados, "totalSimulados"),
          percentualAcerto: requiredString(payload.percentualAcerto, "percentualAcerto"),
          areaFraca: requiredString(payload.areaFraca, "areaFraca"),
          comentarioMike: requiredString(payload.comentarioMike, "comentarioMike"),
          linkTreino: appLink("/simulados"),
        };
        break;

      case "tester_invite":
        template = "TesterInviteEmail";
        from = "Voe Certo <convites@email.voecerto.com.br>";
        subject = "Você foi convidado para o grupo de testers do Voe Certo";
        values = {
          linkConvite: requiredUrl(payload.linkConvite, "linkConvite"),
        };
        break;

      case "promotional":
        template = "PromotionalEmail";
        from = "Voe Certo <novidades@email.voecerto.com.br>";
        marketing = true;
        {
          const title = requiredString(payload.titulo, "titulo");
          subject = title;
          values = {
            titulo: title,
            corpo: buildBodyHtml(requiredString(payload.corpo, "corpo")),
            textoBotao: requiredString(payload.textoBotao, "textoBotao"),
            linkBotao: requiredUrl(payload.linkBotao, "linkBotao"),
            unsubscribeUrl: requiredUrl(payload.unsubscribeUrl, "unsubscribeUrl"),
          };
          rawHtmlKeys = ["corpo"];
        }
        break;

      case "newsletter":
        template = "NewsletterEmail";
        from = "Voe Certo <novidades@email.voecerto.com.br>";
        marketing = true;
        subject = optionalString(payload.assunto, "Novidades do Voe Certo");
        values = {
          itens: buildNewsletterItemsHtml(payload.itens),
          unsubscribeUrl: requiredUrl(payload.unsubscribeUrl, "unsubscribeUrl"),
        };
        rawHtmlKeys = ["itens"];
        break;

      case "password_reset":
        template = "PasswordResetEmail";
        from = "Voe Certo <contas@email.voecerto.com.br>";
        subject = "Redefinir sua senha";
        values = {
          resetUrl: requiredUrl(payload.resetUrl, "resetUrl"),
        };
        break;

      default:
        throw new EmailInputError(`Unsupported email action: ${action}`);
    }

    if (marketing && !(await hasMarketingConsent(email))) {
      return new Response(
        JSON.stringify({ success: true, skipped: true, reason: "marketing_opt_out" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const html = await renderEmailTemplate(template, values, rawHtmlKeys);
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [email],
        reply_to: replyTo,
        subject: formatSubject(subject),
        html,
      }),
    });

    const result = await response.json();
    if (!response.ok) {
      console.error("Resend API error:", response.status, result);
      return new Response(
        JSON.stringify({ error: "Failed to send email through Resend" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(JSON.stringify({ success: true, id: result.id }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    if (error instanceof EmailInputError) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    console.error("Email sending error:", error);
    return new Response(
      JSON.stringify({ error: "Internal email delivery error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});

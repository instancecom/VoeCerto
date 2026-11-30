import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";
import { renderEmailTemplate } from "../_shared/email.ts";

interface AuthEmailPayload {
  user: {
    email?: string;
    new_email?: string;
  };
  email_data: {
    email_action_type: string;
    token_hash: string;
    token_hash_new?: string;
    redirect_to: string;
    site_url: string;
  };
}

const replyTo = "contato@voecerto.com.br";
const from = "Voe Certo <contas@email.voecerto.com.br>";

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const apiKey = Deno.env.get("RESEND_API_KEY");
  const hookSecret = Deno.env.get("SEND_EMAIL_HOOK_SECRET");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  if (!apiKey || !hookSecret || !supabaseUrl) {
    console.error("Missing RESEND_API_KEY, SEND_EMAIL_HOOK_SECRET, or SUPABASE_URL");
    return new Response("Email hook is not configured", { status: 500 });
  }

  let payload: AuthEmailPayload;
  try {
    const rawBody = await request.text();
    const secret = hookSecret.replace(/^v1,whsec_/, "");
    const webhook = new Webhook(secret);
    payload = webhook.verify(
      rawBody,
      Object.fromEntries(request.headers.entries()),
    ) as AuthEmailPayload;
  } catch (error) {
    console.error("Invalid Supabase Auth email hook signature:", error);
    return new Response("Invalid hook signature", { status: 401 });
  }

  const { user, email_data: emailData } = payload;
  const action = emailData?.email_action_type;
  if (
    !user
    || !emailData
    || typeof action !== "string"
    || !["signup", "recovery", "email_change"].includes(action)
  ) {
    return new Response("Unsupported or incomplete Auth email action", { status: 400 });
  }

  const redirectTo = emailData.redirect_to || emailData.site_url;
  const makeVerificationUrl = (tokenHash: string | undefined) => {
    if (!tokenHash) throw new Error("Auth hook did not include a token hash");
    const verificationUrl = new URL("/auth/v1/verify", supabaseUrl);
    verificationUrl.searchParams.set("token", tokenHash);
    verificationUrl.searchParams.set("type", action);
    if (redirectTo) verificationUrl.searchParams.set("redirect_to", redirectTo);
    return verificationUrl.toString();
  };

  const messages: Array<{ to: string; html: string; subject: string }> = [];
  try {
    if (action === "recovery") {
      if (!user.email) throw new Error("Auth hook did not include a recipient email");
      messages.push({
        to: user.email,
        subject: "Redefinir sua senha",
        html: await renderEmailTemplate("PasswordResetEmail", {
          resetUrl: makeVerificationUrl(emailData.token_hash),
        }),
      });
    } else if (action === "signup") {
      if (!user.email) throw new Error("Auth hook did not include a recipient email");
      messages.push({
        to: user.email,
        subject: "Confirme seu e-mail para ativar sua conta",
        html: await renderEmailTemplate("EmailConfirmationEmail", {
          confirmationUrl: makeVerificationUrl(emailData.token_hash),
        }),
      });
    } else if (emailData.token_hash_new && user.email && user.new_email) {
      messages.push(
        {
          to: user.email,
          subject: "Confirme seu e-mail para ativar sua conta",
          html: await renderEmailTemplate("EmailConfirmationEmail", {
            confirmationUrl: makeVerificationUrl(emailData.token_hash_new),
          }),
        },
        {
          to: user.new_email,
          subject: "Confirme seu e-mail para ativar sua conta",
          html: await renderEmailTemplate("EmailConfirmationEmail", {
            confirmationUrl: makeVerificationUrl(emailData.token_hash),
          }),
        },
      );
    } else {
      const newEmail = user.new_email;
      const tokenHash = emailData.token_hash || emailData.token_hash_new;
      if (!newEmail) throw new Error("Auth hook did not include the new email address");
      messages.push({
        to: newEmail,
        subject: "Confirme seu e-mail para ativar sua conta",
        html: await renderEmailTemplate("EmailConfirmationEmail", {
          confirmationUrl: makeVerificationUrl(tokenHash),
        }),
      });
    }

    for (const message of messages) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [message.to],
          reply_to: replyTo,
          subject: message.subject,
          html: message.html,
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        console.error("Resend rejected an Auth email:", response.status, errorBody);
        return new Response("Unable to send Auth email", { status: 502 });
      }
    }
  } catch (error) {
    console.error("Failed to prepare or send Auth email:", error);
    return new Response("Unable to send Auth email", { status: 500 });
  }

  return new Response("{}", {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});

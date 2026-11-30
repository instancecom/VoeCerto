import { renderEmailTemplate } from "../_shared/email.ts";

const replyTo = "contato@voecerto.com.br";

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const apiKey = Deno.env.get("RESEND_API_KEY");
    if (!apiKey) throw new Error("RESEND_API_KEY is not configured");

    const payload = await request.json();
    const record = payload.record;
    const email = record?.email;
    if (typeof email !== "string" || !email.trim()) {
      return Response.json(
        { error: "Webhook payload does not contain a recipient email" },
        { status: 400 },
      );
    }

    const name = record.full_name || record.first_name || record.nome || "Aeronauta";
    const siteUrl = Deno.env.get("SITE_URL") || "https://www.voecerto.com.br";
    const html = await renderEmailTemplate("WelcomeEmail", {
      nome: name,
      linkSimulado: new URL("/simulados", siteUrl).toString(),
    });

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Voe Certo <boasvindas@email.voecerto.com.br>",
        to: [email],
        reply_to: replyTo,
        subject: `Bem-vindo a bordo, ${name} — vamos começar`,
        html,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("Resend API error:", response.status, errorBody);
      return new Response("Unable to send welcome email", { status: 502 });
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error("Welcome email error:", error);
    return new Response("Internal email delivery error", { status: 500 });
  }
});

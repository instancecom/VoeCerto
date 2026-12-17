import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const CAKTO_CLIENT_ID = Deno.env.get("CAKTO_CLIENT_ID");
    const CAKTO_CLIENT_SECRET = Deno.env.get("CAKTO_CLIENT_SECRET");
    if (!CAKTO_CLIENT_ID || !CAKTO_CLIENT_SECRET) {
      throw new Error("Credenciais da Cakto não configuradas no servidor.");
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing Authorization header");

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(token);
    if (authError || !user) {
      throw new Error("Usuário não autenticado no Supabase");
    }

    // Busca o perfil do usuário para obter o cakto_subscription_id
    const { data: profile, error: profileError } = await supabaseClient
      .from("profiles")
      .select("cakto_subscription_id, plan_type, plan_expires_at, is_premium")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError) throw profileError;
    if (!profile?.cakto_subscription_id) {
      throw new Error("Nenhuma assinatura Cakto encontrada para este usuário.");
    }

    // 1. Obter token de acesso da Cakto (OAuth2 Client Credentials)
    const tokenResponse = await fetch("https://api.cakto.com.br/public_api/token/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: CAKTO_CLIENT_ID,
        client_secret: CAKTO_CLIENT_SECRET,
      }),
    });

    if (!tokenResponse.ok) {
      const errorBody = await tokenResponse.text();
      throw new Error(`Falha ao autenticar na Cakto: ${errorBody}`);
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    // 2. Cancelar a assinatura na Cakto
    const cancelResponse = await fetch(
      `https://api.cakto.com.br/public_api/subscriptions/${profile.cakto_subscription_id}/cancel/`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!cancelResponse.ok) {
      const errorBody = await cancelResponse.text();
      if (cancelResponse.status === 400) {
        throw new Error("Esta assinatura já foi cancelada ou não pode ser cancelada.");
      }
      if (cancelResponse.status === 404) {
        throw new Error("Assinatura não encontrada na Cakto.");
      }
      throw new Error(`Erro ao cancelar assinatura na Cakto: ${errorBody}`);
    }

    const cancelData = await cancelResponse.json();

    // 3. Cancelamento encerra só a renovação: o acesso Completo permanece
    // até o fim do período já pago (plan_expires_at). NÃO rebaixar o plano
    // nem zerar a expiração aqui — quem volta o usuário ao Gratuito é o
    // webhook da Cakto no evento de expiração (subscription_expired), e os
    // gates do app já respeitam plan_expires_at. Mantemos também o
    // cakto_subscription_id para o webhook identificar a assinatura.
    const { error: updateError } = await supabaseClient
      .from("profiles")
      .update({
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    if (updateError) throw updateError;

    return new Response(
      JSON.stringify({
        status: "success",
        message:
          "Assinatura cancelada. A renovação foi encerrada e seu acesso Completo continua até o fim do período já pago.",
        accessUntil: profile.plan_expires_at,
        caktoResponse: cancelData,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: any) {
    console.error("Cancel subscription error:", error);
    return new Response(
      JSON.stringify({ error: error?.message || "Erro interno ao cancelar assinatura" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

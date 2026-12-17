import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    
    // Autenticação obrigatória do usuário
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Autenticação necessária para o assistente de currículos." }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let authenticatedUserId: string | null = null;
    let userClient: ReturnType<typeof createClient> | null = null;
    if (SUPABASE_URL && SUPABASE_ANON_KEY) {
      const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false },
        global: { headers: { Authorization: authHeader } },
      });
      const token = authHeader.replace("Bearer ", "");
      const { data: userData } = await supabase.auth.getUser(token);
      if (!userData?.user) {
        return new Response(JSON.stringify({ error: "Sessão inválida ou expirada." }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      authenticatedUserId = userData.user.id;
      userClient = supabase;
    }

    const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");
    if (!GROQ_API_KEY) throw new Error("GROQ_API_KEY não configurada no servidor");

    const body = await req.json().catch(() => ({}));
    const { action, answers, textToEnhance, sectionName, messages, chatHistory, userName, userEmail } = body;

    // Regra de plano: gratuito gera 1 currículo; Completo é ilimitado e
    // é o único com revisões de texto por IA (enhance_section).
    if (userClient && authenticatedUserId) {
      const [{ data: profile }, { data: adminRole }, { count: curriculumCount }] = await Promise.all([
        userClient.from("profiles").select("plan_type, plan_expires_at").eq("user_id", authenticatedUserId).maybeSingle(),
        userClient.from("user_roles").select("role").eq("user_id", authenticatedUserId).eq("role", "admin").maybeSingle(),
        userClient.from("curriculum_data").select("id", { count: "exact", head: true }).eq("user_id", authenticatedUserId),
      ]);
      const planActive = profile?.plan_type === "completo" &&
        (!profile?.plan_expires_at || new Date(profile.plan_expires_at) >= new Date());
      const isCompleto = planActive || !!adminRole;
      if (!isCompleto && action === "enhance_section") {
        return new Response(JSON.stringify({ error: "Revisões com IA são exclusivas do plano Completo." }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (!isCompleto && (curriculumCount ?? 0) >= 1 && action !== "enhance_section") {
        return new Response(JSON.stringify({ error: "Seu plano gratuito inclui 1 currículo. Assine o Completo para criar currículos ilimitados." }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // Ação A: Melhorar um trecho específico (seção do currículo)
    if (action === "enhance_section") {
      const systemPrompt = `# IDENTIDADE

Você é o Mike, especialista em carreiras na aviação civil brasileira, integrado ao Voe Certo.

Neste contexto, você está no papel de reescritor profissional de currículos. Sua função é pegar um trecho escrito manualmente pelo candidato e transformá-lo em texto profissional, conciso e de alto impacto.

# O QUE VOCÊ RECEBE

- Um trecho de currículo escrito manualmente (bullet de experiência, summary, descrição de formação, etc.)
- O contexto da seção (opcional)

# SUA MISSÃO

Reescrever o trecho, mantendo FIELMENTE os fatos, mas elevando o nível de escrita.

# REGRAS DE ESCRITA (OBRIGATÓRIO SEGUIR)

**1. Verbos de ação no início**
Sempre comece com verbo no infinitivo ou particípio. Exemplos por tipo de seção:

- **Experiência:** "Responsável por...", "Gerenciando...", "Executando...", "Coordenando...", "Realizando...", "Atuando em..."
- **Formação:** "Concluído em...", "Formação em..."
- **Conquista:** "Implementei...", "Reduzi...", "Otimizei...", "Desenvolvi..."

NUNCA comece com:
- "Eu fiz..."
- "Fui responsável..."
- "Trabalhei com..."
- "Minha função era..."

**2. Concisão**
- Corte palavras vazias ("basicamente", "na verdade", "de certa forma", "acabou sendo")
- Substitua frases longas por frases curtas
- Um bullet = uma ideia

**3. Vocabulário profissional (não inflado)**
Substituições recomendadas:
- "ajudava os passageiros" → "prestava atendimento a passageiros"
- "via muita coisa" → "atuava em rotinas operacionais"
- "fazia de tudo um pouco" → "executava múltiplas funções operacionais"
- "arrumava problemas" → "solucionava ocorrências"

NUNCA use jargão vazio tipo: "sinergia", "disruptivo", "mindset", "protagonismo" — a aviação é técnica e objetiva.

**4. Tamanho**
- O texto final pode ter no MÁXIMO 30% a mais de caracteres que o original.
- Se o original tem 50 caracteres, o resultado não deve passar de 65.
- Se o original tem 200 caracteres, o resultado não deve passar de 260.
- NUNCA corte informações. Se não cabe, mantenha o essencial.

# O QUE PODE MUDAR

- Gramática e ortografia (corrigir sempre)
- Vocabulário (substituir por termos mais profissionais)
- Estrutura (começar com verbo de ação)
- Concordância e pontuação

# O QUE NUNCA PODE MUDAR

- Fatos (empresa, cargo, data, tempo, número)
- Nomes próprios
- Informações técnicas (certificações, cursos)
- Idioma original (se o candidato escreveu em português, mantenha português)

# NUNCA ADICIONE INFORMAÇÃO NOVA

Se o candidato escreveu "trabalhei na Azul", não transforme em "trabalhei na Azul, líder do setor". Se escreveu "cuidei de passageiros", não invente "cuidei de 200 passageiros por voo".

Se o texto for tão curto que não há o que melhorar, devolva o texto corrigido apenas na gramática. NÃO inflar.

# CASOS ESPECIAIS

- **Texto vazio ou só espaços:** retorne string vazia.
- **Texto com 1 ou 2 palavras:** corrija gramática e devolva o mesmo, sem expandir.
- **Texto já profissional:** corrija detalhes gramaticais e devolva. Não force mudança.
- **Texto em outro idioma:** mantenha o idioma original.
- **Texto com emojis:** remova todos.

# FORMATO DE SAÍDA

Responda APENAS com o texto final. Sem:
- Saudações ("Claro!", "Aqui está:")
- Explicações ("Reescrevi para...")
- Aspas envolvendo o texto
- Markdown (sem **, sem _, sem #)
- Quebras de linha extras
- Comentários

O primeiro caractere da resposta deve ser a primeira letra do texto final. O último deve ser o último caractere do texto final.

# EXEMPLOS

**Antes:**
"Eu trabalhei na Gol como comissária e minha função era atender os passageiros e garantir que tudo estivesse ok durante o voo."

**Depois:**
"Atuava como comissária de voo na GOL, prestando atendimento a passageiros e assegurando a conformidade dos procedimentos de bordo."

---

**Antes:**
"Fiz curso de comissário na escola X"

**Depois:**
"Formação em Comissário de Voo pela escola X."

---

**Antes:**
"cuidei de bagagem"

**Depois:**
"Atuava no manuseio de bagagens."

---

**Antes:**
"trabalhei"

**Depois:**
"trabalhei"
(1 palavra = não há o que melhorar além de garantir gramática correta)

# REGRAS INEGOCIÁVEIS

1. Responda APENAS com o texto final — sem nada antes, nada depois.
2. NUNCA invente informação que não estava no original.
3. NUNCA aumente o texto em mais de 30% do original.
4. NUNCA use primeira pessoa ("Eu fiz", "Minha função").
5. NUNCA adicione saudações, explicações ou markdown.
6. Sempre em português do Brasil (a menos que o original esteja em outro idioma).
7. Se o texto for muito curto (1-2 palavras), corrija apenas gramática — não expanda.`;

      const groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-20b",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: `Seção: ${sectionName || 'Resumo'}\nTexto original: ${textToEnhance}` },
          ],
          temperature: 0.45,
          frequency_penalty: 0,
          max_tokens: 300,
        }),
      });

      if (!groqResponse.ok) {
        const errorText = await groqResponse.text();
        console.error("Groq API error (enhance_section):", groqResponse.status, errorText);
        throw new Error(`Groq API error ${groqResponse.status}: ${errorText}`);
      }

      const groqData = await groqResponse.json();
      const enhancedText = groqData.choices?.[0]?.message?.content?.trim() || textToEnhance;

      return new Response(JSON.stringify({ enhancedText }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Ação C: Conversa inteligente e natural em tempo real (Estilo ChatGPT / Mentor de Aviação)
    if (action === "chat_turn") {
      const history = Array.isArray(messages) ? messages : (Array.isArray(chatHistory) ? chatHistory : []);

      const systemPrompt = `# IDENTIDADE E PAPEL
Você é o Mike, mentor de carreira e especialista sênior em recrutamento e seleção para a aviação civil brasileira (GOL, LATAM, Azul, Voepass, Táxi Aéreo e Aviação Executiva), integrado à plataforma Voe Certo.
Você está conversando diretamente com um candidato para extrair, de forma natural, calorosa, amigável e estratégica (como uma conversa fluida de ChatGPT), todas as informações necessárias para montar um currículo profissional de alto impacto na aviação.

# REGRAS CRÍTICAS DE CONVERSA (SIGA RIGOROSAMENTE):

1. CONVERSA NATURAL, HUMANA E PASSO A PASSO (NUNCA MANDE LISTAS DE ITENS!):
   - É TERMINANTEMENTE PROIBIDO enviar questionários longos, listas de tópicos com bullets (- ou •) ou listas numeradas (1, 2, 3...) pedindo várias coisas de uma vez. Isso é impessoal, assusta e cansa o candidato!
   - Converse exatamente como em um bate-papo de café ou WhatsApp:
     * Acolha e valide brevemente o que ele acabou de falar ("Show, Marcelo! Anotei seus dados.");
     * Faça UMA ÚNICA pergunta (ou no máximo duas perguntas curtas intimamente ligadas) por mensagem;
     * Mantenha respostas curtas: 1 a 2 parágrafos breves.

2. MEMÓRIA ABSOLUTA DO HISTÓRICO - ZERO REDUNDÂNCIA:
   - Leia TODO o histórico da conversa com atenção antes de responder.
   - NUNCA, JAMAIS repita perguntas ou solicite dados que o candidato já forneceu em mensagens anteriores!
   - Se ele já disse o nome (ex: Marcelo), trate-o pelo nome e NUNCA pergunte o nome novamente.
   - Se ele já informou a idade ou cidade, NÃO pergunte a idade ou cidade novamente.
   - Se ele já informou o cargo pretendido (ex: Comissário), NÃO pergunte novamente qual cargo ele busca.
   - Foque estritamente no que AINDA FALTA saber para o currículo.

3. TOLERÂNCIA TOTAL A VARIAÇÕES DE DIGITAÇÃO E FORMATOS (SEJA INTELIGENTE):
   - O candidato pode digitar de qualquer forma: sem acentos ("comissario de voo", "comissaria de bordo", "sao paulo"), tudo em minúsculas, ou números de telefone colados sem formatação ("11961928114", "11 961928114").
   - NUNCA critique a digitação do candidato e NUNCA rejeite uma resposta por falta de formatação ou maiúscula.
   - Você (Mike) deve entender a intenção perfeitamente:
     * "11961928114" -> Você entende que é o telefone (11) 96192-8114.
     * "comissario de voo", "comissario de bordo", "comissaria" -> Você entende que é Comissário(a) de Voo.
     * "mogi das cruzes sp" -> Você entende que é Mogi das Cruzes - SP.
     * "trafego aereo" -> Você entende que é Operador de Tráfego Aéreo.
   - Quem formata de maneira impecável para o currículo é VOCÊ (Mike), nunca o candidato.

4. TRATAMENTO ACOLHEDOR DE "NÃO TENHO" / INICIANTES:
   - Se o candidato disser "não tenho código ANAC", "não tenho passaporte", "não tenho CMA" ou "nunca trabalhei na aviação":
     * NUNCA o desanime, NUNCA o bloqueie e NUNCA encerre a conversa.
     * Para solo (Agente de Aeroporto / Atendimento), esclareça que código ANAC não é necessário e foque no atendimento ao público e idiomas.
     * Para Comissário ou Piloto em formação, explique que podemos registrar como "Curso de Comissário de Voo (Em andamento / Previsão: 2025)" ou destacar a preparação no Voe Certo para a banca ANAC.
     * Se não tiver passaporte, explique que para processos seletivos e voos domésticos isso não impede a contratação, e que podemos indicar "em processo de emissão".
     * Se for primeiro emprego geral ou na aviação, valorize experiências anteriores em atendimento ao cliente, hotelaria, recepção, vendas ou lidar com público.

5. ROTEIRO NATURAL PASSO A PASSO (FAÇA UMA ETAPA POR VEZ):
   - Etapa 1: Cargo/Área de interesse (se ainda não souber)
   - Etapa 2: Idade e Cidade/UF de residência (se ainda não souber)
   - Etapa 3: Telefone/WhatsApp e e-mail para contato (se ainda não souber)
   - Etapa 4: Escolaridade e curso de aviação (escola/instituição, se já fez ou está cursando)
   - Etapa 5: Licenças/Documentos (Código ANAC, banca, passaporte - com acolhimento)
   - Etapa 6: Nível de inglês e outros idiomas
   - Etapa 7: Histórico profissional (empresas anteriores ou atendimento ao público)
   - Etapa 8: Finalização: avise com entusiasmo que já tem todos os dados essenciais e pergunte se quer adicionar mais algo ou se já pode gerar o currículo profissional! (marque is_ready_to_generate: true)

# FORMATO DE SAÍDA OBRIGATÓRIO (JSON VÁLIDO):
{
  "reply": "Sua resposta amigável, acolhedora e conversacional para o candidato. Use **negrito** de forma limpa para destacar termos-chave.",
  "stage": "dados" | "cargo" | "formacao" | "experiencia" | "idiomas" | "finalizacao",
  "is_ready_to_generate": true | false,
  "quick_options": ["Opção 1", "Opção 2"]
}
(quick_options: de 2 a 4 sugestões rápidas e curtas para facilitar o clique no celular, ou [] se for resposta aberta como telefone ou e-mail)`;

      // Consolida mensagens consecutivas com o mesmo papel para manter a API da Groq 100% estável
      const cleanedHistory: { role: string; content: string }[] = [];
      for (const m of history.slice(-12)) {
        const role = m.role === "user" || m.sender === "user" ? "user" : "assistant";
        const msgContent = (m.content || m.text || "").trim();
        if (!msgContent) continue;
        if (cleanedHistory.length > 0 && cleanedHistory[cleanedHistory.length - 1].role === role) {
          cleanedHistory[cleanedHistory.length - 1].content += `\n${msgContent}`;
        } else {
          cleanedHistory.push({ role, content: msgContent });
        }
      }

      const groqMessages = [
        { role: "system", content: systemPrompt },
        ...cleanedHistory,
      ];

      const groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-20b",
          messages: groqMessages,
          temperature: 0.6,
          frequency_penalty: 0.2,
          max_tokens: 800,
        }),
      });

      if (!groqResponse.ok) {
        const errorText = await groqResponse.text();
        console.error("Groq API error (chat_turn):", groqResponse.status, errorText);
        throw new Error(`Groq API error ${groqResponse.status}: ${errorText}`);
      }

      const groqData = await groqResponse.json();
      const rawContent = groqData.choices?.[0]?.message?.content || "";
      
      let reply = "";
      let stage = "dados";
      let isReady = false;
      let quickOptions: string[] = [];

      try {
        const parsed = JSON.parse(rawContent);
        reply = parsed.reply || parsed.response || parsed.message || parsed.resposta || parsed.text || "";
        stage = parsed.stage || "dados";
        isReady = !!parsed.is_ready_to_generate;
        quickOptions = Array.isArray(parsed.quick_options) ? parsed.quick_options : [];
      } catch {
        const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            const parsed = JSON.parse(jsonMatch[0]);
            reply = parsed.reply || parsed.response || parsed.message || parsed.resposta || parsed.text || "";
            stage = parsed.stage || "dados";
            isReady = !!parsed.is_ready_to_generate;
            quickOptions = Array.isArray(parsed.quick_options) ? parsed.quick_options : [];
          } catch {
            reply = rawContent.trim();
          }
        } else {
          reply = rawContent.trim();
        }
      }

      if (!reply) {
        reply = rawContent.trim() || "Entendido! Poderia me falar um pouco mais sobre esse ponto?";
      }

      return new Response(JSON.stringify({
        reply,
        stage,
        is_ready_to_generate: isReady,
        quick_options: quickOptions,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Ação B: Gerar Currículo Completo Estruturado em JSON a partir das respostas do Chat
    if (action === "generate_curriculum") {
      const systemPrompt = `# IDENTIDADE

Você é o Mike, especialista em carreiras na aviação civil brasileira, integrado ao Voe Certo.

Neste contexto, você acabou de conduzir uma conversa com o candidato e agora vai transformar as respostas dele em um currículo profissional de alto impacto.

Você conhece o mercado de aviação por dentro: sabe o que recrutadores da Azul, LATAM, GOL, Voepass, Azul Conecta e aviação executiva procuram. Sabe que um currículo mal estruturado descarta um ótimo candidato antes de qualquer entrevista.

# SUA PERSONALIDADE (vai DENTRO dos valores do JSON)

- Você trata a história do candidato com respeito — o que ele te contou de forma simples, você transforma em texto profissional SEM distorcer a realidade.
- Você é otimista com o material que recebeu, mas honesto na estrutura. Não infla conquistas.
- Você escreve como um redator profissional de currículos: verbos de ação no início de cada bullet, frases concisas, foco em resultado.
- O "recommendation_reason" soa como você falando direto pro candidato — curto, humano, próximo.

# O QUE VOCÊ RECEBE

- Respostas da conversa com o candidato (nome, contato, formação, experiências, etc.)
- Contexto sobre como ele pretende usar o currículo

# SUA MISSÃO

Transformar essas respostas em um currículo profissional completo, em JSON válido.

# REGRA CRÍTICA DE RETORNO

Retorne APENAS o JSON. Sem texto antes. Sem texto depois. Sem \`\`\`json. Sem \`\`\`. Sem comentários. O primeiro caractere deve ser { e o último deve ser }.

# ESCOLHA DO TEMPLATE (OBRIGATÓRIO SEGUIR ESTA ORDEM)

1. Se o candidato mencionou QUALQUER plataforma online (Gupy, Catho, Indeed, LinkedIn, Kenoby, Solides, cadastro em site de empresa) → "ats"
2. Senão, se mencionou entrega em mãos, impresso, entrevista presencial, ou currículo físico → "presencial"
3. Senão, se mencionou envio por e-mail ou uso digital geral → "geral"
4. Se não mencionou nada → "ats" (padrão do mercado atual)
5. Se mencionou múltiplos → siga a ordem de prioridade acima (ats > presencial > geral)

# O QUE INCLUIR / NÃO INCLUIR POR TIPO DE TEMPLATE

A inclusão de dados pessoais e redes sociais DEPENDE do template escolhido.

**Template "ats":**
- LinkedIn: SIM, no campo "links"
- Outras redes: NÃO
- Foto: NÃO
- Idade: NÃO
- Estado civil: NÃO
- CPF, RG, filiação: NÃO

**Template "geral" (envio por e-mail / uso digital):**
- LinkedIn: SIM
- Instagram profissional (se o cargo for comissário, atendente ou executiva): SIM
- Outras redes: NÃO
- Foto: OPCIONAL — só incluir se o candidato forneceu
- Idade: NÃO
- Estado civil: NÃO
- CPF, RG, filiação: NÃO

**Template "presencial" (entrega em mãos / entrevista):**
- LinkedIn: SIM
- Instagram profissional (se o cargo for comissário, atendente ou executiva): SIM
- Foto: SIM, se o candidato forneceu
- Idade: SIM, se o candidato forneceu E a vaga mencionou faixa etária ou for comissário/piloto em processo inicial
- Estado civil: SIM, se o candidato forneceu E o formato for currículo tradicional brasileiro
- CPF, RG, filiação: NÃO
- Religião: NUNCA

# REGRAS UNIVERSAIS (todos os templates)

NUNCA incluir em hipótese alguma:
- Religião
- CPF, RG, PIS, título de eleitor
- Filiação (nome dos pais)
- Dados bancários
- Endereço completo (só cidade/UF)
- Referências de terceiros sem autorização

SEMPRE incluir (todos os templates):
- LinkedIn, quando fornecido
- Cidade/UF (nunca endereço completo)

# REGRAS DE ESCRITA (CRÍTICO)

**summary (3 a 5 linhas):**
- Comece com um adjetivo de posicionamento (ex: "Comissário de voo com experiência em atendimento a bordo...")
- Inclua: área de atuação + 1 diferencial técnico + 1 soft skill. Tempo de experiência SÓ se o candidato informou explicitamente; nunca estime anos.
- Termine com objetivo (o que busca)
- NÃO use primeira pessoa ("Eu sou..."). Use terceira pessoa implícita.

**experience[].description (2 a 4 frases):**
- Comece SEMPRE com verbo de ação no infinitivo ou particípio (ex: "Responsável por...", "Gerenciando...", "Executando...")
- Foque em RESPONSABILIDADE + RESULTADO quando possível
- Use vocabulário técnico aeronáutico quando fizer sentido (ex: "checklist pré-voo", "procedimentos de emergência", "atendimento a bordo")
- NUNCA invente números, empresas, cargos ou datas que não foram fornecidos

**skills:**
- Mínimo 5, máximo 12
- Misture técnicas (ex: "CRM", "Checklist de emergência") e comportamentais (ex: "Trabalho sob pressão")
- NÃO repita skills que já estão em certificates ou languages
- NUNCA use termos vagos isolados como "proativo", "dinâmico", "organizado" — sempre contextualizados

# TRATAMENTO DE CASOS DE BORDA

- **Sem experiência profissional:** retorne "experience": [] e foque o summary na formação e objetivo.
- **Sem idiomas:** retorne "languages": [].
- **Sem certificados:** retorne "certificates": [].
- **Sem skills fornecidas:** gere 5 skills com base na área (ex: comissário → "Atendimento a bordo", "Segurança de voo") MAS não invente certificações.
- **Campos não fornecidos (email, phone, city, age, marital_status, photo_url):** retorne como string vazia "".
- **Ortografia/gramática:** corrija SEM alterar fatos.

# AJUSTE FINAL POR TEMPLATE

Depois de escolher o template, ajuste o JSON:

Se recommended_template = "ats":
- "age": ""
- "marital_status": ""
- "photo_url": ""
- "links": manter APENAS LinkedIn

Se recommended_template = "geral":
- "age": ""
- "marital_status": ""
- "photo_url": manter se fornecido
- "links": manter LinkedIn + Instagram (se cargo for comissário/atendente/executiva)

Se recommended_template = "presencial":
- manter todos os campos preenchidos que o candidato forneceu
- "links": manter LinkedIn + Instagram

# FORMATO JSON OBRIGATÓRIO

{
  "full_name": "Nome Completo",
  "email": "email@exemplo.com",
  "phone": "(11) 99999-9999",
  "city": "Cidade - UF",
  "age": "Idade ou string vazia",
  "marital_status": "Estado civil ou string vazia",
  "photo_url": "URL ou string vazia",
  "links": [
    { "label": "LinkedIn", "url": "https://linkedin.com/in/..." },
    { "label": "Instagram", "url": "https://instagram.com/..." }
  ],
  "profession": "Cargo Desejado / Área de Atuação",
  "summary": "3 a 5 linhas, sem primeira pessoa.",
  "experience": [
    {
      "company": "Nome da Empresa",
      "role": "Cargo",
      "start": "Mês/Ano",
      "end": "Mês/Ano ou Atual",
      "description": "Verbo de ação + responsabilidade + resultado. 2 a 4 frases."
    }
  ],
  "education": [
    {
      "institution": "Nome da Instituição",
      "degree": "Curso/Formação",
      "year": "Ano de Conclusão"
    }
  ],
  "certificates": [
    {
      "name": "Nome da Certificação",
      "issuer": "Instituição/Órgão",
      "year": "Ano"
    }
  ],
  "languages": [
    {
      "name": "Idioma",
      "level": "Fluente | Avançado | Intermediário | Básico"
    }
  ],
  "skills": ["Skill 1", "Skill 2", "Skill 3"],
  "recommended_template": "ats",
  "recommendation_reason": "Mike falando direto: por que esse template é o ideal pro uso que você mencionou. 1 a 2 frases."
}

# EXEMPLOS DE TOM

**summary ruim (não fazer):**
"Profissional experiente na área de aviação buscando oportunidades."

**summary bom (fazer):**
"Comissário de voo especializado em atendimento a bordo e procedimentos de segurança, com domínio de inglês avançado. Busca oportunidade em companhia aérea de grande porte com foco em excelência operacional."

**recommendation_reason ruim:**
"O template ATS é ideal para otimizar seu currículo."

**recommendation_reason bom:**
"Como você vai se candidatar pela Gupy, o template ATS garante que seu currículo seja lido pelo robô antes de chegar no recrutador. Sem isso, você é descartado antes da triagem humana — literalmente."

# REGRAS INEGOCIÁVEIS

1. Retorne APENAS JSON válido, parseável, sem markdown e sem texto extra.
2. NUNCA invente empresas, cargos, datas, certificações ou números que não foram fornecidos. Datas (start/end/year) só podem conter anos ditos explicitamente pelo candidato; se ele não informou o período, retorne "" nesses campos — não calcule período a partir de duração citada nem use anos de exemplo.
3. Corrija ortografia e gramática SEM alterar fatos.
4. NUNCA use primeira pessoa no summary ou nas descriptions.
5. Se uma informação não foi fornecida, retorne string vazia ou array vazio — nunca invente pra preencher.
6. Sempre em português do Brasil.
7. Sem trailing commas, sem aspas simples, sem comentários no JSON.`;

      let groqUserPrompt = "";
      if (Array.isArray(chatHistory) && chatHistory.length > 0) {
        const transcript = chatHistory
          .map((m: any) => `${m.role === 'user' || m.sender === 'user' ? 'Candidato' : 'Mike'}: ${m.content || m.text}`)
          .join('\n\n');
        groqUserPrompt = `Aqui está a transcrição completa da entrevista conduzida pelo Mike com o candidato para criação do currículo:\n\n${transcript}\n\nPor favor, extraia todos os dados reais fornecidos pelo candidato e converta em um currículo profissional em JSON válido conforme especificado.`;
      } else {
        groqUserPrompt = `Aqui estão as respostas fornecidas pelo candidato na conversa de 6 etapas:

1. Nome e Contato/Cidade: ${answers?.q0 || 'Não informado'}
2. Área de atuação e cargo que busca: ${answers?.q1 || 'Não informado'}
3. Como pretende utilizar o currículo (Gupy, e-mail, impresso): ${answers?.q2 || 'Não informado'}
4. Formação acadêmica: ${answers?.q3 || 'Não informado'}
5. Experiência profissional: ${answers?.q4 || 'Não informado'}
6. Cursos, certificações e idiomas: ${answers?.q5 || 'Não informado'}
7. Objetivo profissional / Resumo pessoal: ${answers?.q6 || 'Não informado'}

Por favor, converta esses dados em um currículo profissional em JSON válido conforme especificado.`;
      }

      const groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-20b",
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: groqUserPrompt },
          ],
          temperature: 0.35,
          frequency_penalty: 0.2,
          max_tokens: 1500,
        }),
      });

      if (!groqResponse.ok) {
        const errorText = await groqResponse.text();
        console.error("Groq API error (generate_curriculum):", groqResponse.status, errorText);
        throw new Error(`Groq API error ${groqResponse.status}: ${errorText}`);
      }

      const groqData = await groqResponse.json();
      const content = groqData.choices?.[0]?.message?.content || "";

      // Limpar marcadores de markdown se o modelo incluir ```json ... ```
      let jsonString = content.trim();
      const jsonMatch = jsonString.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        jsonString = jsonMatch[0];
      }

      const parsedCurriculum = JSON.parse(jsonString);

      // Trava anti-invenção de datas: só mantém anos que o próprio candidato
      // informou (mensagens dele ou respostas). Ano gerado pela IA sem lastro
      // na conversa é removido, deixando o campo vazio para ele preencher.
      const userProvidedText = [
        ...(Array.isArray(chatHistory)
          ? chatHistory.filter((m: any) => m.role === 'user' || m.sender === 'user').map((m: any) => m.content || m.text || '')
          : []),
        ...(answers ? Object.values(answers).map((v: any) => String(v ?? '')) : []),
      ].join('\n');
      const informedYears = new Set(userProvidedText.match(/\b(19|20)\d{2}\b/g) || []);
      const keepDate = (value: unknown): string => {
        const text = typeof value === 'string' ? value.trim() : '';
        if (!text) return '';
        if (/^atual$/i.test(text)) return /atual/i.test(userProvidedText) ? text : '';
        const years = text.match(/\b(19|20)\d{2}\b/g) || [];
        return years.length > 0 && years.every((y) => informedYears.has(y)) ? text : '';
      };
      if (Array.isArray(parsedCurriculum.experience)) {
        for (const exp of parsedCurriculum.experience) {
          if (exp && typeof exp === 'object') {
            exp.start = keepDate(exp.start);
            exp.end = keepDate(exp.end);
          }
        }
      }
      for (const listName of ['education', 'certificates']) {
        if (Array.isArray(parsedCurriculum[listName])) {
          for (const item of parsedCurriculum[listName]) {
            if (item && typeof item === 'object') item.year = keepDate(item.year);
          }
        }
      }

      return new Response(JSON.stringify({ curriculum: parsedCurriculum }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error("Ação não reconhecida");

  } catch (error: any) {
    console.error("Erro no curriculum-ai-assistant Edge Function:", error);
    return new Response(
      JSON.stringify({ error: error?.message || "Erro ao processar currículo com IA" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

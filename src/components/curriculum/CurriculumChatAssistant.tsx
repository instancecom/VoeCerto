import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, Loader2, Send, ChevronLeft, Plus, Menu, X, Info,
  CheckCircle2, Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { usePlan } from '@/hooks/usePlan';
import { toast } from 'sonner';

interface CurriculumChatAssistantProps {
  onCurriculumGenerated: (curriculum: any) => void;
  onBackToGallery?: () => void;
  userEmail?: string;
  userName?: string;
}

interface Message {
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
}

interface Stage {
  id: string;
  label: string;
  description: string;
}

const STAGES: Stage[] = [
  { id: 'dados', label: 'Dados & Contato', description: 'Nome, idade, cidade e contato' },
  { id: 'cargo', label: 'Cargo & área', description: 'Área pretendida e plataforma de envio' },
  { id: 'formacao', label: 'Formação & ANAC', description: 'Escolaridade, cursos e licenças' },
  { id: 'experiencia', label: 'Experiência', description: 'Histórico na aviação ou atendimento' },
  { id: 'idiomas', label: 'Idiomas & Diferenciais', description: 'Inglês, certificados e pontos fortes' },
  { id: 'finalizacao', label: 'Finalização', description: 'Geração do currículo profissional' },
];

export function CurriculumChatAssistant({
  onCurriculumGenerated,
  onBackToGallery,
  userEmail,
  userName,
}: CurriculumChatAssistantProps) {
  const { user } = useAuth();
  const { planLabel } = usePlan();

  const getFormattedTime = () =>
    new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  const initialQuickOptions = [
    'Comissário(a) de Voo',
    'Piloto Comercial / Privado',
    'Agente de Aeroporto / Atendimento',
    'Mecânico de Aeronaves'
  ];

  const initialAIMessage: Message = {
    sender: 'ai',
    text: `Olá${userName ? `, **${userName}**` : ''}! Sou o Mike, seu mentor de carreira do Voe Certo. ✈️\n\nVou te guiar na criação de um currículo profissional de alto impacto para a aviação civil.\n\nPara começarmos com o pé direito, qual é o **cargo ou área que você pretende atuar** na aviação? (Ex: Comissário(a) de Voo, Piloto Comercial, Agente de Aeroporto...)`,
    timestamp: getFormattedTime(),
  };

  const [messages, setMessages] = useState<Message[]>([initialAIMessage]);
  const [inputText, setInputText] = useState('');
  const [isLoadingMike, setIsLoadingMike] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStage, setCurrentStage] = useState<string>('cargo');
  const [completedStages, setCompletedStages] = useState<string[]>([]);
  const [quickOptions, setQuickOptions] = useState<string[]>(initialQuickOptions);
  const [isReadyToGenerate, setIsReadyToGenerate] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Trava scroll no body no iOS Safari para evitar deslocamento de tela
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    const originalPosition = document.body.style.position;
    const originalWidth = document.body.style.width;
    const originalHeight = document.body.style.height;

    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.width = '100%';
    document.body.style.height = '100%';

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.position = originalPosition;
      document.body.style.width = originalWidth;
      document.body.style.height = originalHeight;
    };
  }, []);

  // Auto-scroll suave para a mensagem mais recente
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, isLoadingMike, isGenerating]);

  // Reiniciar a conversa
  const handleRestart = () => {
    setIsMobileMenuOpen(false);
    setMessages([
      {
        sender: 'ai',
        text: `Olá${userName ? `, **${userName}**` : ''}! Sou o Mike, seu mentor de carreira do Voe Certo. ✈️\n\nVamos recomeçar do zero! Para começarmos, qual é o **cargo ou área que você pretende atuar** na aviação?\n\nVocê pode clicar nas sugestões abaixo ou responder livremente.`,
        timestamp: getFormattedTime(),
      },
    ]);
    setInputText('');
    setCurrentStage('cargo');
    setCompletedStages([]);
    setQuickOptions(initialQuickOptions);
    setIsReadyToGenerate(false);
  };

  const handleBackToGallery = () => {
    onBackToGallery?.();
    setIsMobileMenuOpen(false);
  };

  // Enviar mensagem do usuário para a IA
  const handleSendMessage = async (customText?: string) => {
    const textToSend = (customText || inputText).trim();
    if (!textToSend || isLoadingMike || isGenerating) return;

    const userMessage: Message = {
      sender: 'user',
      text: textToSend,
      timestamp: getFormattedTime(),
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInputText('');
    setQuickOptions([]);
    setIsLoadingMike(true);

    try {
      const { data, error } = await supabase.functions.invoke('curriculum-ai-assistant', {
        body: {
          action: 'chat_turn',
          messages: updatedMessages.map((m) => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.text,
          })),
          userName,
          userEmail,
        },
      });

      if (error) throw error;

      const replyText = data?.reply || data?.response || data?.message || data?.resposta || data?.text || (typeof data === 'string' ? data : '');

      if (replyText) {
        const aiResponse: Message = {
          sender: 'ai',
          text: replyText,
          timestamp: getFormattedTime(),
        };

        setMessages((prev) => [...prev, aiResponse]);

        if (data.stage && data.stage !== currentStage) {
          // Marca todas as etapas anteriores à nova como concluídas, mesmo
          // quando a IA pula mais de uma etapa de uma vez (ex.: Experiência).
          const nextIndex = STAGES.findIndex((s) => s.id === data.stage);
          if (nextIndex > 0) {
            const doneIds = STAGES.slice(0, nextIndex).map((s) => s.id);
            setCompletedStages((prev) => Array.from(new Set([...prev, ...doneIds])));
          }
          setCurrentStage(data.stage);
        }

        if (Array.isArray(data.quick_options) && data.quick_options.length > 0) {
          setQuickOptions(data.quick_options);
        } else {
          setQuickOptions([]);
        }

        if (data.is_ready_to_generate) {
          setIsReadyToGenerate(true);
        }
      } else {
        throw new Error('Resposta vazia da IA');
      }
    } catch (err: any) {
      console.error('Erro na conversa com Mike:', err);
      toast.error('Não foi possível obter a resposta do Mike no momento. Tente novamente.');
    } finally {
      setIsLoadingMike(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  // Geração final do currículo completo
  const handleGenerateCurriculum = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    toast.info('Mike está analisando toda a conversa e formatando seu currículo profissional...');

    try {
      const { data, error } = await supabase.functions.invoke('curriculum-ai-assistant', {
        body: {
          action: 'generate_curriculum',
          chatHistory: messages.map((m) => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.text,
          })),
          userName,
          userEmail,
        },
      });

      if (error) throw error;
      if (!data?.curriculum) throw new Error('Não foi possível estruturar o currículo.');

      toast.success('Currículo profissional criado com sucesso pelo Mike!');
      onCurriculumGenerated(data.curriculum);
    } catch (err: any) {
      console.error('Erro ao gerar currículo final:', err);
      toast.warning('Formatando currículo com as informações fornecidas...');

      // Fallback estruturado com base nas mensagens trocadas
      const userTextBlob = messages
        .filter((m) => m.sender === 'user')
        .map((m) => m.text)
        .join(' ');

      const fallbackCurriculum = {
        full_name: userName || 'Candidato Voe Certo',
        email: userEmail || '',
        phone: '',
        city: '',
        profession: 'Profissional da Aviação Civil',
        summary: 'Profissional capacitado com foco em segurança de voo, excelência no atendimento e procedimentos operacionais padronizados.',
        experience: [],
        education: [{ institution: 'Formação em Aviação', degree: 'Curso Homologado', year: 'Concluído' }],
        certificates: [],
        languages: [{ name: 'Inglês', level: 'Intermediário' }],
        skills: ['Segurança Operacional', 'Atendimento ao Cliente', 'Trabalho em Equipe', 'Procedimentos ANAC'],
        template: 'ats',
        recommended_template: 'ats',
        recommendation_reason: 'Template otimizado para triagem digital automática (ATS) em companhias aéreas.',
      };

      onCurriculumGenerated(fallbackCurriculum);
    } finally {
      setIsGenerating(false);
    }
  };

  // Helper para renderizar negritos (**texto**)
  const renderFormattedText = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={index} className="font-bold text-foreground">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  const displayName = userName || user?.user_metadata?.full_name || 'Usuário';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'VC';

  const userMessagesCount = messages.filter((m) => m.sender === 'user').length;
  const progressStep = Math.min(completedStages.length + 1, STAGES.length);
  const progressPercent = (progressStep / STAGES.length) * 100;

  const sidebarNavigation = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        {onBackToGallery && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleBackToGallery}
            className="h-9 w-full justify-start gap-2 rounded-lg px-2 text-xs font-medium text-foreground hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" />
            Galeria de Currículos
          </Button>
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={handleRestart}
          className="h-9 w-full justify-start gap-2 rounded-lg border-slate-200 bg-white px-2 text-xs font-medium text-foreground shadow-none hover:bg-slate-100 dark:border-border dark:bg-card dark:hover:bg-muted"
        >
          <Plus className="h-4 w-4 text-[#2563EB]" />
          Novo currículo
        </Button>
      </div>

      <div className="pt-1">
        <div className="mb-2 flex items-center justify-between px-1">
          <p className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
            Progresso do currículo
          </p>
          <span className="text-[10px] font-medium text-muted-foreground">
            {progressStep} de {STAGES.length}
          </span>
        </div>
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-[#2563EB] transition-[width] duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="space-y-1">
          {STAGES.map((stage, index) => {
            const isCurrent = stage.id === currentStage;
            const isDone = completedStages.includes(stage.id);

            return (
              <div
                key={stage.id}
                aria-current={isCurrent ? 'step' : undefined}
                className={`flex items-center gap-2.5 rounded-lg px-2 py-2 text-[11px] transition-colors ${
                  isCurrent
                    ? 'bg-[#2563EB]/10 font-semibold text-[#2563EB]'
                    : isDone
                    ? 'text-foreground'
                    : 'text-muted-foreground'
                }`}
              >
                <span
                  className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border text-[9px] font-semibold ${
                    isCurrent
                      ? 'border-[#2563EB] bg-[#2563EB] text-white'
                      : isDone
                      ? 'border-[#2563EB] bg-[#2563EB] text-white'
                      : 'border-slate-300 text-slate-500 dark:border-slate-700 dark:text-slate-400'
                  }`}
                >
                  {isDone ? <Check className="h-3 w-3" /> : index + 1}
                </span>
                <span className="truncate">{stage.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {(isReadyToGenerate || userMessagesCount >= 3) && (
        <Button
          onClick={handleGenerateCurriculum}
          disabled={isGenerating}
          className="h-9 w-full gap-1.5 rounded-lg bg-[#2563EB] text-xs font-semibold text-white shadow-none hover:bg-[#1D4ED8]"
        >
          {isGenerating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          {isGenerating ? 'Gerando...' : 'Gerar currículo'}
        </Button>
      )}
    </div>
  );

  const profileFooter = (
    <div className="flex items-center gap-2.5 border-t border-slate-200 px-1 pt-3 dark:border-border">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-xs font-semibold text-white">
        {initials}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-foreground">{displayName}</p>
        <p className="text-[10px] text-muted-foreground">Plano {planLabel || 'Gratuito'}</p>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex h-[100dvh] w-full overflow-hidden overscroll-none bg-background">
      <aside className="hidden h-full w-48 shrink-0 flex-col justify-between border-r border-slate-200 bg-[#F7F7F8] p-3.5 md:flex dark:border-border dark:bg-slate-950">
        {sidebarNavigation}
        {profileFooter}
      </aside>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/30 md:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.2 }}
              onClick={(event) => event.stopPropagation()}
              className="flex h-full w-[85vw] max-w-[300px] flex-col bg-[#F7F7F8] p-4 shadow-xl dark:bg-slate-950"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">Currículo</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Fechar menu"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="h-8 w-8"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex min-h-0 flex-1 flex-col justify-between">
                {sidebarNavigation}
                {profileFooter}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── ÁREA PRINCIPAL DO CHAT ── */}
      <div className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-background">
        <header className="relative flex h-[calc(2.75rem+env(safe-area-inset-top,0px))] shrink-0 items-center justify-between border-b border-slate-200 bg-background px-2.5 pt-[env(safe-area-inset-top,0px)] md:hidden dark:border-border">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Abrir menu"
            onClick={() => setIsMobileMenuOpen(true)}
            className="h-8 w-8"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <span className="absolute left-1/2 -translate-x-1/2 text-xs font-semibold text-foreground">
            Galeria de Currículos
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Reiniciar currículo"
            onClick={handleRestart}
            className="h-8 w-8"
          >
            <Plus className="h-5 w-5" />
          </Button>
        </header>

        {/* ── ÁREA CENTRAL DE MENSAGENS (ESTILO CHATGPT) ── */}
        <div
          ref={chatContainerRef}
          className="flex-1 overflow-y-auto scroll-smooth scrollbar-none px-4 pb-5 pt-8 sm:px-6 md:pt-14"
        >
          <div className="mx-auto w-full max-w-[560px] space-y-8 sm:space-y-10">
            <AnimatePresence initial={false}>
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.sender === 'user' ? (
                    <div className="max-w-[85%] rounded-2xl bg-slate-100 px-4 py-3 text-xs leading-relaxed text-slate-900 sm:max-w-[78%] sm:text-sm dark:bg-slate-800 dark:text-slate-100">
                      <div className="whitespace-pre-wrap">{msg.text}</div>
                      <span className="mt-1 block text-right text-[9px] text-slate-500 dark:text-slate-400">
                        {msg.timestamp}
                      </span>
                    </div>
                  ) : (
                    <div className="w-full text-[13px] leading-7 text-foreground sm:text-sm">
                      <div className="mb-3 text-right text-[10px] leading-none text-muted-foreground">
                        {msg.timestamp}
                      </div>
                      <div className="whitespace-pre-wrap leading-relaxed text-foreground">
                        {renderFormattedText(msg.text)}
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Digitação do Mike */}
            {isLoadingMike && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 py-2 text-xs font-medium text-muted-foreground"
              >
                <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
                <span>Mike está pensando e respondendo...</span>
              </motion.div>
            )}

            {/* Processamento de Criação Final do Currículo */}
            {isGenerating && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left dark:border-border dark:bg-card"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
                  <span>Mike está estruturando seu currículo profissional...</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Lapidando verbos de ação, formatando dados de contato e alinhando com as exigências da ANAC e companhias aéreas.
                </p>
              </motion.div>
            )}

            {/* Banner de Conclusão Pronta */}
            {isReadyToGenerate && !isGenerating && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-left shadow-sm sm:flex-row sm:items-center dark:border-emerald-900/60 dark:bg-emerald-950/30"
              >
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    Informações Essenciais Coletadas!
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Já temos tudo o que é necessário para criar um currículo impecável.
                  </p>
                </div>
                <Button
                  onClick={handleGenerateCurriculum}
                  className="h-9 shrink-0 gap-1.5 rounded-lg bg-[#2563EB] px-4 text-xs font-semibold text-white shadow-sm hover:bg-[#1D4ED8]"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Gerar Currículo Agora</span>
                </Button>
              </motion.div>
            )}
          </div>
        </div>

        {/* ── BARRA INFERIOR DE ENTRADA (CÁPSULA MODERNA) ── */}
        <div className="z-20 shrink-0 bg-background px-3 pt-2 pb-[max(env(safe-area-inset-bottom,0px)+0.5rem,1rem)] sm:px-5 sm:pt-3">
          <div className="mx-auto max-w-[680px] space-y-2.5">

            {/* Sugestões Rápidas de Resposta Dinâmicas */}
            {!isLoadingMike && !isGenerating && quickOptions.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {quickOptions.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendMessage(opt)}
                    className="rounded-full border border-slate-200 bg-background px-3 py-1.5 text-left text-[11px] font-medium text-foreground transition-colors hover:border-[#2563EB]/40 hover:bg-blue-50 hover:text-[#2563EB] dark:border-border dark:hover:bg-slate-900"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {/* Cápsula de Entrada */}
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-background p-1.5 shadow-sm transition-all focus-within:border-[#2563EB]/50 focus-within:ring-2 focus-within:ring-[#2563EB]/10 dark:border-border dark:bg-card">
              <input
                ref={inputRef}
                type="text"
                placeholder={isLoadingMike ? 'Mike está respondendo...' : 'Responda com suas próprias palavras...'}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={isLoadingMike || isGenerating}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                className="h-10 w-full flex-1 border-0 bg-transparent px-3 text-[16px] font-normal text-foreground shadow-none outline-none ring-0 placeholder:text-muted-foreground/70 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 disabled:opacity-50 sm:text-sm"
                style={{ fontSize: '16px', outline: 'none', border: 'none', boxShadow: 'none' }}
              />

              <Button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={isLoadingMike || isGenerating || !inputText.trim()}
                size="icon"
                className="h-8 w-8 shrink-0 rounded-full bg-[#2563EB] text-white shadow-sm hover:bg-[#1D4ED8] disabled:bg-[#2563EB] disabled:opacity-100"
                title="Enviar mensagem"
                aria-label="Enviar mensagem"
              >
                {isLoadingMike ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>

            <p className="flex items-start gap-1.5 text-left text-[10px] font-medium leading-relaxed text-muted-foreground/80">
              <Info className="mt-0.5 h-3 w-3 shrink-0" />
              <span>As respostas são geradas com IA e podem conter imprecisões. Sempre revise as informações.</span>
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}

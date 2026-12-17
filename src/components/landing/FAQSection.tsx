import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, MessageSquare } from 'lucide-react';

interface FAQItem {
  q: string;
  a: string;
}

const FAQS: FAQItem[] = [
  {
    q: 'O que é o Voe Certo?',
    a: 'Uma plataforma de preparação pra aviação civil: simulados com questões baseadas nos padrões reais da ANAC e guias de carreira já no Gratuito. No Completo, entram Mike IA no simulado, Diagnóstico de Desempenho com Mike, progresso completo e histórico e currículos modelo ATS ilimitados com revisões com IA.',
  },
  {
    q: 'Como funciona o plano de assinatura?',
    a: 'Você começa no Gratuito (R$ 0, com funções limitadas e sem cartão de crédito). Quando quiser acelerar, assina o Completo por R$ 29,90/mês (+ taxa de serviço no checkout, total R$ 30,89), com muito mais recursos — e os limites de cada ferramenta estão citados nos cards dos planos, sem letra miúda.',
  },
  {
    q: 'Quais são os métodos de pagamento?',
    a: 'Cartão de crédito (com parcelamento) ou Pix. Pagamento 100% seguro e criptografado.',
  },
  {
    q: 'Posso cancelar minha assinatura?',
    a: 'Sim. Um clique no seu painel, sem multa e sem fidelidade.',
  },
  {
    q: 'O conteúdo é atualizado com frequência?',
    a: 'Sim. Questões e materiais são revisados com base nos editais públicos e nos RBAC atualizados da ANAC.',
  },
  {
    q: 'O que é o Selo de honra ao mérito para o LinkedIn?',
    a: 'É um selo único, compartilhável e verificável no LinkedIn, de honra ao mérito por ter passado na ANAC, disponível só no plano pago. As insígnias de desempenho vão até Platina — e, no Gratuito, até Bronze.',
  },
  {
    q: 'Os microcursos já estão disponíveis?',
    a: 'Ainda não. Os microcursos estão em produção e serão anunciados quando estiverem prontos — assinar o Completo hoje não desbloqueia microcursos.',
  },
  {
    q: 'Como o Mike IA me ajuda?',
    a: 'No plano Completo, o Mike IA explica as questões do simulado (até 10 msgs/questão e 80/dia) e faz o Diagnóstico de Desempenho após 3 simulados concluídos e 7 dias de cadastro. No currículo, o Gratuito inclui 1 currículo modelo ATS; o Completo, currículos ilimitados com revisões com IA.',
  },
];

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section 
      id="faq"
      className="py-12 md:py-20 bg-white dark:bg-[#071328] relative overflow-hidden"
    >
      {/* Luz ambiente de fundo */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-blue-500/5 dark:bg-blue-400/5 rounded-full blur-3xl pointer-events-none" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* ── CABEÇALHO DA SEÇÃO ── */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-10 sm:mb-14"
        >
          {/* Balão de interrogação com linhas douradas */}
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="relative flex items-center justify-center">
              <MessageSquare className="w-8 h-8 text-amber-500 fill-amber-400/10 stroke-[2.2]" />
              <span className="absolute inset-0 flex items-center justify-center text-amber-500 font-black text-sm pb-1">
                ?
              </span>
            </div>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#071328] dark:text-white tracking-tight leading-tight mb-4">
            Perguntas{' '}
            <span className="text-amber-500 dark:text-amber-400">Frequentes</span>
          </h2>

          <p className="text-base sm:text-lg text-slate-500 dark:text-slate-400 font-normal leading-relaxed max-w-2xl mx-auto">
            Sem letra miúda, sem pegadinha. Só respostas diretas.
          </p>
        </motion.div>

        {/* ── LISTA ACCORDION COM DESIGN EM CÁPSULAS DA REFERÊNCIA ── */}
        <div className="max-w-3xl mx-auto space-y-3.5">
          {FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;

            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className={`overflow-hidden rounded-2xl border transition-colors duration-200 ${
                  isOpen
                    ? 'bg-slate-50/90 dark:bg-[#0b1730] border-blue-200 dark:border-blue-900 shadow-md'
                    : 'bg-white dark:bg-[#09162e] border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs hover:shadow-sm'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleFAQ(idx)}
                  className="w-full py-4 sm:py-4.5 px-6 sm:px-8 flex items-center justify-between gap-4 text-left cursor-pointer select-none group"
                >
                  <span className={`text-sm sm:text-base font-bold transition-colors ${
                    isOpen 
                      ? 'text-blue-600 dark:text-blue-400' 
                      : 'text-[#071328] dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400'
                  }`}>
                    {faq.q}
                  </span>

                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ${
                    isOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : 'text-blue-600 dark:text-blue-400'
                  }`}>
                    <ChevronDown className="w-5 h-5 stroke-[2.5]" />
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="content"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ 
                        height: 'auto', 
                        opacity: 1,
                        transition: {
                          height: { duration: 0.3, ease: [0.16, 1, 0.3, 1] },
                          opacity: { duration: 0.25, delay: 0.05 }
                        }
                      }}
                      exit={{ 
                        height: 0, 
                        opacity: 0,
                        transition: {
                          height: { duration: 0.2, ease: [0.16, 1, 0.3, 1] },
                          opacity: { duration: 0.15 }
                        }
                      }}
                    >
                      <div className="px-6 sm:px-8 pb-5 pt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal border-t border-slate-200/60 dark:border-slate-800/80">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
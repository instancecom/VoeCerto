import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Send, Crown, Gem, Check, ArrowRight, ShieldCheck, Lock, Headphones, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { CHECKOUT_REDIRECT_PATH, startPlanCheckout } from '@/lib/checkout';
import { toast } from 'sonner';
import { FOUNDER_PROMO_COUPON, isFounderPromoActive } from '@/lib/founderPromo';

export interface Plan {
  id: string;
  name: string;
  price: string;
  period: string;
  icon: any;
  description: string;
  features: string[];
  highlight: boolean;
  popular: boolean;
  checkoutLink: string;
  ctaLabel?: string;
  priceNote?: string;
}

interface PricingCardsProps {
  plans: Plan[];
}

export function PricingCards({ plans }: PricingCardsProps) {
  const { user, hasActivePlan } = useAuth();
  const navigate = useNavigate();
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null);

  // Turma Fundadora 2027: selo de R$ 19,90/mês no Completo até 31/01/2027.
  // Some sozinho depois dessa data, sem novo deploy.
  const founderPromoActive = isFounderPromoActive();
  const isFounderPromoPlan = (plan: Plan) => founderPromoActive && plan.id === 'completo';
  const getDisplayPrice = (plan: Plan) => (isFounderPromoPlan(plan) ? 'R$ 19,90' : plan.price);

  const handlePaidPlanClick = async (plan: Plan) => {
    const authRedirectUrl = `/auth?mode=signup&redirect=${encodeURIComponent(CHECKOUT_REDIRECT_PATH)}`;

    if (!user) {
      navigate(authRedirectUrl);
      return;
    }

    if (hasActivePlan) {
      navigate('/premium');
      return;
    }

    setLoadingPlanId(plan.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setLoadingPlanId(null);
        navigate(authRedirectUrl);
        return;
      }

      await startPlanCheckout({
        planId: plan.id,
        priceId: plan.id,
        // Durante a Turma Fundadora, o checkout já abre com o cupom aplicado.
        couponCode: isFounderPromoPlan(plan) ? FOUNDER_PROMO_COUPON : undefined,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro inesperado';
      toast.error(`Erro ao iniciar checkout: ${message}`);
      setLoadingPlanId(null);
    }
  };

  const renderPlanButton = (plan: Plan, className: string, iconSizeClass: string) => {
    const isLoading = loadingPlanId === plan.id;

    if (plan.id === 'free') {
      return (
        <Button asChild className={className}>
          <Link to={plan.checkoutLink}>
            {plan.ctaLabel || 'Assinar agora'} <ArrowRight className={iconSizeClass} />
          </Link>
        </Button>
      );
    }

    return (
      <Button
        type="button"
        onClick={() => handlePaidPlanClick(plan)}
        disabled={!!loadingPlanId}
        className={className}
      >
        {isLoading ? (
          <>
            <Loader2 className={`${iconSizeClass} animate-spin`} />
            Abrindo checkout...
          </>
        ) : (
          <>
            {plan.ctaLabel || 'Assinar agora'} <ArrowRight className={iconSizeClass} />
          </>
        )}
      </Button>
    );
  };

  return (
    <section 
      id="planos"
      className="py-12 md:py-20 bg-gradient-to-b from-white via-slate-50/50 to-white dark:from-[#071328] dark:via-[#091a36] dark:to-[#071328] relative overflow-hidden"
    >
      {/* Luz ambiente de fundo */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-blue-500/5 dark:bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* ── CABEÇALHO DA SEÇÃO ── */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-8 sm:mb-14"
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#071328] dark:text-white tracking-tight leading-tight mb-3 sm:mb-4">
            <span className="text-[#071328] dark:text-white block">Dois planos.</span>
            <span className="text-[#1D4ED8] dark:text-[#38bdf8] block">Sem letra miúda.</span>
          </h2>

          <p className="text-xs sm:text-base md:text-lg text-slate-500 dark:text-slate-400 font-normal leading-relaxed max-w-lg sm:max-w-2xl mx-auto">
            Compare o que cada plano libera de verdade — inclusive os limites. Sem período de teste: o Gratuito é pra começar, o Completo é pra acelerar.
          </p>
        </motion.div>

        {/* ══════════════════════════════════════════════════════════════
            1. VERSÃO MOBILE (EXIBIDA APENAS EM TELAS MENORES: lg:hidden)
            Layout vertical empilhado com topo em flex conforme referência
           ══════════════════════════════════════════════════════════════ */}
        <div className="block lg:hidden max-w-md mx-auto space-y-4">
          {plans.map((plan, idx) => {
            const isCenter = plan.highlight || plan.popular;

            const PlanIcon = plan.icon || Crown;

            const iconBg = 'bg-blue-50 text-[#0066ff] border border-blue-100';

            const checkColor = 'text-[#0066ff]';

            const cleanPrice = getDisplayPrice(plan).replace('R$', '').trim();
            const [reais, centavos] = cleanPrice.includes(',') 
              ? cleanPrice.split(',') 
              : [cleanPrice, '00'];

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: idx * 0.08 }}
                className="relative"
              >
                <div
                  className={`rounded-[22px] bg-white dark:bg-[#0b1730] p-5 transition-all shadow-xs ${
                    isCenter
                      ? 'border-2 border-[#0066ff] dark:border-[#0066ff] shadow-lg shadow-blue-500/10'
                      : 'border border-slate-200/90 dark:border-slate-800'
                  }`}
                >
                  {/* Badge de Destaque no topo esquerdo do card selecionado */}
                  {isCenter && (
                    <div className="absolute -top-2.5 left-5 bg-[#0066ff] text-white text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-xs flex items-center gap-1">
                      <span>★</span> MAIS ESCOLHIDO
                    </div>
                  )}

                  {/* Topo do Card Mobile: Ícone + Título à esquerda, Preço à direita */}
                  <div className="flex items-start justify-between gap-3 mb-4 pb-4 border-b border-slate-100 dark:border-slate-800/80">
                    
                    {/* Lado Esquerdo */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}>
                        <PlanIcon className="w-5 h-5" />
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-base font-black text-[#071328] dark:text-white tracking-tight leading-tight truncate">
                          Plano {plan.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal leading-tight mt-0.5">
                          {plan.description}
                        </p>
                      </div>
                    </div>

                    {/* Lado Direito: Preço */}
                    <div className="shrink-0 text-right">
                      {isFounderPromoPlan(plan) && (
                        <p className="mb-0.5 text-[10px] font-semibold text-slate-400 line-through">
                          de R$ 29,90
                        </p>
                      )}
                      <div className="flex items-baseline justify-end">
                        <span className="text-xs font-black text-[#071328] dark:text-white mr-0.5">
                          R$
                        </span>
                        <span className="text-3xl font-black text-[#071328] dark:text-white tracking-tight leading-none">
                          {reais}
                        </span>
                        <div className="flex flex-col ml-0.5 text-left">
                          <span className="text-xs font-black text-[#071328] dark:text-white leading-tight">
                            ,{centavos}
                          </span>
                          <span className="text-[9px] text-slate-400 font-medium -mt-0.5">
                            {plan.period}
                          </span>
                        </div>
                      </div>
                    </div>

                  </div>

                  {isFounderPromoPlan(plan) ? (
                    <p className="mb-4 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      <span className="mr-1.5 inline-block rounded-full bg-amber-400/90 px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-[#06284F]">
                        Turma Fundadora 2027
                      </span>
                      Condição de fundador até 31/01/2027 com o cupom {FOUNDER_PROMO_COUPON} (R$ 10 de desconto em todas as cobranças). + taxa de serviço no checkout (total R$ 20,89)
                    </p>
                  ) : (
                    plan.priceNote && <p className="mb-4 text-[10px] font-medium text-slate-500 dark:text-slate-400">{plan.priceNote}</p>
                  )}
                  {/* Lista de Benefícios no Mobile */}
                  <ul className="space-y-2.5 mb-5">
                    {plan.features.map((feature, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 font-medium">
                        <Check className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${checkColor}`} />
                        <span className="leading-snug">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Botão de Ação Mobile */}
                  <div>
                    {renderPlanButton(
                      plan,
                      `w-full h-11 font-bold text-xs tracking-wide transition-all rounded-[5px] flex items-center justify-center gap-1.5 ${
                        isCenter
                          ? 'bg-[#0066ff] hover:bg-blue-700 text-white shadow-md shadow-blue-500/20'
                          : 'bg-transparent hover:bg-blue-50 text-blue-600 dark:text-blue-400 border border-blue-400/80 dark:border-blue-600'
                      }`,
                      'w-3.5 h-3.5'
                    )}
                  </div>

                </div>
              </motion.div>
            );
          })}

          {/* Rodapé de Badges de Segurança / Confiança (como no print) */}
          <div className="pt-6 grid grid-cols-3 gap-2 border-t border-slate-200/60 dark:border-slate-800/80 text-center">
            
            {/* Pagamento Seguro */}
            <div className="flex flex-col items-center">
              <ShieldCheck className="w-4 h-4 text-slate-600 dark:text-slate-400 mb-1" />
              <span className="text-[10px] font-bold text-[#071328] dark:text-white leading-tight">
                Pagamento seguro
              </span>
              <span className="text-[8px] text-slate-400 leading-tight">
                Dados protegidos, ponto.
              </span>
            </div>

            {/* Acesso Imediato */}
            <div className="flex flex-col items-center border-x border-slate-200/60 dark:border-slate-800/80 px-1">
              <Lock className="w-4 h-4 text-slate-600 dark:text-slate-400 mb-1" />
              <span className="text-[10px] font-bold text-[#071328] dark:text-white leading-tight">
                Acesso imediato
              </span>
              <span className="text-[8px] text-slate-400 leading-tight">
                Após a confirmação do pagamento.
              </span>
            </div>

            {/* Suporte Especializado */}
            <div className="flex flex-col items-center">
              <Headphones className="w-4 h-4 text-slate-600 dark:text-slate-400 mb-1" />
              <span className="text-[10px] font-bold text-[#071328] dark:text-white leading-tight">
                Suporte especializado
              </span>
              <span className="text-[8px] text-slate-400 leading-tight">
                Gente de verdade te respondendo.
              </span>
            </div>

          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            2. VERSÃO DESKTOP (EXIBIDA APENAS EM TELAS GRANDES: hidden lg:block)
            Mantida exatamente como estava originalmente
           ══════════════════════════════════════════════════════════════ */}
        <div className="hidden lg:block">
          <div className={
            plans.length === 1
              ? 'max-w-md mx-auto'
              : plans.length === 2
                ? 'grid grid-cols-2 gap-8 max-w-4xl mx-auto items-stretch'
                : 'grid grid-cols-3 gap-8 max-w-6xl mx-auto items-stretch'
          }>
            {plans.map((plan, idx) => {
              const isCenter = plan.highlight || plan.popular;

              const PlanIcon = plan.icon || Crown;

              const iconBg = 'bg-blue-50 text-[#0066ff] dark:bg-blue-950/60 dark:text-blue-400 border border-blue-100 dark:border-blue-900/60';

              const checkColor = 'text-[#0066ff] dark:text-[#38bdf8]';

              const cleanPrice = getDisplayPrice(plan).replace('R$', '').trim();
              const [reais, centavos] = cleanPrice.includes(',') 
                ? cleanPrice.split(',') 
                : [cleanPrice, '00'];

              return (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 25 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.45, delay: idx * 0.1 }}
                  className="h-full flex"
                >
                  <div
                    className={`w-full flex flex-col justify-between rounded-[20px] transition-all duration-300 relative bg-white dark:bg-[#0b1730] p-6 sm:p-8 ${
                      isCenter
                        ? 'border-2 border-[#0066ff] dark:border-[#0066ff] shadow-2xl shadow-blue-500/10 -translate-y-1 lg:-translate-y-2 ring-1 ring-blue-500/20'
                        : 'border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {/* Badge de Destaque no topo do card central (★ MAIS ESCOLHIDO) */}
                    {isCenter && (
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#0066ff] text-white text-[10px] font-black px-4 py-1 uppercase tracking-wider rounded-full shadow-md flex items-center gap-1.5 ">
                        <span>★</span> MAIS ESCOLHIDO
                      </div>
                    )}

                    {/* Topo do Card: Ícone à esquerda + Nome e Descrição à direita */}
                    <div>
                      <div className="flex items-start gap-4 mb-6">
                        <div className={`w-12 h-12 rounded-[12px] flex items-center justify-center shrink-0 ${iconBg}`}>
                          <PlanIcon className="w-6 h-6" />
                        </div>

                        <div className="min-w-0">
                          <h3 className="text-lg sm:text-xl font-black text-[#071328] dark:text-white tracking-tight leading-tight">
                            Plano {plan.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-normal leading-snug mt-0.5">
                            {plan.description}
                          </p>
                        </div>
                      </div>

                      {/* Preço Formatado no Estilo da Referência */}
                      <div className="mb-7 pb-6 border-b border-slate-100 dark:border-slate-800/80">
                        {isFounderPromoPlan(plan) && (
                          <p className="mb-1 text-xs font-semibold text-slate-400 line-through">
                            de R$ 29,90/mês
                          </p>
                        )}
                        <div className="flex items-baseline">
                          <span className="text-base sm:text-lg font-black text-[#071328] dark:text-white mr-1">
                            R$
                          </span>
                          <span className="text-4xl sm:text-5xl font-black text-[#071328] dark:text-white tracking-tight leading-none">
                            {reais}
                          </span>
                          <div className="flex flex-col ml-1">
                            <span className="text-lg font-black text-[#071328] dark:text-white leading-tight">
                              ,{centavos}
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              {plan.period}
                            </span>
                          </div>
                        </div>
                      </div>

                      {isFounderPromoPlan(plan) ? (
                        <p className="-mt-4 mb-6 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          <span className="mr-1.5 inline-block rounded-full bg-amber-400/90 px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-[#06284F]">
                            Turma Fundadora 2027
                          </span>
                          Condição de fundador até 31/01/2027 com o cupom {FOUNDER_PROMO_COUPON} (R$ 10 de desconto em todas as cobranças). + taxa de serviço no checkout (total R$ 20,89)
                        </p>
                      ) : (
                        plan.priceNote && <p className="-mt-4 mb-6 text-[11px] font-medium text-slate-500 dark:text-slate-400">{plan.priceNote}</p>
                      )}
                      {/* Lista de Benefícios com Checkmarks */}
                      <ul className="space-y-3 mb-8">
                        {plan.features.map((feature, fIdx) => (
                          <li key={fIdx} className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 font-medium">
                            <Check className={`w-4 h-4 shrink-0 mt-0.5 ${checkColor}`} />
                            <span className="leading-snug">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Botão de Ação (Mantendo strict rounded-[5px]) */}
                    <div>
                      {renderPlanButton(
                        plan,
                        `w-full h-12 font-bold text-sm tracking-wide transition-all rounded-[5px] flex items-center justify-center gap-2 ${
                          isCenter
                            ? 'bg-[#0066ff] hover:bg-blue-700 text-white shadow-md shadow-blue-500/20'
                            : 'bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 dark:text-blue-300 border border-blue-200/70 dark:border-blue-900'
                        }`,
                        'w-4 h-4'
                      )}
                    </div>

                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

      </div>
    </section>
  );
}

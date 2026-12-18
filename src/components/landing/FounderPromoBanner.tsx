import { ArrowRight, Sparkles } from 'lucide-react';
import { FOUNDER_PROMO_CHECKOUT_URL, isFounderPromoActive } from '@/lib/founderPromo';

/**
 * Tarja fina da Turma Fundadora 2027, exibida acima do header da landing.
 * Some automaticamente após 31/01/2027 (America/Sao_Paulo).
 */
export function FounderPromoBanner() {
  if (!isFounderPromoActive()) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-[#06284F] via-[#0A3D82] to-[#0057DF] text-white">
      <div className="container mx-auto flex items-center justify-center gap-2 px-3 py-2 text-center sm:gap-3 sm:px-6">
        <Sparkles className="hidden h-3.5 w-3.5 shrink-0 text-amber-400 sm:block" aria-hidden="true" />
        <p className="text-[11px] font-semibold leading-snug sm:text-[13px]">
          <span className="font-black uppercase tracking-wide text-amber-300">
            Turma Fundadora 2027
          </span>
          <span className="mx-1.5 text-white/50" aria-hidden="true">—</span>
          Plano Completo por{' '}
          <span className="font-black text-amber-300">R$ 19,90/mês</span>{' '}
          até 31/01
        </p>
        <a
          href={FOUNDER_PROMO_CHECKOUT_URL}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-black text-[#06284F] shadow-sm transition-all hover:bg-amber-300 active:scale-[0.98] sm:px-3.5 sm:text-xs"
        >
          Garantir
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

import { motion } from 'framer-motion';
import { ArrowUpRight, Facebook } from 'lucide-react';

/** Grupo público do Facebook: "Voe Certo | Comunidade ANAC" (entrada livre). */
export const FACEBOOK_GROUP_URL = 'https://www.facebook.com/groups/1889308918774004';

/**
 * Seção curta de comunidade, entre o FAQ e o CTA final da landing.
 * Convite secundário: não compete com a tarja da Turma Fundadora nem com
 * o CTA principal de começar grátis.
 */
export function CommunitySection() {
  return (
    <section id="comunidade" className="bg-white py-12 dark:bg-[#071328] md:py-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-4xl rounded-3xl bg-gradient-to-r from-[#06284F] via-[#0A3D82] to-[#0057DF] px-6 py-10 text-center shadow-xl sm:px-10 md:py-12"
        >
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/15">
            <Facebook className="h-6 w-6 text-amber-300" aria-hidden="true" />
          </div>

          <h2 className="mb-3 text-2xl font-black leading-tight tracking-tight text-white sm:text-3xl md:text-4xl">
            Estudar pra ANAC não precisa ser{' '}
            <span className="text-amber-300">sozinho.</span>
          </h2>

          <p className="mx-auto max-w-2xl text-base font-normal leading-relaxed text-white/80 sm:text-lg">
            Temos um grupo no Facebook pra trocar ideia com quem também está
            estudando pra ANAC — piloto, comissária e mecânico. Tire dúvidas,
            compartilhe sua rotina de estudos e acompanhe as novidades do
            Voe Certo.
          </p>

          <a
            href={FACEBOOK_GROUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-black text-[#06284F] shadow-lg transition-all hover:bg-amber-300 active:scale-[0.98] sm:text-base"
          >
            Faça parte da nossa comunidade
            <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>

          <p className="mt-4 text-xs font-medium text-white/60">
            Grupo público no Facebook · Entrada livre · Abre em nova aba
          </p>
        </motion.div>
      </div>
    </section>
  );
}

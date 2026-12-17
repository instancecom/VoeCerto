import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronRight, Play, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export const HeroSection = () => {
  const { user } = useAuth();
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

  return (
    <section
      id="inicio"
      className="relative bg-white dark:bg-[#071328] overflow-visible"
    >
      {/* Desktop hero */}
      <div className="hidden lg:block w-full">
        <div className="relative w-full">
          <div className="w-full overflow-hidden relative h-[76vh] min-h-[620px] max-h-[720px] flex items-center">
            <img
              src="/images/landing/hero-bg.jpg"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover object-[center_42%] select-none"
              loading="eager"
              decoding="async"
            />

            <div className="absolute inset-0 bg-gradient-to-r from-blue-950/80 via-blue-900/45 to-transparent pointer-events-none" />

            <motion.div
              initial={{ opacity: 0, x: -25 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              className="absolute inset-y-0 left-[7%] z-10 flex w-[86%] max-w-[560px] items-center text-left"
            >
              <div>
                <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-100">
                  Voe Certo · Sua carreira começa aqui
                </p>
                <h1 className="mb-4 text-[clamp(54px,6.1vw,82px)] font-light leading-[0.98] tracking-[-0.035em] text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.5)]">
                  Seu próximo <br />
                  destino é a <br />
                  <span className="block text-[1.08em] font-serif font-bold tracking-[-0.045em] text-[#79c5ff]">
                    aviação.
                  </span>
                </h1>
                <p className="mb-7 max-w-[410px] text-lg font-medium leading-relaxed text-white/95 drop-shadow-[0_1px_6px_rgba(0,0,0,0.4)]">
                  Prepare-se, evolua e decole na carreira que você sonha.
                </p>
                <div className="flex items-center gap-4">
                  <Link
                    to={user ? '/simulados' : '/auth?mode=signup'}
                    className="group inline-flex items-center gap-2 rounded-full bg-[#0868f9] px-[26px] py-3.5 text-sm font-bold text-white shadow-lg transition-all hover:bg-[#0057df] hover:shadow-xl active:scale-[0.98]"
                  >
                    <span>Começar agora</span>
                    <ChevronRight className="h-4 w-4 text-white transition-transform group-hover:translate-x-1" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => setIsVideoModalOpen(true)}
                    className="flex items-center gap-2.5 text-white transition-opacity hover:opacity-80"
                    aria-label="Assistir apresentação"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/20 shadow-lg backdrop-blur-md">
                      <Play className="ml-0.5 h-4 w-4 fill-white text-white" />
                    </span>
                    <span className="text-sm font-medium">Assistir vídeo</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>

          <div className="absolute bottom-4 left-1/2 z-30 -translate-x-1/2">
            <a
              href="#proximo-passo"
              className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/75 transition-colors hover:text-white"
              aria-label="Rolar para próxima seção"
            >
              Role para descobrir ↓
            </a>
          </div>
        </div>
      </div>

      {/* Mobile hero keeps the desktop composition while adapting its scale and spacing. */}
      <div className="block lg:hidden w-full">
        <div className="relative flex h-[calc(100svh-3.5rem)] min-h-[540px] max-h-[760px] w-full items-center overflow-hidden">
          <img
            src="/images/landing/hero-bg.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full select-none object-cover object-[72%_center]"
            loading="eager"
            decoding="async"
          />

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-blue-950/80 via-blue-900/45 to-transparent" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-blue-950/35 via-transparent to-transparent" />

          <motion.div
            initial={{ opacity: 0, x: -25 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="relative z-10 w-full px-6 text-center sm:px-8 md:px-12"
          >
            <div className="mx-auto max-w-[560px]">
              <h1 className="mb-4 text-[clamp(38px,11vw,58px)] font-light leading-[0.98] tracking-[-0.035em] text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.5)]">
                Seu próximo <br />
                destino é a <br />
                <span className="block text-[1.08em] font-serif font-bold tracking-[-0.045em] text-[#79c5ff]">
                  aviação.
                </span>
              </h1>
              <p className="mx-auto mb-6 max-w-[360px] text-base font-medium leading-relaxed text-white/95 drop-shadow-[0_1px_6px_rgba(0,0,0,0.4)] sm:mb-7 sm:text-lg">
                Prepare-se, evolua e decole na carreira que você sonha.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
                <Link
                  to={user ? '/simulados' : '/auth?mode=signup'}
                  className="group inline-flex items-center gap-2 rounded-full bg-[#0868f9] px-5 py-3.5 text-sm font-bold text-white shadow-lg transition-all hover:bg-[#0057df] hover:shadow-xl active:scale-[0.98] sm:px-6"
                >
                  <span>Começar agora</span>
                  <ChevronRight className="h-4 w-4 text-white transition-transform group-hover:translate-x-1" />
                </Link>

                <button
                  type="button"
                  onClick={() => setIsVideoModalOpen(true)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/70 bg-white/20 text-white shadow-lg backdrop-blur-md transition-opacity hover:opacity-80"
                  aria-label="Assistir apresentação"
                >
                  <Play className="ml-0.5 h-4 w-4 fill-white text-white" />
                </button>
              </div>
            </div>
          </motion.div>

          <div className="absolute bottom-4 left-1/2 z-30 -translate-x-1/2">
            <a
              href="#proximo-passo"
              className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/75 transition-colors hover:text-white"
              aria-label="Rolar para próxima seção"
            >
              Role para descobrir ↓
            </a>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          3. MODAL DE VÍDEO / APRESENTAÇÃO DA PLATAFORMA
         ══════════════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {isVideoModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card w-full max-w-2xl rounded-[16px] overflow-hidden shadow-2xl border border-border relative"
            >
              <div className="p-4 flex items-center justify-between border-b border-border">
                <h3 className="font-bold text-base text-foreground">
                  Conheça o Voe Certo
                </h3>
                <button
                  type="button"
                  onClick={() => setIsVideoModalOpen(false)}
                  className="p-1 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Fechar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 text-center space-y-4">
                <div className="aspect-video bg-slate-900 rounded-[12px] flex flex-col items-center justify-center text-white p-6 relative overflow-hidden">
                  <Play className="w-14 h-14 text-sky-400 mb-3 opacity-90" />
                  <p className="text-base font-semibold">Vídeo de Apresentação da Plataforma</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm">
                    Simulados no formato da prova da ANAC, o Mike IA no plano Completo, guias de carreira e selo de honra ao mérito pro LinkedIn.
                  </p>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsVideoModalOpen(false)}
                    className="px-5 py-2.5 rounded-[5px] bg-primary text-white font-semibold text-sm hover:bg-primary/90 transition-colors"
                  >
                    Entendido
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};

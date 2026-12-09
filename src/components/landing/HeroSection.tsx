import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronRight, Play, ChevronDown, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export const HeroSection = () => {
  const { user } = useAuth();
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

  return (
    <section
      id="inicio"
      className="relative bg-white dark:bg-[#071328] pt-20 md:pt-24 pb-8 sm:pb-10 lg:pt-0 lg:pb-0 overflow-visible"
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

      {/* ══════════════════════════════════════════════════════════════
          2. VERSÃO MOBILE (EXIBIDA APENAS EM lg:hidden)
          Card mais esticado verticalmente conforme referência,
          com copy (título e subtítulo) ampliada e botões destacados.
         ══════════════════════════════════════════════════════════════ */}
      <div className="block lg:hidden px-2.5 sm:px-4">
        <div className="relative mx-auto w-full max-w-md">
          
          {/* Card Mobile - Esticado verticalmente */}
          <div className="rounded-[26px] sm:rounded-[32px] overflow-hidden relative shadow-xl h-[76vh] min-h-[580px] sm:min-h-[640px] max-h-[700px] flex flex-col justify-between pt-10 pb-14 px-5 sm:px-7">
            {/* Imagem de Fundo (Banner Mobile) */}
            <img
              src="/images/landing/hero-bg.jpg"
              alt="Voe Certo - Preparação para Carreiras na Aviação"
              className="absolute inset-0 w-full h-full object-cover object-[72%_center] select-none"
              loading="eager"
              decoding="async"
            />

            {/* Gradiente para contraste */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/15 to-black/55 pointer-events-none" />

            {/* Espaçador Superior para o avião aparecer com destaque */}
            <div className="h-6 sm:h-12" />

            {/* Bloco Central de Textos e CTAs (Copy ampliada) */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="relative z-10 text-center max-w-sm mx-auto w-full my-auto"
            >
              <h1 className="mb-3.5 text-[36px] font-light leading-[1.05] tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)] sm:text-[42px]">
                Seu próximo <br />
                destino é a <br />
                <span className="block text-[1.08em] font-serif font-bold tracking-tight text-[#79c5ff]">
                  aviação.
                </span>
              </h1>

              <p className="mx-auto mb-6 max-w-[280px] text-sm font-medium leading-relaxed text-white/95 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)] sm:max-w-xs sm:text-base">
                Prepare-se, evolua e decole na carreira que você sonha.
              </p>

              {/* Botões Centralizados */}
              <div className="flex items-center justify-center gap-3">
                {/* Botão Começar agora */}
                <Link
                  to={user ? '/simulados' : '/auth?mode=signup'}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0868f9] px-7 py-3 text-sm font-bold text-white shadow-lg transition-all hover:bg-[#0057df] active:scale-95 sm:text-base"
                >
                  <span>Começar agora</span>
                  <ChevronRight className="h-4 w-4 text-white" />
                </Link>

                <button
                  type="button"
                  onClick={() => setIsVideoModalOpen(true)}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/70 bg-white/20 text-white shadow-lg backdrop-blur-md transition-opacity hover:opacity-80"
                  aria-label="Assistir apresentação"
                >
                  <Play className="ml-0.5 h-4 w-4 fill-white text-white" />
                </button>
              </div>
            </motion.div>

            {/* Espaçador Inferior para o piloto no mirante */}
            <div className="h-6" />
          </div>

          {/* Pílula Mobile: 50% no banner e 50% na seção abaixo */}
          <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 z-30">
            <a
              href="#proximo-passo"
              className="w-7 h-10 rounded-full border-2 border-white dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md flex items-center justify-center text-[#0066ff] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
              aria-label="Rolar para próxima seção"
            >
              <motion.div
                animate={{ y: [0, 3, 0] }}
                transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
              >
                <ChevronDown className="w-3.5 h-3.5 text-[#0066ff] stroke-[2.5]" />
              </motion.div>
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
                    Simulados oficiais da ANAC, o Mike corrigindo cada questão, guias de carreira e selo pro LinkedIn. Em menos de 2 minutos.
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

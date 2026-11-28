import { useRef, useState, type UIEvent } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight, Plane, UserCheck, Wrench } from 'lucide-react';

interface CareerGuideCard {
  id: string;
  title: string;
  subtitle: string;
  photo: string;
  link: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const CAREER_GUIDES: CareerGuideCard[] = [
  {
    id: 'comissario',
    title: 'Comissário de Bordo',
    subtitle: 'Cuidar de pessoas também é voar.',
    photo: '/images/landing/photo-comissario.png',
    link: '/guia-carreira',
    Icon: UserCheck,
  },
  {
    id: 'piloto',
    title: 'Piloto de Avião',
    subtitle: 'Comandar começa no simulado.',
    photo: '/images/landing/photo-piloto.png',
    link: '/guia-carreira',
    Icon: Plane,
  },
  {
    id: 'mecanico',
    title: 'Mecânico de Aeronaves',
    subtitle: 'Segurança no céu começa no solo.',
    photo: '/images/landing/photo-mecanico.png',
    link: '/guia-carreira',
    Icon: Wrench,
  },
];

export function CareerGuidesSection() {
  const [mobileIndex, setMobileIndex] = useState(0);
  const mobileCardsRef = useRef<Array<HTMLDivElement | null>>([]);

  const scrollToMobileGuide = (index: number) => {
    setMobileIndex(index);
    mobileCardsRef.current[index]?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  };

  const moveMobile = (direction: -1 | 1) => {
    const nextIndex = (mobileIndex + direction + CAREER_GUIDES.length) % CAREER_GUIDES.length;
    scrollToMobileGuide(nextIndex);
  };

  const handleMobileScroll = (event: UIEvent<HTMLDivElement>) => {
    const trackCenter = event.currentTarget.getBoundingClientRect().left + event.currentTarget.clientWidth / 2;
    const nearestIndex = mobileCardsRef.current.reduce((nearest, card, index, cards) => {
      if (!card) return nearest;
      const nearestCard = cards[nearest];
      if (!nearestCard) return index;
      const cardCenter = card.getBoundingClientRect().left + card.offsetWidth / 2;
      const nearestCenter = nearestCard.getBoundingClientRect().left + nearestCard.offsetWidth / 2;
      return Math.abs(cardCenter - trackCenter) < Math.abs(nearestCenter - trackCenter) ? index : nearest;
    }, 0);

    setMobileIndex((current) => current === nearestIndex ? current : nearestIndex);
  };

  return (
    <section 
      id="guias-carreira"
      className="py-14 sm:py-20 md:py-24 bg-white dark:bg-[#071328] relative overflow-hidden"
    >
      {/* Luz ambiente de fundo */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-blue-500/5 dark:bg-blue-400/5 rounded-full blur-3xl pointer-events-none" />

      {/* Trilha azul pontilhada com avião no canto superior direito */}
      <div className="hidden lg:flex items-center absolute top-10 right-10 xl:right-24 pointer-events-none opacity-85">
        <svg width="130" height="60" viewBox="0 0 130 60" fill="none">
          <path 
            d="M 5,50 C 45,50 70,12 115,16" 
            stroke="#0066ff" 
            strokeWidth="2" 
            strokeDasharray="4 4" 
            fill="none" 
          />
        </svg>
        <Plane className="w-5 h-5 text-[#0066ff] fill-[#0066ff] rotate-45 -ml-2 -mt-7" />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* ── CABEÇALHO DA SEÇÃO ── */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-10 sm:mb-14"
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#071328] dark:text-white tracking-tight leading-tight mb-3 sm:mb-4">
            <span className="text-[#071328] dark:text-white block">Carreira na aviação,</span>
            <span className="text-[#1D4ED8] block">sem achismo.</span>
          </h2>

          <p className="text-xs sm:text-base text-slate-500 dark:text-slate-400 font-normal leading-relaxed max-w-xl mx-auto">
            O que cada profissão exige, de verdade — etapas, requisitos e o caminho real até lá.
          </p>
        </motion.div>

        {/* ══════════════════════════════════════════════════════════════
            1. VERSÃO MOBILE (EXIBIDA APENAS EM md:hidden)
            Cards verticais em carrossel horizontal com navegação mantida
           ══════════════════════════════════════════════════════════════ */}
        <div className="block md:hidden">
          <div
            onScroll={handleMobileScroll}
            className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-4 py-3 -mx-4 scrollbar-none"
          >
            {CAREER_GUIDES.map((guide, idx) => {
              const IconComponent = guide.Icon;
              return (
                <motion.div
                  key={guide.id}
                  ref={(element) => { mobileCardsRef.current[idx] = element; }}
                  initial={{ opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  className="w-[165px] sm:w-[180px] shrink-0 snap-center"
                >
                  <Link
                    to={guide.link}
                    className="block overflow-hidden rounded-[18px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0a1b33] shadow-[0_2px_14px_rgba(8,35,74,0.05)]"
                  >
                    <div className="h-[245px] sm:h-[270px] overflow-hidden bg-[#07152b]">
                      <img
                        src={guide.photo}
                        alt={guide.title}
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <div className="flex min-h-[104px] items-start gap-2.5 p-3.5 text-left">
                      <IconComponent className="mt-0.5 h-4 w-4 shrink-0 text-[#0066ff]" />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold leading-snug text-[#071328] dark:text-white">
                          {guide.title}
                        </h3>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                          {guide.subtitle}
                        </p>
                      </div>
                      <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-[#0066ff]" />
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => moveMobile(-1)}
              aria-label="Guia anterior"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/90 bg-white text-slate-700 shadow-sm transition-colors hover:text-[#0066ff] dark:border-slate-700 dark:bg-card dark:text-slate-200"
            >
              <ChevronLeft className="h-4 w-4 stroke-[2.5]" />
            </button>
            {CAREER_GUIDES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => scrollToMobileGuide(idx)}
                aria-label={`Ir para guia ${idx + 1}`}
                className={`transition-all duration-300 rounded-full ${
                  mobileIndex === idx
                    ? 'w-6 h-2 bg-[#0066ff]'
                    : 'w-2 h-2 bg-blue-200 dark:bg-slate-700 hover:bg-blue-300'
                }`}
              />
            ))}
            <button
              type="button"
              onClick={() => moveMobile(1)}
              aria-label="Próximo guia"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/90 bg-white text-slate-700 shadow-sm transition-colors hover:text-[#0066ff] dark:border-slate-700 dark:bg-card dark:text-slate-200"
            >
              <ChevronRight className="h-4 w-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            2. VERSÃO DESKTOP (EXIBIDA EM md:grid)
            Grid com os 3 cards oficiais centralizados perfeitamente
           ══════════════════════════════════════════════════════════════ */}
        <div className="hidden md:grid md:grid-cols-3 items-start gap-6 lg:gap-8 max-w-5xl mx-auto">
          {CAREER_GUIDES.map((guide, idx) => {
            const IconComponent = guide.Icon;
            return (
              <motion.div
                key={guide.id}
                className={idx === 1 ? 'md:mt-12' : ''}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.1 }}
              >
                <Link
                  to={guide.link}
                  className="block overflow-hidden rounded-[20px] group border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0a1b33] shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all duration-300"
                >
                  <div className={`overflow-hidden bg-[#07152b] ${idx === 1 ? 'h-[340px] lg:h-[390px]' : 'h-[300px] lg:h-[350px]'}`}>
                    <img
                      src={guide.photo}
                      alt={guide.title}
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-5 lg:p-6 text-left">
                    <div className="mb-2 flex items-center justify-between">
                      <IconComponent className="h-5 w-5 lg:h-6 lg:w-6 text-[#0066ff]" />
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0066ff]/10 text-[#0066ff] transition-all group-hover:bg-[#0066ff] group-hover:text-white">
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </div>
                    <h3 className="text-base lg:text-lg font-bold text-[#071328] dark:text-white tracking-tight leading-snug">
                      {guide.title}
                    </h3>
                    <p className="mt-1.5 text-xs lg:text-sm text-slate-600 dark:text-slate-300 font-normal leading-relaxed">
                      {guide.subtitle}
                    </p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
}

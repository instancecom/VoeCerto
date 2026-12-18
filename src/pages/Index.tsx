import { PageTransition } from '@/components/PageTransition';
import { Header } from '@/components/Header';
import { FounderPromoBanner } from '@/components/landing/FounderPromoBanner';
import { Footer } from '@/components/Footer';
import { HeroSection } from '@/components/landing/HeroSection';
import { NextStepSection } from '@/components/landing/NextStepSection';
import { FeaturesTicker } from '@/components/landing/FeaturesTicker';

import { ExamModesSection } from '@/components/landing/ExamModesSection';
import { DashboardPreviewSection } from '@/components/landing/DashboardPreviewSection';
import { MikeAssistantSection } from '@/components/landing/MikeAssistantSection';
import { CareerGuidesSection } from '@/components/landing/CareerGuidesSection';
import { InsigniasSection } from '@/components/landing/InsigniasSection';



import { PricingCards } from '@/components/landing/PricingCards';
import { FAQSection } from '@/components/landing/FAQSection';
import { CommunitySection } from '@/components/landing/CommunitySection';
import { CTASection } from '@/components/landing/CTASection';
import { Crown, Plane } from 'lucide-react';

const PLANS = [
  {
    id: 'free',
    name: 'Gratuito',
    price: 'R$ 0,00',
    period: '/mês',
    icon: Plane,
    description: 'Comece de graça, com funções limitadas e sem cartão de crédito.',
    features: [
      'Modo Livre sem Mike IA',
      'Modo Banca: 1 simulado por dia (tolerância só saindo em até 2 minutos e com menos de 3 questões respondidas)',
      'Progresso resumido (média geral e total de questões)',
      'Insígnias até Bronze',
      'Guias de carreira da aviação',
      '1 currículo modelo ATS com IA',
    ],
    highlight: false,
    popular: false,
    checkoutLink: '/auth?mode=signup',
    ctaLabel: 'Começar grátis',
  },
  {
    id: 'completo',
    name: 'Completo',
    price: 'R$ 29,90',
    period: '/mês',
    icon: Crown,
    description: 'Muito mais recursos pra estudar com foco — com os limites de cada ferramenta citados aqui.',
    features: [
      'Modo Livre com Mike IA',
      'Modo Banca ilimitado, no formato da prova da ANAC',
      'Modo Bloco',
      'Mike IA no simulado (até 10 msgs/questão e 80/dia)',
      'Diagnóstico de Desempenho com Mike (após 3 simulados concluídos e 7 dias de cadastro)',
      'Progresso completo e histórico',
      'Insígnias em todas as raridades, até Platina',
      'Selo único de honra ao mérito por ter passado na ANAC, compartilhável e verificável no LinkedIn',
      'Currículos modelo ATS ilimitados + revisões com IA',
      'Guias de carreira da aviação',
    ],
    highlight: true,
    popular: true,
    priceNote: '+ taxa de serviço no checkout (total R$ 30,89)',
    checkoutLink: '/premium?plan=completo',
    ctaLabel: 'Assinar agora',
  },
];

export default function Index() {
  return (
    <PageTransition>
      <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
        {/* Structured Data for SEO */}
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'EducationalOrganization',
            name: 'Voe Certo',
            url: 'https://www.voecerto.com.br',
            logo: 'https://www.voecerto.com.br/favicon-64.png',
            description: 'Plataforma de preparação para provas de certificação aeronáutica — simulados com questões baseadas nos padrões reais da ANAC, Mike IA no plano Completo e guias de carreira.',
            address: {
              '@type': 'PostalAddress',
              addressCountry: 'BR'
            },
            contactPoint: {
              '@type': 'ContactPoint',
              contactType: 'customer service',
              email: 'contato@voecerto.com.br'
            },
            sameAs: [
              'https://www.youtube.com/@voecerto_simulados',
              'https://www.instagram.com/voecerto_simulados/',
              'https://www.tiktok.com/@voecerto_simulados'
            ],
          })}
        </script>

        {/* 1. Header (com a tarja da Turma Fundadora 2027 acima, até 31/01/2027) */}
        <Header topBanner={<FounderPromoBanner />} />

        {/* 2. Hero Section */}
        <HeroSection />

        {/* 2.1 Tarja Animada de Recursos (Ticker) */}
        <NextStepSection />

        {/* Tarja de Recursos Animada */}
        <FeaturesTicker />

        {/* 3. Modos de Simulado */}
        
        <ExamModesSection />
        <DashboardPreviewSection />

        {/* 4. Assistente Mike */}
        <MikeAssistantSection />

        {/* 4.1 Insígnias de Progresso */}
        <InsigniasSection />

        {/* 4.2 Guias de Carreira */}
        <CareerGuidesSection />


        

        
        

        
        

        {/* 8. Planos & Preços */}
        <PricingCards plans={PLANS} />

        {/* 9. Perguntas Frequentes (FAQ) */}
        <FAQSection />

        {/* 10. Comunidade (grupo do Facebook) */}
        <CommunitySection />

        {/* 11. CTA Final */}
        <CTASection />

        {/* 12. Footer */}
        <Footer />
      </div>
    </PageTransition>
  );
}

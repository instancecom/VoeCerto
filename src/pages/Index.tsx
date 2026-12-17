import { PageTransition } from '@/components/PageTransition';
import { Header } from '@/components/Header';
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
import { CTASection } from '@/components/landing/CTASection';
import { Crown, Plane } from 'lucide-react';

const PLANS = [
  {
    id: 'free',
    name: 'Gratuito',
    price: 'R$ 0,00',
    period: '/mês',
    icon: Plane,
    description: 'Pra testar de verdade, sem cartão de crédito.',
    features: [
      'Modo Livre sem IA',
      'Modo Banca limitado a 1 simulado por dia',
      'Progresso resumido (média geral e total de questões)',
      'Conquistas até o nível Bronze',
      'Guia de Carreiras da aviação',
      '1 currículo com IA (modelo básico)',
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
    description: 'Tudo liberado. Sem limite pra estudar o quanto quiser.',
    features: [
      'Modo Livre com IA',
      'Modo Banca oficial ANAC ilimitado',
      'Modo Bloco liberado',
      'Chat IA com Mike (10 msgs/questão, até 80/dia)',
      'Diagnóstico de Desempenho com Mike',
      'Progresso completo e histórico',
      'Conquistas até o nível Platina',
      'Selo "Aprovado ANAC" (LinkedIn)',
      'Currículos com IA ilimitados, modelos premium e revisões com IA',
    ],
    highlight: true,
    popular: true,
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
            description: 'Plataforma de preparação para provas de certificação aeronáutica ANAC — simulados, mentoria de IA e guias de carreira.',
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

        {/* 1. Header */}
        <Header />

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

        {/* 10. CTA Final */}
        <CTASection />

        {/* 11. Footer */}
        <Footer />
      </div>
    </PageTransition>
  );
}

import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { FileText, ShieldAlert, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />

      <main className="flex-1 pt-24 pb-16">
        <div className="container mx-auto px-4 max-w-4xl space-y-8">
          
          {/* Header */}
          <div className="space-y-4 text-center md:text-left border-b border-border pb-6">
            <Button variant="ghost" size="sm" asChild className="mb-2">
              <Link to="/">
                <ArrowLeft className="w-4 h-4 mr-2" /> Voltar ao Início
              </Link>
            </Button>
            <div className="flex items-center justify-center md:justify-start gap-3">
              <div className="p-3 bg-primary/10 rounded-[10px] text-accent">
                <FileText className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Termos e Condições de Uso</h1>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Regras e diretrizes para utilização da plataforma Voe Certo
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground font-mono pt-1">
              Última atualização: 17/12/2026
            </p>
          </div>

          {/* Conteúdo */}
          <div className="space-y-8 text-sm sm:text-base leading-relaxed text-muted-foreground">

            <section className="bg-card rounded-[10px] border border-border p-6 space-y-3">
              <h2 className="text-foreground font-bold text-lg">1. Aceitação dos Termos</h2>
              <p>
                Ao criar uma conta ou navegar no <strong>Voe Certo</strong>, você concorda expressamente com os presentes Termos de Uso e com nossa{' '}
                <Link to="/privacidade" className="text-foreground font-semibold underline underline-offset-2">
                  Política de Privacidade
                </Link>
                . Caso não concorde com qualquer uma das disposições, você não deverá utilizar os serviços oferecidos.
              </p>
            </section>

            <section className="bg-card rounded-[10px] border border-border p-6 space-y-3">
              <h2 className="text-foreground font-bold text-lg">2. Descrição dos Serviços</h2>
              <p>
                O Voe Certo é uma plataforma tecnológica e educacional independente que oferece simulados, guias de carreira na aviação, Currículo IA e o Mike IA, assistente de inteligência artificial que explica as questões.
              </p>
              <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-[8px] flex items-start gap-3 text-amber-600 dark:text-amber-400 text-xs sm:text-sm">
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                <p>
                  <strong>Aviso Importante:</strong> O Voe Certo não é afiliado, associado ou patrocinado pela Agência Nacional de Aviação Civil (ANAC). Nossas questões são baseadas nos padrões reais da ANAC, para fins de treino e preparação.
                </p>
              </div>
            </section>

            <section className="bg-card rounded-[10px] border border-border p-6 space-y-3">
              <h2 className="text-foreground font-bold text-lg">3. Planos e Limites</h2>
              <p><strong className="text-foreground">Plano Gratuito</strong> — sem custo, inclui:</p>
              <ul className="list-disc pl-5 space-y-2">
                <li>Simulados e guias de carreira;</li>
                <li>Modo Banca: 1 simulado por dia;</li>
                <li>Currículo IA (ATS): 1 currículo;</li>
                <li>Insígnias até o nível Bronze.</li>
              </ul>
              <p><strong className="text-foreground">Plano Completo</strong> — assinatura mensal (ver seção 4), desbloqueia:</p>
              <ul className="list-disc pl-5 space-y-2">
                <li>Modo Banca ilimitado;</li>
                <li>Currículos IA (ATS) ilimitados, com revisões por IA;</li>
                <li>Mike IA, exclusivo do Completo, com teto de 10 mensagens por questão e 80 mensagens por dia;</li>
                <li>Diagnóstico de desempenho, liberado a partir de 3 simulados concluídos e 7 dias de conta;</li>
                <li>Progresso completo;</li>
                <li>Insígnias acima de Bronze e o Selo de honra ao mérito para o LinkedIn.</li>
              </ul>
            </section>

            <section className="bg-card rounded-[10px] border border-border p-6 space-y-3">
              <h2 className="text-foreground font-bold text-lg">4. Preço, Renovação e Cancelamento</h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>O plano Completo custa <strong className="text-foreground">R$ 29,90 por mês</strong>.</li>
                <li>A assinatura é <strong className="text-foreground">renovada mensalmente</strong>, de forma automática, até que você a cancele.</li>
                <li>Ao cancelar, a renovação é encerrada e você não é cobrado novamente. <strong className="text-foreground">O acesso ao plano Completo permanece ativo até o fim dos dias restantes do período já pago</strong>; encerrado esse período, sua conta volta ao plano Gratuito.</li>
              </ul>
            </section>

            <section className="bg-card rounded-[10px] border border-border p-6 space-y-3">
              <h2 className="text-foreground font-bold text-lg">5. Contas e Uso</h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>Você é responsável por manter a confidencialidade da sua senha e conta.</li>
                <li>É vedado o compartilhamento de credenciais de acesso com terceiros.</li>
              </ul>
            </section>

            <section className="bg-card rounded-[10px] border border-border p-6 space-y-3">
              <h2 className="text-foreground font-bold text-lg">6. Propriedade Intelectual</h2>
              <p>
                Todo o conteúdo da plataforma, incluindo código-fonte, marcas, logotipos, layout visual e inteligência das questões, é de propriedade exclusiva do Voe Certo, protegido pela legislação brasileira de propriedade intelectual.
              </p>
            </section>

            <section className="bg-card rounded-[10px] border border-border p-6 space-y-3">
              <h2 className="text-foreground font-bold text-lg">7. Contato</h2>
              <p>
                Em caso de dúvidas sobre estes termos, entre em contato através do e-mail: <strong className="text-foreground">contato@voecerto.com.br</strong>.
              </p>
            </section>

          </div>

        </div>
      </main>

      <Footer />
    </div>
  );
}

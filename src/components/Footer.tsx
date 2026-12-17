import { Link } from 'react-router-dom';
import { Instagram, Plane, Youtube } from 'lucide-react';
import { useBranding } from '@/contexts/BrandingContext';

export function Footer() {
  const { settings: branding } = useBranding();

  const getDriveImageUrl = (url: string | null): string | null => {
    if (!url) return null;
    if (url.includes('lh3.googleusercontent.com')) return url;
    const ucMatch = url.match(/drive\.google\.com\/uc\?export=view&id=([^&]+)/);
    if (ucMatch) return `https://lh3.googleusercontent.com/d/${ucMatch[1]}`;
    const fileMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
    if (fileMatch) return `https://lh3.googleusercontent.com/d/${fileMatch[1]}`;
    return url;
  };

  return (
    <footer className="w-full bg-slate-50/80 dark:bg-[#071328] border-t border-slate-200/70 dark:border-slate-800/80 text-foreground transition-colors">
      {/* ── PARTE SUPERIOR (CONTEÚDO PRINCIPAL EM 3 COLUNAS) ── */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-10 md:gap-6 lg:gap-12 max-w-5xl mx-auto">
          
          {/* 1. COLUNA ESQUERDA: LOGO + SLOGAN */}
          <div className="flex-1 flex flex-col items-center md:items-start text-center md:text-left">
            <Link to="/" className="inline-flex items-center gap-2 mb-4 group select-none">
              {branding.logo_url ? (
                <img
                  src={getDriveImageUrl(branding.logo_url) || ''}
                  alt={branding.site_name}
                  className="h-10 md:h-11 w-auto object-contain transition-transform group-hover:scale-105"
                />
              ) : (
                <>
                  <div className="w-10 h-10 rounded-[10px] bg-blue-600 flex items-center justify-center text-white shadow-sm">
                    <Plane className="w-6 h-6 -rotate-45" />
                  </div>
                  <span className="text-2xl font-black tracking-tight text-[#071328] dark:text-white">
                    {branding.site_name}
                  </span>
                </>
              )}
            </Link>

            <p className="text-sm text-slate-500 dark:text-slate-400 font-normal leading-relaxed max-w-xs">
              Seu futuro na aviação começa com a orientação certa.
            </p>
          </div>

          {/* DIVISOR VERTICAL 1 (DESKTOP) */}
          <div className="hidden md:block w-px h-28 bg-slate-200 dark:bg-slate-800 self-center" />

          {/* DIVISOR HORIZONTAL (MOBILE) */}
          <div className="w-full h-px bg-slate-200/70 dark:bg-slate-800 md:hidden" />

          {/* 2. COLUNA CENTRAL: LINKS ÚTEIS */}
          <div className="flex-1 flex flex-col items-center md:items-start text-center md:text-left md:pl-4 lg:pl-8">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-4 sm:mb-5">
              LINKS ÚTEIS
            </h4>

            <ul className="space-y-2.5 sm:space-y-3 text-sm font-semibold text-[#071328] dark:text-slate-200">
              <li>
                <Link
                  to="/guia-carreira"
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  Guias de Carreira
                </Link>
              </li>
              <li>
                <a
                  href="/#planos"
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  Planos de Assinatura
                </a>
              </li>
              <li>
                <a
                  href="/#faq"
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  Perguntas Frequentes
                </a>
              </li>
              <li>
                <Link
                  to="/termos"
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  Termos de Uso
                </Link>
              </li>
              <li>
                <Link
                  to="/privacidade"
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  Política de Privacidade
                </Link>
              </li>
              <li>
                <a
                  href="mailto:contato@voecerto.com.br"
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  Fale Conosco
                </a>
              </li>
            </ul>
          </div>

          {/* DIVISOR VERTICAL 2 (DESKTOP) */}
          <div className="hidden md:block w-px h-28 bg-slate-200 dark:bg-slate-800 self-center" />

          {/* DIVISOR HORIZONTAL (MOBILE) */}
          <div className="w-full h-px bg-slate-200/70 dark:bg-slate-800 md:hidden" />

          {/* 3. COLUNA DIREITA: REDES SOCIAIS (NOS SIGA) */}
          <div className="flex-1 flex flex-col items-center md:items-start text-center md:text-left md:pl-4 lg:pl-8">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-4 sm:mb-5">
              NOS SIGA
            </h4>

            {/* Ícones de redes sociais */}
            <div className="flex items-center gap-3">
              {/* YouTube */}
              <a
                href="https://www.youtube.com/@voecerto_simulados"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Canal do YouTube do Voe Certo"
                className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 hover:text-[#1D4ED8] dark:hover:text-blue-400 transition-colors shadow-xs"
              >
                <Youtube className="w-5 h-5" />
              </a>

              {/* TikTok */}
              <a
                href="https://www.tiktok.com/@voecerto_simulados"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Perfil do TikTok do Voe Certo"
                className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 hover:text-[#1D4ED8] dark:hover:text-blue-400 transition-colors shadow-xs"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path transform="translate(4 3) scale(0.75)" d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 2.89 3.5 2.76 1.48-.03 2.77-.99 3.16-2.42.17-.58.2-1.19.19-1.79V.02h-.03z" />
                </svg>
              </a>

              {/* Instagram */}
              <a
                href="https://www.instagram.com/voecerto_simulados/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Perfil do Instagram do Voe Certo"
                className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 hover:text-[#1D4ED8] dark:hover:text-blue-400 transition-colors shadow-xs"
              >
                <Instagram className="w-5 h-5" />
              </a>
            </div>
          </div>

        </div>
      </div>

      {/* ── SUB-RODAPÉ (FAIXA AZUL ESCURA INFERIOR) ── */}
      <div className="w-full bg-[#0c2340] dark:bg-[#071528] py-5 px-4 text-center">
        <p className="text-xs sm:text-sm text-white/90 font-normal tracking-wide">
          &copy; 2026 Voe Certo by Instance. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  );
}

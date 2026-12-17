import { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plane, Mail, Lock, User, Eye, EyeOff, ArrowLeft, ShieldCheck, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useBranding } from '@/contexts/BrandingContext';
import { isSafeRedirectPath } from '@/lib/checkout';
import { useAuth } from '@/contexts/AuthContext';

const getDriveImageUrl = (url: string | null): string | null => {
  if (!url) return null;
  if (url.includes('lh3.googleusercontent.com')) return url;
  const ucMatch = url.match(/drive\.google\.com\/uc\?export=view&id=([^&]+)/);
  if (ucMatch) return `https://lh3.googleusercontent.com/d/${ucMatch[1]}`;
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (fileMatch) return `https://lh3.googleusercontent.com/d/${fileMatch[1]}`;
  return url;
};

const getAuthErrorDetails = (error: unknown) => {
  if (typeof error !== 'object' || error === null) {
    return { message: '', status: undefined };
  }

  // Supabase Auth errors can have the message nested under error.message or error.error_description
  const rawMessage = 'message' in error && typeof (error as { message?: unknown }).message === 'string'
    ? (error as { message: string }).message
    : '';

  // Some Supabase errors expose the message under error_description or error.error_description
  const errorDescription = 'error_description' in error && typeof (error as { error_description?: unknown }).error_description === 'string'
    ? (error as { error_description: string }).error_description
    : '';

  return {
    message: rawMessage || errorDescription,
    status: 'status' in error && typeof (error as { status?: unknown }).status === 'number'
      ? (error as { status: number }).status
      : undefined,
  };
};

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [resendTimer, setResendTimer] = useState<ReturnType<typeof setInterval> | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { settings: branding } = useBranding();
  const { user, isLoading: isAuthLoading } = useAuth();

  const rawRedirect = new URLSearchParams(location.search).get('redirect');
  const redirectTarget = isSafeRedirectPath(rawRedirect) ? rawRedirect : '/meu-progresso';
  const isCheckoutRedirect = redirectTarget.includes('/premium') && redirectTarget.includes('autoCheckout=true');

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      toast({
        variant: 'destructive',
        title: 'Informe seu e-mail',
        description: 'Digite seu e-mail para receber o link de redefinição.',
      });
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/redefinir-senha`,
      });

      if (error) throw error;

      toast({
        title: 'Confira seu e-mail',
        description: 'Se houver uma conta com esse endereço, enviaremos um link para redefinir sua senha.',
      });
    } catch (error: unknown) {
      console.error('Password reset request error:', error);
      const { message } = getAuthErrorDetails(error);
      toast({
        variant: 'destructive',
        title: 'Não foi possível enviar o link',
        description: message || 'Tente novamente em alguns instantes.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const mode = params.get('mode');
    if (mode === 'signup') {
      setIsLogin(false);
    } else if (mode === 'login') {
      setIsLogin(true);
    }
  }, [location]);

  // Já logado não fica preso na tela de login: vai pro destino (dashboard
  // por padrão, ou o redirect de volta/checkout quando informado).
  useEffect(() => {
    if (!isAuthLoading && user) {
      navigate(redirectTarget, { replace: true });
    }
  }, [isAuthLoading, user, navigate, redirectTarget]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        // Enviar email de boas-vindas apenas no primeiro login após confirmação
        try {
          const { data: { user } } = await supabase.auth.getUser();
          const userId = user?.id;

          if (userId) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('welcome_email_sent')
              .eq('user_id', userId)
              .maybeSingle();

            if (profile?.welcome_email_sent !== true) {
              await supabase.functions.invoke('send-email', {
                body: {
                  action: 'welcome',
                  email,
                  name: fullName || 'Tripulante',
                },
              });

              await supabase
                .from('profiles')
                .update({ welcome_email_sent: true })
                .eq('user_id', userId);
            }
          }
        } catch (welcomeErr) {
          console.warn('Falha não-bloqueante ao enviar email de boas-vindas:', welcomeErr);
        }

        toast({
          title: 'Bem-vindo de volta!',
          description: isCheckoutRedirect
            ? 'Login realizado! Preparando seu checkout...'
            : 'Login realizado com sucesso.',
        });
        navigate(redirectTarget);
      } else {
        if (password !== confirmPassword) {
          toast({
            variant: 'destructive',
            title: 'Senhas não coincidem',
            description: 'A senha e a confirmação de senha devem ser iguais.',
          });
          setIsLoading(false);
          return;
        }

        const redirectUrl = `${window.location.origin}${redirectTarget}`;

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: redirectUrl,
            data: {
              full_name: fullName,
            },
          },
        });

        if (error) throw error;

        if (!data.session) {
          setShowEmailModal(true);
          setResendCountdown(60);
          if (resendTimer) clearInterval(resendTimer);
          setResendTimer(
            setInterval(() => {
              setResendCountdown((prev) => {
                if (prev <= 1) {
                  clearInterval(resendTimer!);
                  setResendTimer(null);
                  return 0;
                }
                return prev - 1;
              });
            }, 1000)
          );
        } else {
          toast({
            title: 'Conta criada!',
            description: isCheckoutRedirect
              ? 'Conta criada! Redirecionando para o checkout...'
              : 'Sua conta foi criada com sucesso. Você já pode começar!',
          });
          navigate(redirectTarget);
        }
      }
    } catch (error: unknown) {
      console.error('Auth error:', error);
      console.error('Auth error raw:', JSON.stringify(error, null, 2));
      const { message, status } = getAuthErrorDetails(error);
      let errorMessage = 'Ocorreu um erro. Tente novamente.';

      if (message.includes('Invalid login credentials')) {
        errorMessage = 'Email ou senha incorretos.';
      } else if (message.includes('User already registered')) {
        errorMessage = 'Este email já está cadastrado. Faça login para continuar.';
        setIsLogin(true);
      } else if (message.includes('email_not_confirmed') || message.includes('Email not confirmed')) {
        errorMessage = 'Confirme seu email antes de fazer login. Verifique sua caixa de entrada (e spam).';
        setShowEmailModal(true);
        setResendCountdown(60);
        if (resendTimer) clearInterval(resendTimer);
        setResendTimer(
          setInterval(() => {
            setResendCountdown((prev) => {
              if (prev <= 1) {
                clearInterval(resendTimer!);
                setResendTimer(null);
                return 0;
              }
              return prev - 1;
            });
          }, 1000)
        );
      } else if (message.includes('Password should be')) {
        errorMessage = 'A senha deve ter pelo menos 6 caracteres.';
      } else if (message.includes('rate limit') || status === 429) {
        errorMessage = 'Muitas tentativas. Aguarde um pouco antes de tentar novamente.';
      }

      toast({
        variant: 'destructive',
        title: 'Erro',
        description: errorMessage,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendEmail = async () => {
    if (!email.trim()) return;

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: `${window.location.origin}${redirectTarget}`,
        },
      });

      if (error) throw error;

      setResendCountdown(60);
      if (resendTimer) clearInterval(resendTimer);
      setResendTimer(
        setInterval(() => {
          setResendCountdown((prev) => {
            if (prev <= 1) {
              clearInterval(resendTimer!);
              setResendTimer(null);
              return 0;
            }
            return prev - 1;
          });
        }, 1000)
      );

      toast({
        title: 'Email reenviado',
        description: 'Verifique sua caixa de entrada e spam.',
      });
    } catch (error: unknown) {
      console.error('Resend error:', error);
      const { message } = getAuthErrorDetails(error);
      toast({
        variant: 'destructive',
        title: 'Erro ao reenviar',
        description: message || 'Tente novamente em alguns instantes.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col lg:flex-row">
      {/* Left Side - Form */}
      <div className="flex-1 flex flex-col justify-center items-center px-4 py-8 sm:px-6 md:px-8 lg:px-12 bg-card/10 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-[420px] my-auto p-6 sm:p-8 bg-card border border-border rounded-[8px] shadow-sm"
        >
          <div className="flex items-center justify-between mb-6">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-primary transition-colors text-[11px] uppercase font-bold tracking-wider"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar ao início
            </Link>

            <div className="flex items-center gap-2">
              {branding.logo_url ? (
                <img
                  src={getDriveImageUrl(branding.logo_url) || ''}
                  alt={branding.site_name}
                  className="h-7 w-auto object-contain"
                />
              ) : (
                <div className="p-1.5 bg-primary/5 rounded-[5px]">
                  <Plane className="w-4 h-4 text-primary" />
                </div>
              )}
            </div>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-black text-foreground mb-1.5 tracking-tight">
              {isLogin ? 'Bem-vindo de volta!' : 'Crie sua conta'}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground font-medium leading-relaxed">
              {isLogin
                ? 'Entre para continuar seu treinamento técnico'
                : 'Comece sua jornada para a aprovação padrão ANAC'}
            </p>
            {isCheckoutRedirect && (
              <div className="mt-3 rounded-[6px] border border-primary/20 bg-primary/5 px-3 py-2 text-xs font-medium text-primary">
                {isLogin
                  ? 'Entre na sua conta para prosseguir direto ao checkout do Plano Completo.'
                  : 'Crie sua conta para seguir automaticamente para o checkout do Plano Completo.'}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-1.5">
                <Label htmlFor="fullName" className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Nome completo</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="fullName"
                    type="text"
                    placeholder="Nome e Sobrenome"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pl-9 h-10 sm:h-11 rounded-[6px] border-border/60 font-medium text-sm"
                    required={!isLogin}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Endereço de Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="seu@profissional.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 h-10 sm:h-11 rounded-[6px] border-border/60 font-medium text-sm"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Senha de Acesso</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 pr-10 h-10 sm:h-11 rounded-[6px] border-border/60 font-medium text-sm"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors p-1"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {!isLogin && (
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword" className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Confirmar Senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Confirme sua senha"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pl-9 pr-10 h-10 sm:h-11 rounded-[6px] border-border/60 font-medium text-sm"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors p-1"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {isLogin && (
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={isLoading}
                  className="text-xs font-semibold text-primary hover:underline disabled:opacity-50"
                >
                  Esqueci minha senha
                </button>
              </div>
            )}

            <Button
              type="submit"
              variant="hero"
              size="lg"
              className="w-full h-11 sm:h-12 rounded-[6px] font-bold text-sm shadow-md mt-2"
              style={{ backgroundColor: '#2563EB', borderColor: '#2563EB' }}
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isLogin ? (
                'Fazer Login'
              ) : (
                'Criar minha conta'
              )}
            </Button>
          </form>

          {/* Email Confirmation Modal */}
          {showEmailModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setShowEmailModal(false)}>
              <div className="bg-card border border-border rounded-[8px] p-6 sm:p-8 w-full max-w-md shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-bold text-foreground">Verifique seu email</h3>
                  <button
                    onClick={() => setShowEmailModal(false)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    ✕
                  </button>
                </div>
                <p className="text-muted-foreground mb-6">
                  Enviamos um link de confirmação para o seu email. Confirme para acessar sua conta.
                </p>
                <button
                  onClick={handleResendEmail}
                  disabled={resendCountdown > 0 || isLoading}
                  className="w-full py-3 px-4 rounded-[6px] font-bold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: resendCountdown > 0 ? '#E5E7EB' : '#2563EB',
                    color: resendCountdown > 0 ? '#9CA3AF' : '#FFFFFF',
                    borderColor: resendCountdown > 0 ? '#E5E7EB' : '#2563EB',
                  }}
                >
                  {resendCountdown > 0 ? `Reenviar email (${resendCountdown}s)` : 'Reenviar email'}
                </button>
              </div>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-border/60 text-center">
            <p className="text-xs sm:text-sm text-muted-foreground font-medium">
              {isLogin ? 'Novo por aqui?' : 'Já possui registro?'}
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="ml-2 text-primary font-bold hover:underline"
              >
                {isLogin ? 'Cadastrar-se agora' : 'Acesse sua conta'}
              </button>
            </p>
          </div>

        </motion.div>
      </div>

      {/* Right Side - Image/Branding */}
      <div
        className="hidden lg:flex flex-1 items-center justify-center p-12 overflow-hidden relative"
        style={{ background: 'var(--gradient-hero)' }}
      >
        <div className="absolute inset-0 opacity-10 blur-3xl pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent rounded-full" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-primary rounded-full" />
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="text-center text-primary-foreground max-w-lg relative z-10"
        >
          <motion.div
            animate={{
              y: [-15, 15, -15],
            }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            className="mb-10"
          >
            {branding.logo_url ? (
              <img
                src={getDriveImageUrl(branding.logo_url) || ''}
                alt={branding.site_name}
                className="h-36 w-auto object-contain mx-auto drop-shadow-2xl"
              />
            ) : (
              <Plane className="w-32 h-32 mx-auto text-accent opacity-50" />
            )}
          </motion.div>

          <h2 className="text-4xl md:text-5xl font-black mb-6 tracking-tight">
            Metodologia que gera Aprovação
          </h2>
          <p className="text-primary-foreground/70 text-lg font-medium leading-relaxed mb-12">
            Nossos algoritmos analisam sua performance em tempo real,
            garantindo que você estude o que realmente importa para a prova da ANAC.
          </p>

          <div className="grid grid-cols-3 gap-6">
            <div className="p-6 rounded-[5px] bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="text-3xl font-black text-accent mb-1">3.292</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-primary-foreground/40">Questões</div>
            </div>
            <div className="p-6 rounded-[5px] bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="text-3xl font-black text-accent mb-1">3</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-primary-foreground/40">Profissões</div>
            </div>
            <div className="p-6 rounded-[5px] bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="text-3xl font-black text-accent mb-1">24/7</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-primary-foreground/40">Acesso</div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  Settings,
  BarChart3,
  ArrowLeft,
  Shield,
  Loader2,
  Users,
  FileQuestion,
  Briefcase,
  Layers,
  TrendingUp,
  Map,
  Award,
  BookOpen,
  ImageIcon,
  Tag,
  Plug,
  Menu,
  Search,
  Bell,
  Calendar,
  MoreHorizontal,
  LayoutDashboard,
  Activity,
  Palette,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ProfessionsManager } from '@/components/admin/ProfessionsManager';
import { BlocksManager } from '@/components/admin/BlocksManager';
import { BlockQuestionsManager } from '@/components/admin/BlockQuestionsManager';
import { CareerGuidesManager } from '@/components/admin/CareerGuidesManager';
import { VerificationsManager } from '@/components/admin/VerificationsManager';
import { MicrocoursesManager } from '@/components/admin/MicrocoursesManager';
import { InsigniasModelManager } from '@/components/admin/InsigniasModelManager';
import { AdminStatsManager } from '@/components/admin/AdminStatsManager';
import { PlansAndCouponsManager } from '@/components/admin/PlansAndCouponsManager';
import { ConnectionsManager } from '@/components/admin/ConnectionsManager';
import { BrandingManager } from '@/components/admin/BrandingManager';
import { FeaturesManager } from '@/components/admin/FeaturesManager';
import { StrategicTestersManager } from '@/components/admin/StrategicTestersManager';
import { useQuery } from '@tanstack/react-query';

type AdminTab =
  | 'content'
  | 'microcourses'
  | 'guia'
  | 'insignias-models'
  | 'verifications'
  | 'stats'
  | 'plans'
  | 'connections'
  | 'branding'
  | 'recursos'
  | 'testers';

const SIDEBAR_ITEMS: { value: AdminTab; label: string; icon: React.ElementType }[] = [
  { value: 'content', label: 'Profissões & Blocos', icon: Briefcase },
  { value: 'recursos', label: 'Recursos', icon: Activity },
  { value: 'microcourses', label: 'Microcursos', icon: BookOpen },
  { value: 'guia', label: 'Guia de Carreira', icon: Map },
  { value: 'insignias-models', label: 'Modelos PNG', icon: ImageIcon },
  { value: 'verifications', label: 'Verificações', icon: Award },
  { value: 'stats', label: 'Estatísticas', icon: BarChart3 },
  { value: 'plans', label: 'Planos & Cupons', icon: Tag },
  { value: 'connections', label: 'Conexões', icon: Plug },
  { value: 'branding', label: 'Branding', icon: Palette },
  { value: 'testers', label: 'Testers Estratégicos', icon: Users },
];

export default function AdminLayout() {
  const { user, isAdmin, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('content');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isMobile = useIsMobile();
  const [view, setView] = useState<'professions' | 'blocks' | 'questions'>('professions');
  const [selectedProfessionId, setSelectedProfessionId] = useState<string>('');
  const [selectedProfessionName, setSelectedProfessionName] = useState<string>('');
  const [selectedBlockId, setSelectedBlockId] = useState<string>('');
  const [selectedBlockName, setSelectedBlockName] = useState<string>('');

  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const [professionsRes, blocksRes, questionsRes, resultsRes, usersRes] = await Promise.all([
        supabase.from('categories').select('id', { count: 'exact' }),
        supabase.from('subcategories').select('id', { count: 'exact' }),
        supabase.from('questions').select('id', { count: 'exact' }),
        supabase.from('exam_results').select('id', { count: 'exact' }),
        supabase.from('profiles').select('id', { count: 'exact' }),
      ]);

      return {
        professions: professionsRes.count || 0,
        blocks: blocksRes.count || 0,
        questions: questionsRes.count || 0,
        results: resultsRes.count || 0,
        users: usersRes.count || 0,
      };
    },
  });

  const isLoading = authLoading || loadingStats;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center p-8 rounded-2xl bg-card border border-border max-w-md">
          <Shield className="w-16 h-16 text-destructive mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-foreground mb-2">Acesso Restrito</h2>
          <p className="text-muted-foreground mb-6">Você precisa fazer login para acessar esta página.</p>
          <Button asChild><a href="/auth">Fazer Login</a></Button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center p-8 rounded-2xl bg-card border border-border max-w-md">
          <Shield className="w-16 h-16 text-destructive mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-foreground mb-2">Acesso Negado</h2>
          <p className="text-muted-foreground mb-6">Esta área é restrita a administradores.</p>
          <Button asChild><a href="/">Voltar ao Início</a></Button>
        </div>
      </div>
    );
  }

  const handleSelectProfession = (id: string, name: string) => {
    setSelectedProfessionId(id);
    setSelectedProfessionName(name);
    setView('blocks');
  };

  const handleSelectBlock = (id: string, name: string) => {
    setSelectedBlockId(id);
    setSelectedBlockName(name);
    setView('questions');
  };

  const handleBackToProfessions = () => {
    setView('professions');
    setSelectedProfessionId('');
    setSelectedProfessionName('');
  };

  const handleBackToBlocks = () => {
    setView('blocks');
    setSelectedBlockId('');
    setSelectedBlockName('');
  };

  const currentTab = SIDEBAR_ITEMS.find((t) => t.value === activeTab);
  const CurrentIcon = currentTab?.icon || LayoutDashboard;

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile header */}
      {isMobile ? (
        <header className="sticky top-0 z-50 bg-card/80 backdrop-blur border-b border-border">
          <div className="container mx-auto px-4 h-14 flex items-center justify-between">
            <Button variant="outline" size="sm" className="shrink-0" onClick={() => setMobileMenuOpen(true)}>
              <Menu className="w-4 h-4" />
            </Button>
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-primary" />
              <h1 className="text-sm font-semibold text-foreground">Painel Admin</h1>
            </div>
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-muted-foreground" />
              <Bell className="w-4 h-4 text-muted-foreground" />
              <img
                src="https://api.dicebear.com/7.x/avataaars/svg?seed=admin"
                alt="user"
                className="w-8 h-8 rounded-full border border-border"
              />
            </div>
          </div>
        </header>
      ) : null}

      {/* Desktop layout */}
      {!isMobile && (
        <div className="flex h-screen overflow-hidden">
          {/* Sidebar */}
          <aside className="w-64 bg-[#0f172a] border-r border-slate-800 flex flex-col shrink-0">
            <div className="p-6 flex items-center gap-2">
              <Settings className="w-6 h-6 text-primary" />
              <span className="text-xl font-bold text-white tracking-tight">G.Take</span>
            </div>
            <nav className="flex-1 overflow-y-auto p-4 space-y-1">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.value;
                return (
                  <button
                    key={item.value}
                    onClick={() => setActiveTab(item.value)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors w-full text-left ${isActive ? 'bg-primary/10 text-primary border border-primary/20' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-800">
              <Button variant="outline" className="w-full text-sm">
                <ArrowLeft className="w-3 h-3 mr-2" /> Voltar ao Site
              </Button>
            </div>
          </aside>

          {/* Main content */}
          <div className="flex-1 overflow-y-auto bg-[#0f172a]">
            <header className="sticky top-0 z-20 bg-[#0f172a]/80 backdrop-blur border-b border-slate-800">
              <div className="container mx-auto px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <LayoutDashboard className="w-5 h-5 text-primary" />
                    <h1 className="text-xl font-bold text-white">Painel Admin</h1>
                  </div>
                  <div className="hidden sm:flex items-center gap-1">
                    <span className="text-xs text-slate-400">/</span>
                    <span className="text-sm text-slate-300">{currentTab?.label}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Buscar..."
                      className="pl-9 pr-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-primary w-48 transition-colors"
                    />
                  </div>
                  <Bell className="w-5 h-5 text-slate-300 hover:text-white cursor-pointer" />
                  <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center overflow-hidden">
                    <img
                      src="https://api.dicebear.com/7.x/avataaars/svg?seed=admin"
                      alt="user"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </header>

            <div className="container mx-auto px-6 py-8">
              {/* Stats cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
                {[
                  { icon: Briefcase, label: 'Profissões', value: stats?.professions || 0, color: 'text-blue-400' },
                  { icon: Layers, label: 'Blocos', value: stats?.blocks || 0, color: 'text-purple-400' },
                  { icon: FileQuestion, label: 'Questões', value: stats?.questions || 0, color: 'text-green-400' },
                  { icon: TrendingUp, label: 'Simulados', value: stats?.results || 0, color: 'text-orange-400' },
                  { icon: Users, label: 'Usuários', value: stats?.users || 0, color: 'text-pink-400' },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <Card key={stat.label} className="bg-slate-800/50 border border-slate-700 rounded-xl">
                      <CardHeader className="pb-2 px-4 pt-4">
                        <CardTitle className="flex items-center gap-2 text-xs font-medium text-slate-400">
                          <Icon className="w-3.5 h-3.5" /> {stat.label}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="px-4 pb-4">
                        <div className="text-2xl font-bold text-white">{stat.value}</div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {(() => {
                const renderTabButtons = (onSelect?: () => void) => (
                  <div className="flex flex-col gap-1">
                    {SIDEBAR_ITEMS.map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeTab === tab.value;
                      return (
                        <button
                          key={tab.value}
                          onClick={() => { setActiveTab(tab.value); onSelect?.(); }}
                          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-left w-full ${isActive ? 'bg-primary/10 text-primary border border-primary/20' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                );

                const contentJsx = (
                  <div className="relative">
                    <div className={activeTab === 'content' ? 'block' : 'hidden'}>
                      <div className="space-y-6">
                        <div className={view === 'professions' ? 'block' : 'hidden'}>
                          <ProfessionsManager onSelectProfession={handleSelectProfession} />
                        </div>
                        <div className={view === 'blocks' ? 'block' : 'hidden'}>
                          {selectedProfessionId && (
                            <BlocksManager
                              professionId={selectedProfessionId}
                              professionName={selectedProfessionName}
                              onBack={handleBackToProfessions}
                              onSelectBlock={handleSelectBlock}
                            />
                          )}
                        </div>
                        <div className={view === 'questions' ? 'block' : 'hidden'}>
                          {selectedBlockId && (
                            <BlockQuestionsManager
                              professionId={selectedProfessionId}
                              professionName={selectedProfessionName}
                              blockId={selectedBlockId}
                              blockName={selectedBlockName}
                              onBack={handleBackToBlocks}
                            />
                          )}
                        </div>
                      </div>
                    </div>
                    <div className={activeTab === 'microcourses' ? 'block' : 'hidden'}>
                      <MicrocoursesManager />
                    </div>
                    <div className={activeTab === 'guia' ? 'block' : 'hidden'}>
                      <CareerGuidesManager />
                    </div>
                    <div className={activeTab === 'insignias-models' ? 'block' : 'hidden'}>
                      <InsigniasModelManager />
                    </div>
                    <div className={activeTab === 'verifications' ? 'block' : 'hidden'}>
                      <VerificationsManager />
                    </div>
                    <div className={activeTab === 'stats' ? 'block' : 'hidden'}>
                      <AdminStatsManager />
                    </div>
                    <div className={activeTab === 'plans' ? 'block' : 'hidden'}>
                      <PlansAndCouponsManager />
                    </div>
                    <div className={activeTab === 'connections' ? 'block' : 'hidden'}>
                      <ConnectionsManager />
                    </div>
                    <div className={activeTab === 'branding' ? 'block' : 'hidden'}>
                      <BrandingManager />
                    </div>
                    <div className={activeTab === 'recursos' ? 'block' : 'hidden'}>
                      <FeaturesManager />
                    </div>
                    <div className={activeTab === 'testers' ? 'block' : 'hidden'}>
                      <StrategicTestersManager />
                    </div>
                  </div>
                );

                return (
                  <>
                    {/* Mobile: Sheet menu */}
                    {isMobile ? (
                      <div className="pt-2 pb-20">
                        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                          <SheetTrigger asChild>
                            <Button variant="outline" className="w-full justify-between gap-2">
                              <span className="flex items-center gap-2">
                                <CurrentIcon className="w-4 h-4" />
                                {currentTab?.label || 'Menu'}
                              </span>
                              <Menu className="w-4 h-4" />
                            </Button>
                          </SheetTrigger>
                          <SheetContent side="bottom" className="pb-8 max-h-[70vh] bg-slate-900 border border-slate-700">
                            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 px-4">Navegação</h3>
                            {renderTabButtons(() => setMobileMenuOpen(false))}
                          </SheetContent>
                        </Sheet>
                        <div className="px-4 pb-4">{contentJsx}</div>
                      </div>
                    ) : (
                      <div className="flex gap-6">
                        <aside className="w-64 shrink-0 hidden lg:flex flex-col">
                          <nav className="p-4 space-y-1">
                            {renderTabButtons()}
                          </nav>
                        </aside>
                        <div className="flex-1 min-w-0">{contentJsx}</div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Mobile content (no sidebar) */}
      {isMobile && (
        <div className="pt-20 pb-24 px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
            {[
              { icon: Briefcase, label: 'Profissões', value: stats?.professions || 0 },
              { icon: Layers, label: 'Blocos', value: stats?.blocks || 0 },
              { icon: FileQuestion, label: 'Questões', value: stats?.questions || 0 },
              { icon: TrendingUp, label: 'Simulados', value: stats?.results || 0 },
              { icon: Users, label: 'Usuários', value: stats?.users || 0 },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <Card key={stat.label} className="bg-card border border-border rounded-xl">
                  <CardHeader className="pb-2 px-3 pt-3">
                    <CardTitle className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                      <Icon className="w-3.5 h-3.5" /> {stat.label}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-3 pb-3">
                    <div className="text-xl font-bold text-foreground">{stat.value}</div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <div className="space-y-4">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" className="w-full justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <CurrentIcon className="w-4 h-4" />
                    {currentTab?.label || 'Menu'}
                  </span>
                  <Menu className="w-4 h-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="pb-8 max-h-[70vh]">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4 px-1">Navegação</h3>
                <div className="flex flex-col gap-1">
                  {SIDEBAR_ITEMS.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.value;
                    return (
                      <button
                        key={tab.value}
                        onClick={() => { setActiveTab(tab.value); setMobileMenuOpen(false); }}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left w-full ${isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </SheetContent>
            </Sheet>
            <div className="space-y-6">
              <div className={activeTab === 'content' ? 'block' : 'hidden'}>
                <div className="space-y-6">
                  <div className={view === 'professions' ? 'block' : 'hidden'}>
                    <ProfessionsManager onSelectProfession={handleSelectProfession} />
                  </div>
                  <div className={view === 'blocks' ? 'block' : 'hidden'}>
                    {selectedProfessionId && (
                      <BlocksManager
                        professionId={selectedProfessionId}
                        professionName={selectedProfessionName}
                        onBack={handleBackToProfessions}
                        onSelectBlock={handleSelectBlock}
                      />
                    )}
                  </div>
                  <div className={view === 'questions' ? 'block' : 'hidden'}>
                    {selectedBlockId && (
                      <BlockQuestionsManager
                        professionId={selectedProfessionId}
                        professionName={selectedProfessionName}
                        blockId={selectedBlockId}
                        blockName={selectedBlockName}
                        onBack={handleBackToBlocks}
                      />
                    )}
                  </div>
                </div>
              </div>
              <div className={activeTab === 'microcourses' ? 'block' : 'hidden'}>
                <MicrocoursesManager />
              </div>
              <div className={activeTab === 'guia' ? 'block' : 'hidden'}>
                <CareerGuidesManager />
              </div>
              <div className={activeTab === 'insignias-models' ? 'block' : 'hidden'}>
                <InsigniasModelManager />
              </div>
              <div className={activeTab === 'verifications' ? 'block' : 'hidden'}>
                <VerificationsManager />
              </div>
              <div className={activeTab === 'stats' ? 'block' : 'hidden'}>
                <AdminStatsManager />
              </div>
              <div className={activeTab === 'plans' ? 'block' : 'hidden'}>
                <PlansAndCouponsManager />
              </div>
              <div className={activeTab === 'connections' ? 'block' : 'hidden'}>
                <ConnectionsManager />
              </div>
              <div className={activeTab === 'branding' ? 'block' : 'hidden'}>
                <BrandingManager />
              </div>
              <div className={activeTab === 'recursos' ? 'block' : 'hidden'}>
                <FeaturesManager />
              </div>
              <div className={activeTab === 'testers' ? 'block' : 'hidden'}>
                <StrategicTestersManager />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

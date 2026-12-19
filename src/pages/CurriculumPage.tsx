import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  User, Briefcase, GraduationCap, Award, Plus, Trash2, X, ChevronLeft,
  ChevronRight, Download, Save, Loader2, Lock, FileText, Sparkles, Layout, Globe, Star, ArrowRight, Shield, MessageSquare, Edit3, CheckCircle2, Lightbulb, Eye, Calendar, Clock, MapPin, Mail, MoreVertical, Search
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { usePlan } from '@/hooks/usePlan';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CurriculumPreview, CurriculumData, Experience, Education, Certificate, Language } from '@/components/curriculum/CurriculumPreview';
import { CurriculumChatAssistant } from '@/components/curriculum/CurriculumChatAssistant';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const EMPTY_DATA: CurriculumData = {
  full_name: '',
  email: '',
  phone: '',
  city: '',
  profession: '',
  summary: '',
  experience: [],
  education: [],
  certificates: [],
  languages: [],
  skills: [],
  template: 'ats',
  recommended_template: 'ats',
  recommendation_reason: '',
};

const TEMPLATES = [
  { 
    id: 'ats', 
    name: 'Digital / ATS', 
    icon: FileText, 
    badge: 'Compatível com Gupy/LinkedIn',
    desc: 'Coluna única ultra-limpa, sem gráficos ou tabelas. Leitura 100% perfeita para robôs de triagem automática de RH.' 
  },
];

export default function CurriculumPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { canSaveCurriculum, canUseCurriculumAIRevisions, curriculumSaveLimit, currentPlan, planLabel } = usePlan();
  const queryClient = useQueryClient();
  
  // Modes: 'dashboard' (Galeria em Lista) | 'chat' (Criador IA) | 'editor' (Edição Manual)
  const [mode, setMode] = useState<'dashboard' | 'chat' | 'editor'>('dashboard');
  const [data, setData] = useState<CurriculumData>(EMPTY_DATA);
  const [newSkill, setNewSkill] = useState('');
  const [editorSection, setEditorSection] = useState<'dados' | 'resumo' | 'experiencia' | 'formacao' | 'certificados' | 'extras' | 'modelo'>('dados');
  const [mobileEditorView, setMobileEditorView] = useState<'edit' | 'preview'>('edit');
  const [isEnhancingSection, setIsEnhancingSection] = useState<string | null>(null);
  
  // Modal de Pré-visualização na Galeria
  const [previewModalCurriculum, setPreviewModalCurriculum] = useState<CurriculumData | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Carrega TODOS os currículos do usuário (Banco Supabase + Armazenamento Local)
  const { data: savedCurriculums = [], isLoading: loadingSaved } = useQuery({
    queryKey: ['curriculums', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      // 1. Buscar do Supabase
      const { data: list } = await supabase
        .from('curriculum_data')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

      // 2. Carrega do armazenamento local do usuário
      const localKey = `voo_certo_curriculums_${user.id}`;
      let localList: CurriculumData[] = [];
      try {
        const stored = localStorage.getItem(localKey);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) localList = parsed;
        }

        // Limpa e migra chaves legadas para evitar currículos fantasmas
        const legacyKeys = ['voo_certo_curriculums', 'voo_certo_curriculum', 'curriculum_data', 'voecerto_curriculum'];
        legacyKeys.forEach(legacyKey => {
          const legacy = localStorage.getItem(legacyKey);
          if (legacy) {
            try {
              const parsed = JSON.parse(legacy);
              if (Array.isArray(parsed)) {
                parsed.forEach(p => {
                  if (p && (p.id || p.profession)) {
                    const exists = localList.some(item => (item.id && item.id === p.id) || (item.profession && item.profession === p.profession));
                    if (!exists) localList.push(p);
                  }
                });
              } else if (parsed && typeof parsed === 'object') {
                if (!localList.some(item => item.id === parsed.id || item.profession === parsed.profession)) {
                  localList.push(parsed);
                }
              }
            } catch (e) {}
            localStorage.removeItem(legacyKey);
          }
        });

        localStorage.setItem(localKey, JSON.stringify(localList));
      } catch (e) {
        console.warn('Erro ao ler/migrar localStorage de currículos:', e);
      }

      // Combina os currículos do banco e do localStorage sem duplicar
      const mergedMap = new Map<string, CurriculumData>();

      (list || []).forEach(curr => {
        const item: CurriculumData = {
          id: curr.id,
          full_name: curr.full_name || '',
          email: curr.email || '',
          phone: curr.phone || '',
          city: curr.city || '',
          profession: curr.profession || '',
          summary: curr.summary || '',
          experience: (curr.experience as any) || [],
          education: (curr.education as any) || [],
          certificates: (curr.certificates as any) || [],
          languages: (curr.languages as any) || [],
          skills: curr.skills || [],
          template: curr.template || 'ats',
          updated_at: curr.updated_at,
        };
        mergedMap.set(curr.id, item);
      });

      localList.forEach(item => {
        const key = item.id || item.profession || `local_${Math.random()}`;
        if (!mergedMap.has(key)) {
          mergedMap.set(key, { ...item, id: item.id || key });
        }
      });

      return Array.from(mergedMap.values()).sort((a, b) => {
        const dateA = a.updated_at ? new Date(a.updated_at).getTime() : 0;
        const dateB = b.updated_at ? new Date(b.updated_at).getTime() : 0;
        return dateB - dateA;
      });
    },
    enabled: !!user,
  });
  const normalizedSearch = searchTerm.trim().toLocaleLowerCase();
  const visibleCurriculums = savedCurriculums.filter((curr) => {
    if (!normalizedSearch) return true;
    return [curr.profession, curr.full_name, curr.city, curr.email]
      .some(value => value?.toLocaleLowerCase().includes(normalizedSearch));
  });

  // Limite do plano gratuito: 1 currículo salvo. Completo é ilimitado.
  const isFreePlan = currentPlan === 'free';
  const savedCount = savedCurriculums.length;
  const atCurriculumLimit = isFreePlan && savedCount >= curriculumSaveLimit;
  const showCurriculumPaywall = () => {
    toast.error('Seu plano gratuito inclui 1 currículo. Assine o Completo para criar currículos ilimitados, currículos modelo ATS ilimitados e revisões com IA.', {
      action: { label: 'Conhecer o Completo', onClick: () => navigate('/premium') },
    });
  };
  const isAlreadySaved = (candidate?: CurriculumData | null) =>
    !!candidate?.id && savedCurriculums.some((curr) => curr.id === candidate.id);

  // Galeria é sempre o ponto de entrada — o usuário navega para o chat via botão
  useEffect(() => {
    if (!loadingSaved && mode !== 'chat' && mode !== 'editor') {
      setMode('dashboard');
    }
  }, [loadingSaved]);

  // Salvar / Atualizar currículo no Supabase e LocalStorage
  const saveMutation = useMutation({
    mutationFn: async (customData?: CurriculumData) => {
      if (!user) throw new Error('Faça login para salvar');
      if (!canSaveCurriculum) throw new Error('Salvar currículo não está disponível no seu plano.');

      const dataToSave = customData || data;
      // Gratuito salva apenas 1 currículo; editar o já salvo continua liberado.
      if (atCurriculumLimit && !isAlreadySaved(dataToSave)) {
        throw new Error('Seu plano gratuito inclui 1 currículo. Assine o Completo para salvar currículos ilimitados.');
      }
      const targetId = dataToSave.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `curr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);
      const updatedAt = new Date().toISOString();

      const curriculumToSave: CurriculumData = {
        ...dataToSave,
        id: targetId,
        updated_at: updatedAt,
      };

      // 1. Salva no localStorage
      const localKey = `voo_certo_curriculums_${user.id}`;
      let currentLocalList: CurriculumData[] = [];
      try {
        const stored = localStorage.getItem(localKey);
        if (stored) currentLocalList = JSON.parse(stored);
      } catch (e) {}

      const idx = currentLocalList.findIndex(c => c.id === targetId || (c.profession && c.profession === curriculumToSave.profession));
      if (idx >= 0) {
        currentLocalList[idx] = curriculumToSave;
      } else {
        currentLocalList.unshift(curriculumToSave);
      }
      localStorage.setItem(localKey, JSON.stringify(currentLocalList));

      // 2. Salva no Supabase
      const payload: any = {
        id: targetId,
        user_id: user.id,
        full_name: curriculumToSave.full_name,
        email: curriculumToSave.email,
        phone: curriculumToSave.phone,
        city: curriculumToSave.city,
        profession: curriculumToSave.profession,
        summary: curriculumToSave.summary,
        experience: curriculumToSave.experience,
        education: curriculumToSave.education,
        certificates: curriculumToSave.certificates,
        languages: curriculumToSave.languages,
        skills: curriculumToSave.skills,
        template: curriculumToSave.template,
        updated_at: updatedAt,
      };

      const { error } = await supabase
        .from('curriculum_data')
        .upsert(payload);

      if (error) {
        console.warn('Aviso de salvamento no Supabase (salvo localmente):', error.message);
      }

      setData(curriculumToSave);
      return curriculumToSave;
    },
    onSuccess: () => {
      toast.success('Currículo salvo na sua galeria!');
      queryClient.invalidateQueries({ queryKey: ['curriculums', user?.id] });
    },
    onError: (err: any) => toast.error(`Erro ao salvar: ${err.message}`),
  });

  // Excluir currículo específico: primeiro no Supabase, só depois da tela.
  const deleteMutation = useMutation({
    mutationFn: async (currToDelete: CurriculumData | string) => {
      if (!user) throw new Error('Usuário não autenticado');

      const targetId = typeof currToDelete === 'string' ? currToDelete : currToDelete.id;
      const targetProfession = typeof currToDelete === 'string' ? currToDelete : currToDelete.profession;
      const isUuid = !!targetId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);

      // 1. Remove do Supabase (registro salvo tem id UUID). Sem policy de
      // DELETE o banco não apaga nada e não dá erro, por isso conferimos
      // as linhas retornadas: 0 linhas = não excluiu, mantém na tela.
      if (isUuid) {
        // Currículo só local (salvamento no banco falhou) não tem registro:
        // nesse caso excluir é só limpar a tela/localStorage.
        const { data: existing, error: selectError } = await supabase
          .from('curriculum_data')
          .select('id')
          .eq('id', targetId)
          .eq('user_id', user.id)
          .maybeSingle();
        if (selectError) throw new Error(selectError.message);

        if (existing) {
          const { data: deleted, error } = await supabase
            .from('curriculum_data')
            .delete()
            .eq('id', targetId)
            .eq('user_id', user.id)
            .select('id');
          if (error) throw new Error(error.message);
          if (!deleted || deleted.length === 0) {
            throw new Error('Não foi possível excluir o currículo no servidor. Tente novamente.');
          }
        }
      }

      // 2. Só após sucesso no servidor, limpa o localStorage
      const keysToClean = [
        `voo_certo_curriculums_${user.id}`,
        'voo_certo_curriculums',
        'voo_certo_curriculum',
        'curriculum_data',
        'voecerto_curriculum'
      ];

      keysToClean.forEach(key => {
        try {
          const stored = localStorage.getItem(key);
          if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
              const filtered = parsed.filter((item: any) => {
                if (targetId && item.id === targetId) return false;
                if (!targetId && targetProfession && item.profession === targetProfession) return false;
                return true;
              });
              if (filtered.length > 0) {
                localStorage.setItem(key, JSON.stringify(filtered));
              } else {
                localStorage.removeItem(key);
              }
            } else if (parsed && typeof parsed === 'object') {
              if ((targetId && parsed.id === targetId) || (!targetId && targetProfession && parsed.profession === targetProfession)) {
                localStorage.removeItem(key);
              }
            }
          }
        } catch (e) {}
      });
    },
    onSuccess: (_, currToDelete) => {
      const targetId = typeof currToDelete === 'string' ? currToDelete : currToDelete.id;
      const targetProfession = typeof currToDelete === 'string' ? currToDelete : currToDelete.profession;

      toast.success('Currículo excluído com sucesso!');

      queryClient.setQueryData(['curriculums', user?.id], (old: CurriculumData[] | undefined) => {
        if (!old) return [];
        return old.filter(item => {
          if (targetId && item.id === targetId) return false;
          if (!targetId && targetProfession && item.profession === targetProfession) return false;
          return true;
        });
      });

      if (savedCurriculums.length <= 1) {
        setData(EMPTY_DATA);
        setMode('dashboard');
      }

      queryClient.invalidateQueries({ queryKey: ['curriculums', user?.id] });
    },
    onError: (err: any) => toast.error(`Erro ao excluir: ${err.message}`),
  });

  // Iniciar criação de um NOVO currículo do zero com IA
  const handleStartNewCurriculum = () => {
    if (atCurriculumLimit) {
      showCurriculumPaywall();
      return;
    }
    setData({
      ...EMPTY_DATA,
      id: undefined,
    });
    setMode('chat');
  };

  // Quando a IA gera o currículo pelo Chat Assistant
  const handleCurriculumGenerated = (generatedData: any) => {
    const newId = typeof crypto !== 'undefined' && crypto.randomUUID 
      ? crypto.randomUUID() 
      : `curr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    const updated: CurriculumData = {
      ...EMPTY_DATA,
      ...generatedData,
      id: newId,
      template: generatedData.recommended_template || 'ats',
    };
    
    setData(updated);
    setMode('editor'); // Abre direto no editor para o usuário revisar antes de salvar
    toast.info('Revise seu currículo e clique em Salvar quando estiver pronto!');
  };

  // Melhorar um trecho específico com IA no editor manual
  const handleEnhanceWithAI = async (sectionName: string, textToEnhance: string, onSuccess: (enhanced: string) => void) => {
    if (!canUseCurriculumAIRevisions) {
      toast.error('Revisões com IA são exclusivas do plano Completo.', {
        action: { label: 'Conhecer o Completo', onClick: () => navigate('/premium') },
      });
      return;
    }
    if (!textToEnhance.trim()) {
      toast.error('Digite algum texto antes de pedir a melhoria ao Mike.');
      return;
    }
    setIsEnhancingSection(sectionName);
    toast.info(`Mike refinando texto da seção [${sectionName}]...`);

    try {
      const { data: resData, error } = await supabase.functions.invoke('curriculum-ai-assistant', {
        body: {
          action: 'enhance_section',
          sectionName,
          textToEnhance,
        },
      });

      if (error) throw error;
      if (resData?.enhancedText) {
        onSuccess(resData.enhancedText);
        toast.success(`Seção [${sectionName}] aprimorada com sucesso por Mike!`);
      }
    } catch (err: any) {
      toast.error(`Falha ao melhorar com Mike: ${err.message || 'Erro inesperado'}`);
    } finally {
      setIsEnhancingSection(null);
    }
  };

  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false);

  // Baixar arquivo PDF real diretamente (sem distorção ou compressão no mobile)
  const handleDownloadPDF = async (targetCurriculum?: CurriculumData) => {
    const currentData = targetCurriculum || previewModalCurriculum || data;
    // Gratuito exporta o seu 1 currículo salvo; um segundo (não salvo) exige o Completo.
    if (atCurriculumLimit && !isAlreadySaved(currentData)) {
      showCurriculumPaywall();
      return;
    }
    const elementId = previewModalCurriculum ? 'curriculum-preview-modal-element' : 'curriculum-content';
    const sourceElement = document.getElementById(elementId) || document.getElementById('curriculum-content');

    if (!sourceElement) {
      toast.error('Elemento do currículo não localizado para exportação.');
      return;
    }

    setIsDownloadingPDF(true);
    toast.info('Gerando arquivo PDF em alta definição...');

    // Cria um container invisível com largura FIXA A4 padrão (794px = 210mm)
    // Isso impede que telas menores de mobile espremam as fontes ou quebrem o espaçamento das letras
    const offscreenContainer = document.createElement('div');
    offscreenContainer.style.position = 'fixed';
    offscreenContainer.style.left = '-9999px';
    offscreenContainer.style.top = '0';
    offscreenContainer.style.width = '794px';
    offscreenContainer.style.minHeight = '1123px';
    offscreenContainer.style.backgroundColor = '#ffffff';
    offscreenContainer.style.zIndex = '-9999';
    offscreenContainer.style.letterSpacing = 'normal';
    offscreenContainer.style.wordSpacing = 'normal';

    const clone = sourceElement.cloneNode(true) as HTMLElement;
    clone.style.width = '794px';
    clone.style.maxWidth = '794px';
    clone.style.minHeight = '1123px';
    clone.style.margin = '0';
    clone.style.boxShadow = 'none';
    clone.style.border = 'none';
    clone.style.borderRadius = '0';
    clone.style.transform = 'none';

    offscreenContainer.appendChild(clone);
    document.body.appendChild(offscreenContainer);

    try {
      // Pequena pausa para garantir renderização das fontes no DOM clonado
      await new Promise(resolve => setTimeout(resolve, 150));

      const canvas = await html2canvas(clone, {
        scale: 2.5,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        width: 794,
        windowWidth: 794,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, Math.min(imgHeight, pageHeight));

      const namePart = (currentData.full_name || 'Curriculo').replace(/[^a-zA-Z0-9_-]/g, '_');
      const professionPart = (currentData.profession || 'Voe_Certo').replace(/[^a-zA-Z0-9_-]/g, '_');
      const filename = `Curriculo_${namePart}_${professionPart}.pdf`;

      // Download compatível com iOS Safari, Android e Desktop
      const pdfBlob = pdf.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);

      toast.success('Download do arquivo PDF concluído com sucesso!');
    } catch (err: any) {
      console.error('Erro ao gerar PDF:', err);
      toast.error('Não foi possível gerar o PDF diretamente. Abrindo impressão...');
      window.print();
    } finally {
      if (document.body.contains(offscreenContainer)) {
        document.body.removeChild(offscreenContainer);
      }
      setIsDownloadingPDF(false);
    }
  };

  // Helpers para edição manual
  const updateField = (field: keyof CurriculumData, value: any) => {
    setData(prev => ({ ...prev, [field]: value }));
  };

  const addExperience = () => {
    setData(prev => ({
      ...prev,
      experience: [...prev.experience, { company: '', role: '', start: '', end: '', description: '' }],
    }));
  };

  const updateExperience = (index: number, field: keyof Experience, value: string) => {
    setData(prev => {
      const updated = [...prev.experience];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, experience: updated };
    });
  };

  const removeExperience = (index: number) => {
    setData(prev => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== index),
    }));
  };

  const addEducation = () => {
    setData(prev => ({
      ...prev,
      education: [...prev.education, { institution: '', degree: '', year: '' }],
    }));
  };

  const updateEducation = (index: number, field: keyof Education, value: string) => {
    setData(prev => {
      const updated = [...prev.education];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, education: updated };
    });
  };

  const removeEducation = (index: number) => {
    setData(prev => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index),
    }));
  };

  const addCertificate = () => {
    setData(prev => ({
      ...prev,
      certificates: [...prev.certificates, { name: '', issuer: '', year: '' }],
    }));
  };

  const updateCertificate = (index: number, field: keyof Certificate, value: string) => {
    setData(prev => {
      const updated = [...prev.certificates];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, certificates: updated };
    });
  };

  const removeCertificate = (index: number) => {
    setData(prev => ({
      ...prev,
      certificates: prev.certificates.filter((_, i) => i !== index),
    }));
  };

  const addLanguage = () => {
    setData(prev => ({
      ...prev,
      languages: [...prev.languages, { name: '', level: 'Intermediário' }],
    }));
  };

  const updateLanguage = (index: number, field: keyof Language, value: string) => {
    setData(prev => {
      const updated = [...prev.languages];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, languages: updated };
    });
  };

  const removeLanguage = (index: number) => {
    setData(prev => ({
      ...prev,
      languages: prev.languages.filter((_, i) => i !== index),
    }));
  };

  const addSkill = () => {
    if (!newSkill.trim()) return;
    setData(prev => ({ ...prev, skills: [...prev.skills, newSkill.trim()] }));
    setNewSkill('');
  };

  const removeSkill = (index: number) => {
    setData(prev => ({ ...prev, skills: prev.skills.filter((_, i) => i !== index) }));
  };

  // MODO CHAT TELA CHEIA (Sem Header/Footer, 100% da tela)
  if (mode === 'chat') {
    return (
      <div className="fixed inset-0 z-50 h-[100dvh] w-screen bg-background flex flex-col overflow-hidden">
        <CurriculumChatAssistant
          onCurriculumGenerated={handleCurriculumGenerated}
          onBackToGallery={() => setMode('dashboard')}
          userEmail={user?.email}
          userName={user?.user_metadata?.full_name}
        />
      </div>
    );
  }

  // MODO EDITOR TELA CHEIA (Estilo ChatGPT / Studio Workspace)
  if (mode === 'editor') {
    const activeTemplateObj = TEMPLATES.find(t => t.id === (data.template || 'ats').toLowerCase());

    const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Aeronauta';
    const SECTIONS = [
      { id: 'dados', label: 'Dados Pessoais', icon: User, desc: 'Nome, contato e localização' },
      { id: 'resumo', label: 'Resumo Profissional', icon: FileText, desc: 'Perfil e objetivo na aviação' },
      { id: 'experiencia', label: 'Experiências', icon: Briefcase, count: data.experience?.length || 0, desc: 'Histórico profissional' },
      { id: 'formacao', label: 'Formação Acadêmica', icon: GraduationCap, count: data.education?.length || 0, desc: 'Escolaridade e cursos' },
      { id: 'certificados', label: 'Cursos & ANAC', icon: Award, count: data.certificates?.length || 0, desc: 'CCT, CMS e licenças' },
      { id: 'extras', label: 'Idiomas & Habilidades', icon: Globe, count: (data.languages?.length || 0) + (data.skills?.length || 0), desc: 'Idiomas e competências' },
      { id: 'modelo', label: 'Modelo de Currículo', icon: Layout, desc: 'Escolha o formato do currículo' },
    ];

    const currentSectionIndex = SECTIONS.findIndex(s => s.id === editorSection);
    const prevSection = currentSectionIndex > 0 ? SECTIONS[currentSectionIndex - 1] : null;
    const nextSection = currentSectionIndex < SECTIONS.length - 1 ? SECTIONS[currentSectionIndex + 1] : null;
    const handleSaveAndContinue = () => {
      const advance = () => {
        if (nextSection) {
          setEditorSection(nextSection.id as typeof editorSection);
          setMobileEditorView('edit');
        } else {
          setMobileEditorView('preview');
        }
      };

      if (!user) {
        advance();
        return;
      }

      saveMutation.mutate(data, { onSuccess: advance });
    };

    return (
      <div className="fixed inset-0 z-50 flex h-[100dvh] w-screen overflow-hidden overscroll-none bg-[#F4F7FB] text-foreground">
        <aside className="hidden h-full w-52 shrink-0 flex-col justify-between border-r border-slate-200 bg-white p-3 md:flex">
          <div className="space-y-2">
            <div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMode('dashboard')}
                className="h-8 w-full justify-start gap-1 px-1 text-[10px] font-medium text-slate-600 hover:bg-slate-100"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Voltar para a galeria
              </Button>
              <p className="mt-3 px-1 text-[10px] font-semibold text-slate-500">Edição do currículo</p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleStartNewCurriculum}
              className="h-auto min-h-10 w-full justify-start gap-2 whitespace-normal border-slate-200 bg-blue-50/60 px-2 py-2 text-[10px] font-semibold text-[#163E7E] shadow-none hover:bg-blue-50"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
              <span className="min-w-0 flex-1 break-words text-left leading-tight">Novo currículo com Mike IA</span>
            </Button>

            <nav aria-label="Etapas da edição do currículo" className="space-y-0.5">
              {SECTIONS.map((section, index) => {
                const isSelected = editorSection === section.id;

                return (
                  <button
                    key={section.id}
                    type="button"
                    aria-current={isSelected ? 'step' : undefined}
                    onClick={() => setEditorSection(section.id as typeof editorSection)}
                    className={`flex h-7 w-full items-center gap-2 rounded-md border-l-2 px-1.5 text-left text-[10px] transition-colors ${
                      isSelected
                        ? 'border-[#2563EB] bg-blue-50 font-semibold text-[#163E7E]'
                        : 'border-transparent text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-[9px] ${
                      isSelected ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {index + 1}
                    </span>
                    <span className="truncate">{section.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="rounded-lg border border-blue-100 bg-blue-50/70 p-2.5">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold text-[#163E7E]">
              <Lightbulb className="h-3.5 w-3.5 text-[#2563EB]" />
              Dica do Mike
            </p>
            <p className="mt-1 text-[9px] leading-relaxed text-slate-600">
              Preencha todos os dados para ter um currículo mais completo.
            </p>
          </div>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <header className="hidden h-[52px] shrink-0 items-center justify-between gap-3 bg-[#163E7E] px-4 text-white md:flex">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/10">
                <User className="h-4 w-4" />
              </div>
              <span className="max-w-[160px] truncate text-[10px] font-semibold uppercase tracking-wide">
                {data.full_name || displayName}
              </span>
              <Badge className="shrink-0 rounded-full border border-blue-200/30 bg-blue-100 px-2 py-0 text-[9px] font-medium text-[#163E7E] hover:bg-blue-100">
                Em edição
              </Badge>
            </div>

            <div className="flex min-w-[110px] max-w-[180px] flex-1 items-center gap-2">
              <span className="shrink-0 text-[9px] font-medium">{currentSectionIndex + 1} de {SECTIONS.length}</span>
              <div
                role="progressbar"
                aria-label="Progresso da edição"
                aria-valuemin={1}
                aria-valuemax={SECTIONS.length}
                aria-valuenow={currentSectionIndex + 1}
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25"
              >
                <div
                  className="h-full rounded-full bg-[#3B82F6] transition-[width]"
                  style={{ width: `${((currentSectionIndex + 1) / SECTIONS.length) * 100}%` }}
                />
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setMobileEditorView('preview');
                  document.getElementById('curriculum-preview-panel')?.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="h-8 gap-1.5 px-2 text-[10px] font-medium text-white hover:bg-white/10 hover:text-white"
              >
                <Eye className="h-3.5 w-3.5" />
                Prévia do currículo
              </Button>
              <Button
                size="sm"
                onClick={() => handleDownloadPDF()}
                disabled={isDownloadingPDF}
                className="h-8 gap-1.5 rounded-md bg-white px-2.5 text-[10px] font-semibold text-[#163E7E] hover:bg-blue-50"
              >
                {isDownloadingPDF ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                Baixar PDF
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Mais opções" className="h-8 w-8 text-white hover:bg-white/10 hover:text-white">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {user && (
                    <DropdownMenuItem onClick={() => saveMutation.mutate(data)} disabled={saveMutation.isPending}>
                      <Save className="mr-2 h-4 w-4" />
                      Salvar currículo
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={handleStartNewCurriculum}>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Criar com Mike IA
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-2.5 md:hidden">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Voltar para a galeria"
              onClick={() => setMode('dashboard')}
              className="h-8 w-8 text-[#163E7E]"
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <div className="min-w-0 flex-1 px-1 text-center">
              <span className="block truncate text-[11px] font-semibold uppercase text-[#163E7E]">
                {data.full_name || displayName}
              </span>
              <span className="inline-flex rounded-full bg-blue-100 px-2 py-0.5 text-[9px] font-medium text-[#163E7E]">
                Em edição
              </span>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Mais opções" className="h-8 w-8 text-[#163E7E]">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {user && (
                  <DropdownMenuItem onClick={() => saveMutation.mutate(data)} disabled={saveMutation.isPending}>
                    <Save className="mr-2 h-4 w-4" />
                    Salvar currículo
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => setMobileEditorView(mobileEditorView === 'preview' ? 'edit' : 'preview')}>
                  <Eye className="mr-2 h-4 w-4" />
                  {mobileEditorView === 'preview' ? 'Voltar para edição' : 'Prévia do currículo'}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleDownloadPDF()} disabled={isDownloadingPDF}>
                  <Download className="mr-2 h-4 w-4" />
                  Baixar PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>

          <main className="flex min-h-0 flex-1 overflow-hidden">
            <div className={`min-h-0 w-full overflow-y-auto bg-[#F7FAFF] p-4 pb-6 sm:p-6 md:flex-[0_0_58%] md:border-r md:border-slate-200 md:p-5 ${
              mobileEditorView === 'preview' ? 'hidden md:block' : 'block'
            }`}>
              <div className="mx-auto w-full max-w-[680px] space-y-3 md:mx-0 md:max-w-none md:space-y-5">
                <div className="space-y-2 md:hidden">
                  <div className="flex items-center justify-between">
                    <h1 className="text-lg font-bold text-[#163E7E]">Seu currículo</h1>
                    <span className="text-[10px] font-medium text-slate-500">
                      {currentSectionIndex + 1} de {SECTIONS.length} etapas
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">Complete as etapas para montar seu currículo.</p>
                  <div
                    role="progressbar"
                    aria-label="Progresso da edição"
                    aria-valuemin={1}
                    aria-valuemax={SECTIONS.length}
                    aria-valuenow={currentSectionIndex + 1}
                    className="h-1.5 overflow-hidden rounded-full bg-slate-200"
                  >
                    <div
                      className="h-full rounded-full bg-[#2563EB] transition-[width]"
                      style={{ width: `${((currentSectionIndex + 1) / SECTIONS.length) * 100}%` }}
                    />
                  </div>
                </div>

                <nav aria-label="Etapas do currículo" className="space-y-0.5 md:hidden">
                  {SECTIONS.map((section, index) => {
                    const Icon = section.icon;
                    const isSelected = editorSection === section.id;

                    return (
                      <button
                        key={section.id}
                        type="button"
                        aria-current={isSelected ? 'step' : undefined}
                        onClick={() => setEditorSection(section.id as typeof editorSection)}
                        className={`flex min-h-7 w-full items-center justify-between rounded-md border px-2.5 py-1 text-left transition-colors ${
                          isSelected
                            ? 'border-blue-100 bg-blue-50 text-[#163E7E]'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <Icon className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'text-[#2563EB]' : 'text-slate-500'}`} />
                          <span className="min-w-0">
                            <span className="block truncate text-[10px] font-medium">{section.label}</span>
                            {isSelected && <span className="block text-[9px] text-[#2563EB]">Em andamento</span>}
                            {!isSelected && index < currentSectionIndex && (
                              <span className="block text-[9px] text-slate-500">Concluída</span>
                            )}
                          </span>
                        </span>
                        <ChevronRight className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'text-[#2563EB]' : 'text-slate-400'}`} />
                      </button>
                    );
                  })}
                </nav>

              {/* SEÇÃO: DADOS PESSOAIS */}
              {editorSection === 'dados' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-[#163E7E]">
                      Dados Pessoais &amp; Contato
                    </h2>
                    <p className="mt-0.5 hidden text-xs text-slate-500 sm:block">
                      Informações básicas de identificação e canais de contato com os recrutadores.
                    </p>
                  </div>

                  <Card className="rounded-lg border-slate-200 bg-white shadow-sm">
                    <CardContent className="space-y-2.5 p-3 sm:space-y-3 sm:p-4">
                      <div>
                        <Label className="text-[10px] font-semibold sm:text-[11px]">
                          Nome completo <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          value={data.full_name}
                          onChange={(e) => updateField('full_name', e.target.value)}
                          placeholder="Ex: Ana Maria Silva"
                          className="mt-1 h-7 rounded-md border-slate-200 text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <Label className="text-[10px] font-semibold sm:text-[11px]">
                            Cargo desejado / Área de atuação <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            value={data.profession}
                            onChange={(e) => updateField('profession', e.target.value)}
                            placeholder="Ex: Comissário(a) de Bordo"
                            className="mt-1 h-7 rounded-md border-slate-200 text-xs"
                          />
                        </div>
                        <div>
                          <Label className="text-[10px] font-semibold sm:text-[11px]">
                            Telefone com DDD <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            value={data.phone}
                            onChange={(e) => updateField('phone', e.target.value)}
                            placeholder="(11) 98888-7777"
                            className="mt-1 h-7 rounded-md border-slate-200 text-xs"
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="text-[10px] font-semibold sm:text-[11px]">
                          E-mail <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          value={data.email}
                          onChange={(e) => updateField('email', e.target.value)}
                          placeholder="seu.email@exemplo.com"
                          className="mt-1 h-7 rounded-md border-slate-200 text-xs"
                        />
                      </div>
                      <div>
                        <Label className="text-[10px] font-semibold sm:text-[11px]">
                          Cidade e Estado <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          value={data.city}
                          onChange={(e) => updateField('city', e.target.value)}
                          placeholder="Ex: São Paulo - SP"
                          className="mt-1 h-7 rounded-md border-slate-200 text-xs"
                        />
                      </div>
                      <p className="flex items-center gap-1.5 pt-0.5 text-[10px] text-slate-500">
                        <CheckCircle2 className="h-3 w-3 text-[#2563EB]" />
                        Salve para manter suas alterações na galeria.
                      </p>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* SEÇÃO: RESUMO & PERFIL */}
              {editorSection === 'resumo' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                      <FileText className="w-4 h-4 text-primary" /> Resumo Profissional & Objetivo
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Apresentação executiva rápida focada no perfil que as companhias aéreas buscam.
                    </p>
                  </div>

                  <Card className="rounded-[5px] border-border/80 shadow-xs">
                    <CardContent className="p-4 sm:p-5 space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <Label className="text-xs font-bold">Texto do Resumo</Label>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isEnhancingSection === 'summary'}
                            onClick={() => handleEnhanceWithAI('Resumo Profissional', data.summary, (enhanced) => updateField('summary', enhanced))}
                            className="h-7 px-2.5 text-xs text-primary hover:bg-primary/10 gap-1 font-bold rounded-[5px] border border-primary/20"
                          >
                            {isEnhancingSection === 'summary' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                            )}
                            <span>Melhorar com Mike IA</span>
                          </Button>
                        </div>
                        <Textarea
                          rows={6}
                          value={data.summary}
                          onChange={(e) => updateField('summary', e.target.value)}
                          placeholder="Ex: Profissional dedicado com foco em segurança de voo e excelência no atendimento..."
                          className="text-xs leading-relaxed rounded-[5px]"
                        />
                      </div>

                      <div className="p-3 bg-muted/40 rounded-[5px] border border-border/60 text-[11px] text-muted-foreground space-y-1">
                        <p className="font-bold text-foreground flex items-center gap-1.5">
                          <Lightbulb className="w-3.5 h-3.5 text-amber-500" /> Dica de Ouro do Mike
                        </p>
                        <p>
                          Destaque palavras-chave como <strong>Segurança Operacional</strong>, <strong>Certificação ANAC</strong>, <strong>Atendimento Humanizado</strong> e <strong>Gestão de Recursos de Tripulação (CRM)</strong>.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* SEÇÃO: EXPERIÊNCIA PROFISSIONAL */}
              {editorSection === 'experiencia' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-primary" /> Experiência Profissional
                      </h2>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Histórico de empresas, funções anteriores e realizações relevantes.
                      </p>
                    </div>

                    <Button
                      size="sm"
                      onClick={addExperience}
                      className="h-8 px-3 text-xs font-bold gap-1 rounded-[5px] shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" /> Adicionar
                    </Button>
                  </div>

                  {data.experience.length === 0 ? (
                    <div className="p-8 text-center border border-dashed border-border rounded-[5px] bg-muted/20 space-y-2">
                      <Briefcase className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                      <p className="text-xs font-bold text-foreground">Nenhuma experiência cadastrada</p>
                      <p className="text-[11px] text-muted-foreground">Adicione experiências anteriores ou clique no botão abaixo.</p>
                      <Button size="sm" variant="outline" onClick={addExperience} className="mt-2 text-xs font-bold rounded-[5px]">
                        <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar Primeira Experiência
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {data.experience.map((exp, idx) => (
                        <Card key={idx} className="rounded-[5px] border-border/80 shadow-xs">
                          <CardContent className="p-4 space-y-3">
                            <div className="flex justify-between items-center pb-2 border-b border-border/60">
                              <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                                <Briefcase className="w-3.5 h-3.5" /> Experiência #{idx + 1}
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeExperience(idx)}
                                className="h-7 px-2 text-destructive hover:bg-destructive/10 rounded-[5px] text-xs font-semibold gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Excluir
                              </Button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <Label className="text-[10px] font-bold">Empresa</Label>
                                <Input
                                  value={exp.company}
                                  onChange={(e) => updateExperience(idx, 'company', e.target.value)}
                                  placeholder="Ex: Latam Airlines / Hotel Fasano"
                                  className="text-xs h-8 rounded-[5px] mt-0.5"
                                />
                              </div>
                              <div>
                                <Label className="text-[10px] font-bold">Cargo / Função</Label>
                                <Input
                                  value={exp.role}
                                  onChange={(e) => updateExperience(idx, 'role', e.target.value)}
                                  placeholder="Ex: Atendente de Solo / Recepcionista"
                                  className="text-xs h-8 rounded-[5px] mt-0.5"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <Label className="text-[10px] font-bold">Período de Início</Label>
                                <Input
                                  value={exp.start}
                                  onChange={(e) => updateExperience(idx, 'start', e.target.value)}
                                  placeholder="Ex: Jan 2021"
                                  className="text-xs h-8 rounded-[5px] mt-0.5"
                                />
                              </div>
                              <div>
                                <Label className="text-[10px] font-bold">Período de Término</Label>
                                <Input
                                  value={exp.end}
                                  onChange={(e) => updateExperience(idx, 'end', e.target.value)}
                                  placeholder="Ex: Dez 2023 ou Atual"
                                  className="text-xs h-8 rounded-[5px] mt-0.5"
                                />
                              </div>
                            </div>

                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <Label className="text-[10px] font-bold">Atividades e Conquistas</Label>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={isEnhancingSection === `exp_${idx}`}
                                  onClick={() => handleEnhanceWithAI('Descrição da Experiência', exp.description, (enhanced) => updateExperience(idx, 'description', enhanced))}
                                  className="h-6 px-2 text-[10px] text-primary hover:bg-primary/10 gap-1 font-bold rounded-[5px]"
                                >
                                  {isEnhancingSection === `exp_${idx}` ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                                  )}
                                  Refinar com IA
                                </Button>
                              </div>
                              <Textarea
                                rows={3}
                                value={exp.description}
                                onChange={(e) => updateExperience(idx, 'description', e.target.value)}
                                placeholder="Descreva suas principais responsabilidades, atendimento a clientes, protocolos seguidos..."
                                className="text-xs rounded-[5px]"
                              />
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SEÇÃO: FORMAÇÃO ACADÊMICA */}
              {editorSection === 'formacao' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-primary" /> Formação Acadêmica
                      </h2>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Escolaridade regular, cursos técnicos ou graduação superior.
                      </p>
                    </div>

                    <Button
                      size="sm"
                      onClick={addEducation}
                      className="h-8 px-3 text-xs font-bold gap-1 rounded-[5px] shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" /> Adicionar
                    </Button>
                  </div>

                  {data.education.length === 0 ? (
                    <div className="p-8 text-center border border-dashed border-border rounded-[5px] bg-muted/20 space-y-2">
                      <GraduationCap className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                      <p className="text-xs font-bold text-foreground">Nenhuma formação cadastrada</p>
                      <p className="text-[11px] text-muted-foreground">Ex: Ensino Médio Completo, Ciências Aeronáuticas...</p>
                      <Button size="sm" variant="outline" onClick={addEducation} className="mt-2 text-xs font-bold rounded-[5px]">
                        <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar Formação
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {data.education.map((edu, idx) => (
                        <Card key={idx} className="rounded-[5px] border-border/80 shadow-xs">
                          <CardContent className="p-4 space-y-3">
                            <div className="flex justify-between items-center pb-2 border-b border-border/60">
                              <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                                <GraduationCap className="w-3.5 h-3.5" /> Formação #{idx + 1}
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeEducation(idx)}
                                className="h-7 px-2 text-destructive hover:bg-destructive/10 rounded-[5px] text-xs font-semibold gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Excluir
                              </Button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <Label className="text-[10px] font-bold">Curso / Grau</Label>
                                <Input
                                  value={edu.degree}
                                  onChange={(e) => updateEducation(idx, 'degree', e.target.value)}
                                  placeholder="Ex: Ensino Médio / Ciências Aeronáuticas"
                                  className="text-xs h-8 rounded-[5px] mt-0.5"
                                />
                              </div>
                              <div>
                                <Label className="text-[10px] font-bold">Instituição de Ensino</Label>
                                <Input
                                  value={edu.institution}
                                  onChange={(e) => updateEducation(idx, 'institution', e.target.value)}
                                  placeholder="Ex: Escola Estadual / Anhembi Morumbi"
                                  className="text-xs h-8 rounded-[5px] mt-0.5"
                                />
                              </div>
                            </div>

                            <div>
                              <Label className="text-[10px] font-bold">Ano de Conclusão / Situação</Label>
                              <Input
                                value={edu.year}
                                onChange={(e) => updateEducation(idx, 'year', e.target.value)}
                                placeholder="Ex: Concluído em 2023 ou Cursando 4º Semestre"
                                className="text-xs h-8 rounded-[5px] mt-0.5"
                              />
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SEÇÃO: CURSOS & CERTIFICAÇÕES ANAC */}
              {editorSection === 'certificados' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                        <Award className="w-4 h-4 text-primary" /> Cursos & Certificações ANAC
                      </h2>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        CCT/CMS ANAC, cursos homologados, Primeiros Socorros e licenças aeronáuticas.
                      </p>
                    </div>

                    <Button
                      size="sm"
                      onClick={addCertificate}
                      className="h-8 px-3 text-xs font-bold gap-1 rounded-[5px] shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" /> Adicionar
                    </Button>
                  </div>

                  {data.certificates.length === 0 ? (
                    <div className="p-8 text-center border border-dashed border-border rounded-[5px] bg-muted/20 space-y-2">
                      <Award className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                      <p className="text-xs font-bold text-foreground">Nenhuma certificação adicionada</p>
                      <p className="text-[11px] text-muted-foreground">Ex: CCT ANAC Comissário de Voo, Curso de Sobrevivência na Selva...</p>
                      <Button size="sm" variant="outline" onClick={addCertificate} className="mt-2 text-xs font-bold rounded-[5px]">
                        <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar Certificação
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {data.certificates.map((cert, idx) => (
                        <Card key={idx} className="rounded-[5px] border-border/80 shadow-xs">
                          <CardContent className="p-3.5 space-y-2.5">
                            <div className="flex justify-between items-center pb-1.5 border-b border-border/60">
                              <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                                <Award className="w-3.5 h-3.5" /> Certificação #{idx + 1}
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeCertificate(idx)}
                                className="h-6 px-2 text-destructive hover:bg-destructive/10 rounded-[5px] text-xs font-semibold gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Excluir
                              </Button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                              <div className="sm:col-span-6">
                                <Label className="text-[10px] font-bold">Nome do Curso / Certificado</Label>
                                <Input
                                  value={cert.name}
                                  onChange={(e) => updateCertificate(idx, 'name', e.target.value)}
                                  placeholder="Ex: CCT ANAC Comissário(a)"
                                  className="text-xs h-8 rounded-[5px] mt-0.5"
                                />
                              </div>
                              <div className="sm:col-span-4">
                                <Label className="text-[10px] font-bold">Órgão Emissor / Escola</Label>
                                <Input
                                  value={cert.issuer}
                                  onChange={(e) => updateCertificate(idx, 'issuer', e.target.value)}
                                  placeholder="Ex: ANAC / Escola de Aviação"
                                  className="text-xs h-8 rounded-[5px] mt-0.5"
                                />
                              </div>
                              <div className="sm:col-span-2">
                                <Label className="text-[10px] font-bold">Ano / Vigência</Label>
                                <Input
                                  value={cert.year}
                                  onChange={(e) => updateCertificate(idx, 'year', e.target.value)}
                                  placeholder="Ex: 2024"
                                  className="text-xs h-8 rounded-[5px] mt-0.5"
                                />
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SEÇÃO: IDIOMAS & COMPETÊNCIAS */}
              {editorSection === 'extras' && (
                <div className="space-y-5">
                  {/* Idiomas */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                          <Globe className="w-4 h-4 text-primary" /> Idiomas
                        </h2>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Idiomas com proficiência informada (Básico a Fluente / ICAO).
                        </p>
                      </div>

                      <Button
                        size="sm"
                        onClick={addLanguage}
                        className="h-8 px-3 text-xs font-bold gap-1 rounded-[5px] shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" /> Adicionar
                      </Button>
                    </div>

                    {data.languages.length === 0 ? (
                      <div className="p-5 text-center border border-dashed border-border rounded-[5px] bg-muted/20">
                        <p className="text-xs text-muted-foreground">Nenhum idioma adicionado ainda.</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {data.languages.map((lang, idx) => (
                          <div key={idx} className="flex gap-2 items-center bg-card p-2 rounded-[5px] border border-border/80">
                            <Input
                              value={lang.name}
                              onChange={(e) => updateLanguage(idx, 'name', e.target.value)}
                              placeholder="Idioma (ex: Inglês, Espanhol)"
                              className="text-xs h-8 flex-1 rounded-[5px]"
                            />
                            <Input
                              value={lang.level}
                              onChange={(e) => updateLanguage(idx, 'level', e.target.value)}
                              placeholder="Nível (ex: Intermediário / ICAO 4)"
                              className="text-xs h-8 flex-1 rounded-[5px]"
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => removeLanguage(idx)}
                              className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-[5px] shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Competências */}
                  <div className="space-y-3 pt-3 border-t border-border/70">
                    <div>
                      <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                        <Star className="w-4 h-4 text-primary" /> Competências & Habilidades
                      </h2>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Habilidades comportamentais e técnicas valorizadas na aviação civil.
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Input
                        value={newSkill}
                        onChange={(e) => setNewSkill(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addSkill()}
                        placeholder="Ex: Segurança Operacional, CRM, Atendimento VIP..."
                        className="text-xs h-8 flex-1 rounded-[5px]"
                      />
                      <Button size="sm" onClick={addSkill} className="h-8 px-4 text-xs font-bold rounded-[5px]">
                        Adicionar
                      </Button>
                    </div>

                    {data.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 p-3 bg-muted/20 border border-border/60 rounded-[5px]">
                        {data.skills.map((skill, idx) => (
                          <Badge key={idx} variant="secondary" className="gap-1.5 text-xs py-1 px-2.5 rounded-[5px]">
                            {skill}
                            <X className="w-3 h-3 cursor-pointer hover:text-destructive transition-colors" onClick={() => removeSkill(idx)} />
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {editorSection === 'modelo' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-[#163E7E]">Modelo de currículo</h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Escolha o formato que melhor representa seu perfil profissional.
                    </p>
                  </div>
                  <div className="space-y-3">
                    {TEMPLATES.map((template) => {
                      const TemplateIcon = template.icon;
                      const isSelected = (data.template || 'ats').toLowerCase() === template.id;

                      return (
                        <button
                          key={template.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => updateField('template', template.id)}
                          className={`flex w-full items-start gap-3 rounded-lg border bg-white p-4 text-left transition-colors ${
                            isSelected
                              ? 'border-[#2563EB] ring-1 ring-[#2563EB]/15'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <TemplateIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-slate-900">{template.name}</span>
                              {isSelected && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2563EB]" />}
                            </span>
                            <span className="mt-1 block text-xs leading-relaxed text-slate-600">{template.desc}</span>
                            <span className="mt-2 inline-flex rounded-full bg-blue-50 px-2 py-1 text-[10px] font-medium text-[#163E7E]">
                              {template.badge}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Navegação entre seções DESKTOP (Voltar / Avançar) */}
              <div className="hidden items-center justify-between border-t border-slate-200 pt-4 md:flex">
                {prevSection ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditorSection(prevSection.id as typeof editorSection)}
                    className="h-8 gap-1.5 rounded-md border-slate-200 px-3 text-xs font-medium"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Voltar
                  </Button>
                ) : <div />}

                <Button
                  size="sm"
                  onClick={handleSaveAndContinue}
                  disabled={saveMutation.isPending}
                  className="h-8 gap-1.5 rounded-md bg-[#2563EB] px-3.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  {saveMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {user
                    ? (nextSection ? 'Salvar e continuar' : 'Concluir edição')
                    : (nextSection ? 'Continuar' : 'Concluir edição')}
                  {nextSection && <ChevronRight className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
            </div>

            {/* ── PAINEL DIREITO: PRÉVIA EM TEMPO REAL (A4) ── */}
            <div
              id="curriculum-preview-panel"
              className={`min-h-0 flex-1 flex-col items-center justify-start overflow-y-auto bg-[#EEF3FA] p-4 sm:p-6 md:flex ${
                mobileEditorView === 'edit' ? 'hidden' : 'flex'
              }`}
            >
              <div className="w-full max-w-[210mm] space-y-3">
                <div className="flex items-center justify-between px-1 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                    Visualização em Tempo Real ({activeTemplateObj?.name || 'Digital / ATS'})
                  </span>
                  <span className="font-mono text-[10px] hidden sm:inline">Formato A4 (210mm × 297mm)</span>
                </div>

                <div className="overflow-hidden rounded-[2px] border border-slate-200 bg-white shadow-lg">
                  <CurriculumPreview data={data} />
                </div>
              </div>
            </div>

          </main>

        {/* ── BARRA FIXA DE AÇÃO NO MOBILE (RODAPÉ) ── */}
        <div className="z-20 flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white/95 p-2.5 pb-[max(env(safe-area-inset-bottom,0px),0.75rem)] backdrop-blur-md md:hidden">
          {mobileEditorView === 'edit' ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => prevSection
                  ? setEditorSection(prevSection.id as typeof editorSection)
                  : setMode('dashboard')}
                className="h-9 flex-1 gap-1 rounded-md border-slate-200 px-2 text-[10px] font-medium text-[#163E7E]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Voltar
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMobileEditorView('preview')}
                className="h-9 flex-1 gap-1 rounded-md border-slate-200 px-2 text-[10px] font-medium text-[#163E7E]"
              >
                <Eye className="h-3.5 w-3.5" />
                Prévia
              </Button>
              <Button
                size="sm"
                onClick={handleSaveAndContinue}
                disabled={saveMutation.isPending}
                className="h-9 flex-[1.35] gap-1 rounded-md bg-[#2563EB] px-2 text-[10px] font-semibold text-white hover:bg-[#1D4ED8]"
              >
                {saveMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span className="text-[9px]">{user ? (nextSection ? 'Salvar e continuar' : 'Concluir') : (nextSection ? 'Continuar' : 'Concluir')}</span>
                {nextSection && <ChevronRight className="h-3.5 w-3.5" />}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMobileEditorView('edit')}
                className="h-9 flex-1 gap-1 rounded-md border-slate-200 px-2 text-[10px] font-medium text-[#163E7E]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Editar
              </Button>
              {user && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => saveMutation.mutate(data)}
                  disabled={saveMutation.isPending}
                  className="h-9 flex-1 gap-1 rounded-md border-slate-200 px-2 text-[10px] font-medium text-[#163E7E]"
                >
                  {saveMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  Salvar
                </Button>
              )}
              <Button
                size="sm"
                onClick={() => handleDownloadPDF()}
                disabled={isDownloadingPDF}
                className="h-9 flex-1 gap-1 rounded-md bg-[#2563EB] px-2 text-[10px] font-semibold text-white hover:bg-[#1D4ED8]"
              >
                {isDownloadingPDF ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                Baixar PDF
              </Button>
            </>
          )}
        </div>
      </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col print:bg-white print:p-0">
      <div className="print:hidden">
        <Header />
      </div>

      <main className="flex-1 container mx-auto px-4 pt-20 sm:pt-24 pb-12 print:p-0 print:m-0">

        {/* Loading */}
        {loadingSaved ? (
          <div className="flex flex-col items-center justify-center py-32 gap-3 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-xs font-semibold">Carregando sua galeria...</p>
          </div>
        ) : (
          <>
            {/* ================================================================ */}
            {/* MODO GALERIA (dashboard)                                          */}
            {/* ================================================================ */}
            {mode === 'dashboard' && (
              <div className="space-y-5 print:hidden">

                {/* Banner da Galeria */}
                <section className="relative isolate overflow-hidden rounded-xl border border-blue-100 bg-gradient-to-br from-sky-50 via-blue-50 to-blue-100 shadow-sm dark:border-blue-900/50 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950">
                  <img
                    src="/images/landing/photo-piloto.png"
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full object-cover object-[center_35%] opacity-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-sky-50/55 via-blue-50/35 to-blue-50/5 dark:from-slate-900/90 dark:via-slate-900/55 dark:to-blue-950/20" />
                  <div className="relative z-10 flex min-h-[150px] items-start justify-between gap-3 p-4 sm:min-h-[190px] sm:items-center sm:px-7 sm:py-6">
                    <div className="max-w-[68%] pt-5 sm:max-w-xl sm:pt-0">
                      <h1 className="text-lg font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                        Meus currículos
                      </h1>
                      <p className="mt-1 max-w-md text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                        Organize, edite e baixe seus currículos em um só lugar.
                      </p>
                    </div>
                    <Button
                      onClick={handleStartNewCurriculum}
                      className="mt-5 h-9 shrink-0 gap-1.5 rounded-lg bg-amber-400 px-3 text-[11px] font-bold text-slate-900 shadow-sm hover:bg-amber-500 sm:mt-0 sm:h-10 sm:gap-2 sm:px-5 sm:text-sm"
                    >
                      <Plus className="h-4 w-4" />
                      Criar currículo
                    </Button>
                  </div>
                </section>

                {isFreePlan && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                    <p className="leading-relaxed">
                      {atCurriculumLimit
                        ? 'Você já usou o currículo incluído no seu plano Gratuito. No Completo, currículos ilimitados.'
                        : 'Seu plano Gratuito inclui 1 currículo com IA. No Completo, currículos ilimitados.'}{' '}
                      <button
                        type="button"
                        onClick={() => navigate('/premium')}
                        className="font-bold underline underline-offset-2 hover:opacity-80"
                      >
                        Conhecer o Completo
                      </button>
                    </p>
                  </div>
                )}

                {savedCurriculums.length > 0 && (
                  <div className="flex items-center gap-3">
                    <div className="relative w-full sm:max-w-sm">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                      <Input
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder="Buscar currículo..."
                        aria-label="Buscar currículo"
                        className="h-10 rounded-lg border-blue-100 bg-white/90 pl-9 text-xs shadow-sm placeholder:text-slate-400 focus-visible:ring-blue-500 dark:border-border dark:bg-card"
                      />
                    </div>
                    <div className="hidden h-px flex-1 bg-blue-100 sm:block dark:bg-border" />
                    <span className="hidden shrink-0 text-xs font-medium text-slate-600 sm:block dark:text-muted-foreground">
                      {visibleCurriculums.length} currículo{visibleCurriculums.length === 1 ? '' : 's'}
                    </span>
                  </div>
                )}

                {/* ─── EMPTY STATE ────────────────────────────────────────── */}
                {savedCurriculums.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-center justify-center py-20 text-center gap-6"
                  >
                    <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                      <FileText className="w-10 h-10 text-primary" />
                    </div>
                    <div className="space-y-2 max-w-sm">
                      <h2 className="text-xl font-black text-foreground">Nenhum currículo ainda</h2>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        Crie seu primeiro currículo profissional em minutos com a ajuda do Mike, nossa IA especializada em aviação civil.
                      </p>
                    </div>
                  </motion.div>
                )}

                {savedCurriculums.length > 0 && visibleCurriculums.length === 0 && (
                  <div className="rounded-xl border border-dashed border-blue-200 bg-blue-50/50 px-4 py-8 text-center dark:border-border dark:bg-card/50">
                    <p className="text-sm font-semibold text-foreground">Nenhum currículo encontrado</p>
                    <p className="mt-1 text-xs text-muted-foreground">Tente buscar por outro nome ou cargo.</p>
                  </div>
                )}

                {/* ─── GALERIA DE CURRÍCULOS ──────────────────────────────── */}
                {visibleCurriculums.length > 0 && (
                  <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 scrollbar-none md:grid md:grid-cols-4 md:overflow-visible md:pb-0">
                    {visibleCurriculums.map((curr, index) => {
                      const templateObj = TEMPLATES.find(t => t.id === (curr.template || 'ats').toLowerCase());

                      return (
                        <motion.div
                          key={curr.id}
                          initial={{ opacity: 0, scale: 0.97 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.2 }}
                          className={`group relative flex min-h-[190px] flex-[0_0_46%] snap-start flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg md:min-w-0 md:flex-auto ${
                            index === 0
                              ? 'border-blue-500 shadow-blue-100/70 dark:shadow-blue-950/30'
                              : 'border-blue-100 hover:border-blue-300 dark:border-border dark:hover:border-blue-800'
                          }`}
                        >
                          <div className="flex flex-1 flex-col p-3 sm:p-4">
                            <div className="mb-2 flex min-h-5 items-center pr-7">
                              {index === 0 && (
                                <Badge className="h-5 gap-1 rounded-full border-0 bg-blue-100 px-2 text-[9px] font-bold text-blue-700 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300">
                                  <Clock className="h-3 w-3" />
                                  Mais recente
                                </Badge>
                              )}
                            </div>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Mais opções para ${curr.profession || 'currículo'}`}
                                  className="absolute right-1.5 top-1.5 h-7 w-7 rounded-full text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:text-muted-foreground dark:hover:bg-muted"
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="min-w-36 rounded-lg">
                                <DropdownMenuItem
                                  onSelect={() => {
                                    if (window.confirm(`Excluir o currículo "${curr.profession || 'selecionado'}"?`)) {
                                      deleteMutation.mutate(curr);
                                    }
                                  }}
                                  className="gap-2 text-destructive focus:text-destructive"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  Excluir currículo
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>

                            <h3 className="line-clamp-2 min-h-10 text-[13px] font-black leading-snug text-slate-900 dark:text-foreground sm:text-base">
                              {curr.profession || 'Sem cargo definido'}
                            </h3>
                            <p className="mt-1 truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-muted-foreground sm:text-[11px]">
                              {curr.full_name}
                            </p>
                            <p className="mt-1 truncate text-[9px] font-medium text-slate-500 dark:text-muted-foreground sm:text-[10px]">
                              Modelo {templateObj?.name || 'Digital / ATS'}
                            </p>

                            {(curr.city || curr.email) && (
                              <div className="mt-1 space-y-0.5 text-[9px] text-slate-500 dark:text-muted-foreground sm:text-[10px]">
                                {curr.city && <p className="flex items-center gap-1 truncate"><MapPin className="h-3 w-3 shrink-0" />{curr.city}</p>}
                                {curr.email && <p className="flex items-center gap-1 truncate"><Mail className="h-3 w-3 shrink-0" />{curr.email}</p>}
                              </div>
                            )}

                            {curr.updated_at && (
                              <p className="mt-auto flex items-center gap-1 pt-3 text-[9px] leading-tight text-slate-500 dark:text-muted-foreground sm:text-[10px]">
                                <Clock className="h-3 w-3 shrink-0" />
                                <span>Atualizado em {format(new Date(curr.updated_at), 'dd/MM/yyyy', { locale: ptBR })}</span>
                              </p>
                            )}

                            <div className="mt-2 flex items-center gap-1.5 border-t border-blue-100 pt-2 dark:border-border">
                              <Button
                                size="sm"
                                onClick={() => setPreviewModalCurriculum(curr)}
                                variant="outline"
                                className="h-7 min-w-0 flex-1 gap-1 rounded-md border-blue-200 px-1.5 text-[9px] font-bold text-blue-700 hover:bg-blue-50 hover:text-blue-800 dark:border-border dark:text-blue-300 dark:hover:bg-muted sm:h-8 sm:gap-1.5 sm:px-2 sm:text-[11px]"
                              >
                                <Eye className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" /> Visualizar
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => { setData(curr); setMode('editor'); }}
                                className="h-7 min-w-0 flex-1 gap-1 rounded-md bg-[#2563EB] px-1.5 text-[9px] font-bold text-white hover:bg-[#1D4ED8] sm:h-8 sm:gap-1.5 sm:px-2 sm:text-[11px]"
                              >
                                <Edit3 className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" /> Editar
                              </Button>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Modal de Pré-visualização */}
      {previewModalCurriculum && (
        <Dialog open={!!previewModalCurriculum} onOpenChange={(open) => !open && setPreviewModalCurriculum(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-6 rounded-[5px]">
            <DialogHeader className="pb-3 border-b border-border">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-lg font-black text-foreground">
                    {previewModalCurriculum.profession || 'Pré-visualização do Currículo'}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground">
                    {previewModalCurriculum.full_name} • Modelo {TEMPLATES.find(t => t.id === (previewModalCurriculum.template || 'ats').toLowerCase())?.name}
                  </DialogDescription>
                </div>
                <Button
                  size="sm"
                  disabled={isDownloadingPDF}
                  onClick={() => handleDownloadPDF(previewModalCurriculum)}
                  className="gap-2 font-bold text-xs bg-primary text-primary-foreground hover:bg-primary/90 rounded-[5px]"
                >
                  {isDownloadingPDF ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  Baixar PDF
                </Button>
              </div>
            </DialogHeader>
            <div id="curriculum-preview-modal-element" className="py-4 bg-white">
              <CurriculumPreview data={previewModalCurriculum} />
            </div>
          </DialogContent>
        </Dialog>
      )}

      <div className="print:hidden">
        <Footer />
      </div>
    </div>
  );
}

import React, { useRef, useState } from 'react';
import Papa from 'papaparse';
import {
  useCareerGuides,
  useCreateCareerGuide,
  useCreateGuideSteps,
  useUpdateCareerGuide,
  useDeleteCareerGuide,
  useCareerGuideWithSteps,
  type CareerGuideStepInput,
  useUpsertGuideStep,
  useDeleteGuideStep,
} from '@/hooks/useCareerGuides';
import { useSimuladoOptions } from '@/hooks/useGuiaEtapas';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel, SelectSeparator } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  Loader2, Plus, Trash2, Save, ArrowLeft, Edit, ChevronDown, ChevronUp, X, BookOpen, Layers, GraduationCap,
  FileSpreadsheet, Upload, Download,
} from 'lucide-react';

type CsvImportMode = 'new-guides' | 'existing-guide';
type GuideCsvRow = Record<string, string | undefined>;

const guideCsvTemplate = [{
  guide_title: 'Guia de exemplo',
  guide_description: 'Descrição geral do guia',
  guide_category: 'comissaria',
  step_title: 'Primeira etapa',
  step_description: 'Instruções adicionais da etapa',
  estimated_time: '1 dia',
  estimated_cost: 'R$ 0,00',
  what_is: 'Explique o que é esta etapa',
  why_it_matters: 'Explique por que esta etapa importa',
  action_items: 'Confirmar os requisitos|Separar os documentos',
  useful_links: 'ANAC::https://www.gov.br/anac',
  mike_tip: 'Uma dica prática do Mike',
}];

function csvValue(row: GuideCsvRow, key: string) {
  return (row[key] || '').trim();
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object' && 'message' in error) return String(error.message);
  return 'Ocorreu um erro inesperado.';
}

function useMicrocourseOptions() {
  return useQuery({
    queryKey: ['microcourse-options'],
    queryFn: async () => {
      const { data, error } = await supabase.from('microcourses').select('id, title').eq('is_active', true).order('display_order');
      if (error) throw error;
      return data || [];
    },
  });
}

interface StepForm {
  id?: string;
  title: string;
  description: string;
  estimated_time: string;
  estimated_cost: string;
  what_is: string;
  why_it_matters: string;
  action_items: string[];
  useful_links: { title: string; url: string }[];
  mike_tip: string;
  simulado_ids: string[];
  microcourse_ids: string[];
}

export function CareerGuidesManager() {
  const { data: guides, isLoading } = useCareerGuides();
  const createGuide = useCreateCareerGuide();
  const createGuideSteps = useCreateGuideSteps();
  const updateGuide = useUpdateCareerGuide();
  const deleteGuide = useDeleteCareerGuide();
  const [isCsvImportOpen, setIsCsvImportOpen] = useState(false);
  const [csvImportMode, setCsvImportMode] = useState<CsvImportMode>('new-guides');
  const [csvImportGuideId, setCsvImportGuideId] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [isImportingCsv, setIsImportingCsv] = useState(false);
  const csvFileInput = useRef<HTMLInputElement>(null);
  const { data: selectedImportGuide, isLoading: isLoadingImportGuide } =
    useCareerGuideWithSteps(csvImportGuideId || undefined);

  const [showForm, setShowForm] = useState(false);
  const [editingGuideId, setEditingGuideId] = useState<string | null>(null);
  const [editingGuide, setEditingGuide] = useState<any | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formCategory, setFormCategory] = useState('geral');

  const downloadCsvTemplate = () => {
    const csv = Papa.unparse(guideCsvTemplate);
    const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'modelo-guias-de-carreira.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const closeCsvImport = (open: boolean) => {
    if (!open && isImportingCsv) return;
    setIsCsvImportOpen(open);
    if (!open) {
      setCsvFile(null);
      if (csvFileInput.current) csvFileInput.current.value = '';
    }
  };

  const handleCsvImport = async () => {
    if (!csvFile) {
      toast.error('Selecione um arquivo CSV.');
      return;
    }
    if (csvImportMode === 'existing-guide' && !csvImportGuideId) {
      toast.error('Selecione o guia que receberá as etapas.');
      return;
    }
    if (csvImportMode === 'existing-guide' && isLoadingImportGuide) {
      toast.error('Aguarde o carregamento das etapas do guia.');
      return;
    }

    setIsImportingCsv(true);
    let importedGuideCount = 0;
    let importedStepCount = 0;

    try {
      const parsed = await new Promise<Papa.ParseResult<GuideCsvRow>>((resolve, reject) => {
        Papa.parse<GuideCsvRow>(csvFile, {
          header: true,
          skipEmptyLines: 'greedy',
          transformHeader: header => header.trim().toLowerCase(),
          complete: resolve,
          error: reject,
        });
      });

      if (parsed.errors.length) {
        throw new Error(`CSV inválido: ${parsed.errors[0].message}`);
      }

      const headers = parsed.meta.fields || [];
      if (!headers.includes('step_title')) {
        throw new Error('O CSV precisa conter a coluna "step_title". Baixe o modelo para conferir os cabeçalhos.');
      }
      if (csvImportMode === 'new-guides' && !headers.includes('guide_title')) {
        throw new Error('Para criar guias novos, o CSV precisa conter a coluna "guide_title".');
      }
      if (!parsed.data.length) {
        throw new Error('O arquivo CSV não contém linhas para importar.');
      }

      const validCategories = new Set(['comissaria', 'piloto', 'mecanico', 'geral']);
      const rows = parsed.data.map((row, index) => {
        const stepTitle = csvValue(row, 'step_title');
        const guideTitle = csvValue(row, 'guide_title');
        const categoryValue = csvValue(row, 'guide_category').toLowerCase();
        const lineNumber = index + 2;

        if (!stepTitle) throw new Error(`Informe o título da etapa na linha ${lineNumber}.`);
        if (csvImportMode === 'new-guides' && !guideTitle) {
          throw new Error(`Informe o título do guia na linha ${lineNumber}.`);
        }
        if (categoryValue && !validCategories.has(categoryValue)) {
          throw new Error(`Categoria inválida na linha ${lineNumber}. Use comissaria, piloto, mecanico ou geral.`);
        }

        const actionItems = csvValue(row, 'action_items')
          .split('|')
          .map(item => item.trim())
          .filter(Boolean);
        const usefulLinks = csvValue(row, 'useful_links')
          .split('|')
          .map(entry => entry.trim())
          .filter(Boolean)
          .map(entry => {
            const separator = entry.indexOf('::');
            if (separator <= 0) {
              throw new Error(`Link inválido na linha ${lineNumber}. Use Nome do link::https://endereco.`);
            }
            const title = entry.slice(0, separator).trim();
            const url = entry.slice(separator + 2).trim();
            if (!title || !/^https?:\/\//i.test(url)) {
              throw new Error(`Link inválido na linha ${lineNumber}. Use um nome e uma URL http(s) válida.`);
            }
            return { title, url };
          });

        return {
          guideTitle,
          guideDescription: csvValue(row, 'guide_description'),
          guideCategory: categoryValue,
          step: {
            title: stepTitle,
            description: csvValue(row, 'step_description') || null,
            estimated_time: csvValue(row, 'estimated_time') || null,
            estimated_cost: csvValue(row, 'estimated_cost') || null,
            what_is: csvValue(row, 'what_is') || null,
            why_it_matters: csvValue(row, 'why_it_matters') || null,
            action_items: actionItems,
            useful_links: usefulLinks,
            mike_tip: csvValue(row, 'mike_tip') || null,
            simulado_ids: [],
            microcourse_ids: [],
          },
        };
      });

      if (csvImportMode === 'existing-guide') {
        if (!selectedImportGuide) throw new Error('Não foi possível carregar o guia selecionado.');
        const nextStepOrder = (selectedImportGuide.steps || []).reduce(
          (highestOrder, step) => Math.max(highestOrder, step.step_order),
          -1,
        ) + 1;
        const steps: CareerGuideStepInput[] = rows.map((row, index) => ({
          guide_id: csvImportGuideId,
          ...row.step,
          step_order: nextStepOrder + index,
        }));
        await createGuideSteps.mutateAsync(steps);
        importedStepCount = steps.length;
      } else {
        const groups = new Map<string, {
          title: string;
          description: string;
          category: string;
          steps: typeof rows;
        }>();

        for (const row of rows) {
          const key = row.guideTitle.toLocaleLowerCase();
          const existingGuide = guides?.find(guide => guide.title.trim().toLocaleLowerCase() === key);
          if (existingGuide) {
            throw new Error(`O guia "${row.guideTitle}" já existe. Use o modo "Etapas de um guia existente".`);
          }
          const group = groups.get(key);
          if (!group) {
            groups.set(key, {
              title: row.guideTitle,
              description: row.guideDescription,
              category: row.guideCategory,
              steps: [row],
            });
            continue;
          }
          if (group.description && row.guideDescription && group.description !== row.guideDescription) {
            throw new Error(`A descrição do guia "${row.guideTitle}" diverge entre as linhas do CSV.`);
          }
          if (group.category && row.guideCategory && group.category !== row.guideCategory) {
            throw new Error(`A categoria do guia "${row.guideTitle}" diverge entre as linhas do CSV.`);
          }
          if (!group.description) group.description = row.guideDescription;
          if (!group.category) group.category = row.guideCategory;
          group.steps.push(row);
        }

        for (const group of groups.values()) {
          const guide = await createGuide.mutateAsync({
            title: group.title,
            description: group.description,
            category: group.category || 'geral',
          });
          importedGuideCount += 1;

          const steps: CareerGuideStepInput[] = group.steps.map((row, index) => ({
            guide_id: guide.id,
            ...row.step,
            step_order: index,
          }));
          try {
            await createGuideSteps.mutateAsync(steps);
            importedStepCount += steps.length;
          } catch (error) {
            try {
              await deleteGuide.mutateAsync(guide.id);
              importedGuideCount -= 1;
            } catch (rollbackError) {
              throw new Error(
                `Falha ao importar etapas do guia "${group.title}" e também ao remover o guia incompleto: ${getErrorMessage(rollbackError)}`,
              );
            }
            throw error;
          }
        }
      }

      toast.success(
        csvImportMode === 'new-guides'
          ? `${importedGuideCount} guia(s) e ${importedStepCount} etapa(s) importados.`
          : `${importedStepCount} etapa(s) adicionadas ao guia.`,
      );
      setIsCsvImportOpen(false);
      setCsvFile(null);
      if (csvFileInput.current) csvFileInput.current.value = '';
    } catch (error) {
      const partialResult = importedGuideCount || importedStepCount
        ? ` Importação parcial: ${importedGuideCount} guia(s) e ${importedStepCount} etapa(s) concluídos.`
        : '';
      toast.error(`${getErrorMessage(error)}${partialResult}`);
      console.error('Falha ao importar guias do CSV:', error);
    } finally {
      setIsImportingCsv(false);
    }
  };

  const handleCreate = async () => {
    if (!formTitle.trim()) return toast.error('Título obrigatório');
    try {
      await createGuide.mutateAsync({ 
        title: formTitle.trim(), 
        description: formDesc.trim(),
        category: formCategory 
      });
      toast.success('Guia criado!');
      setShowForm(false);
      setFormTitle('');
      setFormDesc('');
      setFormCategory('geral');
    } catch { toast.error('Erro ao criar guia'); }
  };

  const handleStartEdit = (guide: any) => {
    setEditingGuide(guide);
    setFormTitle(guide.title);
    setFormDesc(guide.description || '');
    setFormCategory(guide.category || 'geral');
    setShowForm(false);
  };

  const handleUpdateDetails = async () => {
    if (!editingGuide) return;
    if (!formTitle.trim()) return toast.error('Título obrigatório');
    try {
      await updateGuide.mutateAsync({
        id: editingGuide.id,
        title: formTitle.trim(),
        description: formDesc.trim(),
        category: formCategory
      });
      toast.success('Guia atualizado!');
      setEditingGuide(null);
      setFormTitle('');
      setFormDesc('');
      setFormCategory('geral');
    } catch { toast.error('Erro ao atualizar guia'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir este guia e todas suas etapas?')) return;
    try {
      await deleteGuide.mutateAsync(id);
      toast.success('Guia excluído');
    } catch { toast.error('Erro ao excluir'); }
  };

  const handleToggleActive = async (id: string, current: boolean) => {
    try {
      await updateGuide.mutateAsync({ id, is_active: !current });
      toast.success(!current ? 'Guia ativado' : 'Guia desativado');
    } catch { toast.error('Erro ao atualizar'); }
  };

  if (editingGuideId) {
    return <GuideStepsEditor guideId={editingGuideId} onBack={() => setEditingGuideId(null)} />;
  }

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-foreground">Guias de Carreira</h2>
          <p className="text-sm text-muted-foreground">Crie e gerencie guias com etapas sequenciais.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" onClick={() => setIsCsvImportOpen(true)} className="w-full sm:w-auto shrink-0">
            <Upload className="w-4 h-4 mr-2" />Importar CSV
          </Button>
          <Button onClick={() => { setShowForm(!showForm); setEditingGuide(null); setFormTitle(''); setFormDesc(''); setFormCategory('geral'); }} className="w-full sm:w-auto shrink-0">
            <Plus className="w-4 h-4 mr-2" />Novo Guia
          </Button>
        </div>
      </div>

      <Dialog open={isCsvImportOpen} onOpenChange={closeCsvImport}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Importar guias por CSV</DialogTitle>
            <DialogDescription>
              Importe novos guias com etapas ou acrescente etapas a um guia existente.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>O que deseja importar?</Label>
              <Select
                value={csvImportMode}
                onValueChange={value => {
                  if (value === 'new-guides' || value === 'existing-guide') setCsvImportMode(value);
                }}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="new-guides">Criar guias novos e suas etapas</SelectItem>
                  <SelectItem value="existing-guide">Adicionar etapas a um guia existente</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {csvImportMode === 'existing-guide' && (
              <div className="space-y-2">
                <Label>Guia que receberá as etapas</Label>
                <Select value={csvImportGuideId || undefined} onValueChange={setCsvImportGuideId}>
                  <SelectTrigger><SelectValue placeholder="Selecione um guia..." /></SelectTrigger>
                  <SelectContent>
                    {guides?.map(guide => (
                      <SelectItem key={guide.id} value={guide.id}>{guide.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
              <p>Use uma linha por etapa e baixe o modelo para conferir os nomes das colunas. Em “Criar guias novos”, repita os dados do guia em cada etapa.</p>
              <p className="mt-2"><strong>Ações:</strong> separe cada item com <code>|</code>. <strong>Links:</strong> use <code>Nome::https://url</code> e separe vários com <code>|</code>.</p>
              <p className="mt-2">O título da etapa é obrigatório. Os demais campos podem ficar vazios e não serão exibidos no guia.</p>
            </div>

            <input
              ref={csvFileInput}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={event => setCsvFile(event.target.files?.[0] || null)}
            />
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                className="min-w-0 flex-1 justify-start"
                onClick={() => csvFileInput.current?.click()}
                disabled={isImportingCsv}
              >
                <FileSpreadsheet className="mr-2 h-4 w-4 shrink-0" />
                <span className="truncate">{csvFile?.name || 'Selecionar arquivo CSV'}</span>
              </Button>
              <Button type="button" variant="ghost" onClick={downloadCsvTemplate} disabled={isImportingCsv}>
                <Download className="mr-2 h-4 w-4" />Baixar modelo
              </Button>
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-3">
              <Button type="button" variant="ghost" onClick={() => closeCsvImport(false)} disabled={isImportingCsv}>
                Cancelar
              </Button>
              <Button type="button" onClick={handleCsvImport} disabled={isImportingCsv || !csvFile}>
                {isImportingCsv ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                Importar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {(showForm || editingGuide) && (
        <Card className="border-primary bg-card">
          <CardHeader>
            <CardTitle className="text-lg text-primary">
              {editingGuide ? 'Editar Guia de Carreira' : 'Novo Guia de Carreira'}
            </CardTitle>
            <CardDescription>
              {editingGuide ? 'Atualize as informações principais do guia.' : 'Preencha as informações básicas para criar o novo guia.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-0">
            <div>
              <Label>Título do Guia</Label>
              <Input value={formTitle} onChange={e => setFormTitle(e.target.value)} placeholder="Ex: Como ser Comissário de Bordo" />
            </div>
            <div>
              <Label>Descrição</Label>
              <Textarea value={formDesc} onChange={e => setFormDesc(e.target.value)} placeholder="Descrição geral do guia..." />
            </div>
            <div>
              <Label>Categoria / Tópico</Label>
              <Select value={formCategory} onValueChange={setFormCategory}>
                <SelectTrigger className="w-full bg-background border-border rounded-[5px]">
                  <SelectValue placeholder="Selecione a categoria..." />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  <SelectItem value="comissaria">✈️ Comissários</SelectItem>
                  <SelectItem value="piloto">🛫 Pilotos</SelectItem>
                  <SelectItem value="mecanico">🔧 Mecânicos</SelectItem>
                  <SelectItem value="geral">📚 Geral / Dicas</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <Button variant="ghost" onClick={() => { setShowForm(false); setEditingGuide(null); setFormTitle(''); setFormDesc(''); setFormCategory('geral'); }}>
                Cancelar
              </Button>
              {editingGuide ? (
                <Button onClick={handleUpdateDetails} disabled={updateGuide.isPending}>
                  {updateGuide.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  <Save className="w-4 h-4 mr-2" />Salvar
                </Button>
              ) : (
                <Button onClick={handleCreate} disabled={createGuide.isPending}>
                  {createGuide.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  <Save className="w-4 h-4 mr-2" />Criar
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {guides?.length === 0 && (
          <p className="text-center text-muted-foreground py-12">Nenhum guia criado ainda.</p>
        )}
        {guides?.map(guide => (
          <Card key={guide.id}>
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <CardTitle className="text-base sm:text-lg font-bold text-foreground">
                      {guide.title}
                    </CardTitle>
                    <Badge variant={guide.is_active ? 'default' : 'secondary'} className="text-xs shrink-0 rounded-[5px]">
                      {guide.is_active ? 'Ativo' : 'Inativo'}
                    </Badge>
                    <Badge variant="outline" className="text-xs shrink-0 bg-primary/5 border-primary/20 text-primary rounded-[5px]">
                      {guide.category === 'comissaria' && '✈️ Comissários'}
                      {guide.category === 'piloto' && '🛫 Pilotos'}
                      {guide.category === 'mecanico' && '🔧 Mecânicos'}
                      {(!guide.category || guide.category === 'geral') && '📚 Geral / Dicas'}
                    </Badge>
                  </div>
                  {guide.description && <CardDescription className="mt-1.5 leading-relaxed line-clamp-2">{guide.description}</CardDescription>}
                </div>
                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 pt-3 sm:pt-0 border-t border-border/50 sm:border-0 w-full sm:w-auto shrink-0 mt-2 sm:mt-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Status:
                    </span>
                    <Switch checked={guide.is_active} onCheckedChange={() => handleToggleActive(guide.id, guide.is_active)} />
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleStartEdit(guide)} className="h-9 px-2.5 rounded-[5px]">
                      <Edit className="w-4 h-4 mr-1.5" />Editar
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setEditingGuideId(guide.id)} className="h-9 px-2.5 rounded-[5px] bg-primary/5 hover:bg-primary/10 border-primary/10">
                      <Layers className="w-4 h-4 mr-1.5 text-primary" />Etapas
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(guide.id)} className="text-destructive hover:bg-destructive/10 h-9 w-9 p-0 rounded-[5px]">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}

function GuideStepsEditor({ guideId, onBack }: { guideId: string; onBack: () => void }) {
  const { data: guide, isLoading } = useCareerGuideWithSteps(guideId);
  const { data: simuladoOptions } = useSimuladoOptions();
  const { data: microcourseOptions } = useMicrocourseOptions();
  const upsertStep = useUpsertGuideStep();
  const deleteStep = useDeleteGuideStep();

  const [editingStep, setEditingStep] = useState<StepForm | null>(null);
  const [isNew, setIsNew] = useState(false);

  const handleAddStep = () => {
    setIsNew(true);
    setEditingStep({
      title: '',
      description: '',
      estimated_time: '',
      estimated_cost: '',
      what_is: '',
      why_it_matters: '',
      action_items: [],
      useful_links: [],
      mike_tip: '',
      simulado_ids: [],
      microcourse_ids: [],
    });
  };

  const handleEditStep = (step: any) => {
    setIsNew(false);
    setEditingStep({
      id: step.id,
      title: step.title,
      description: step.description || '',
      estimated_time: step.estimated_time || '',
      estimated_cost: step.estimated_cost || '',
      what_is: step.what_is || '',
      why_it_matters: step.why_it_matters || '',
      action_items: step.action_items || [],
      useful_links: step.useful_links || [],
      mike_tip: step.mike_tip || '',
      simulado_ids: step.simulado_ids || [],
      microcourse_ids: step.microcourse_ids || [],
    });
  };

  const handleSaveStep = async () => {
    if (!editingStep?.title.trim()) return toast.error('Título da etapa obrigatório');
    const hasInvalidLink = editingStep.useful_links.some(link => {
      const title = link.title.trim();
      const url = link.url.trim();
      return (title || url) && (!title || !/^https?:\/\//i.test(url));
    });
    if (hasInvalidLink) return toast.error('Preencha o nome e uma URL http(s) válida para cada link.');
    try {
      await upsertStep.mutateAsync({
        id: editingStep.id,
        guide_id: guideId,
        title: editingStep.title.trim(),
        description: editingStep.description.trim(),
        estimated_time: editingStep.estimated_time.trim(),
        estimated_cost: editingStep.estimated_cost.trim(),
        what_is: editingStep.what_is.trim(),
        why_it_matters: editingStep.why_it_matters.trim(),
        action_items: editingStep.action_items.map(item => item.trim()).filter(Boolean),
        useful_links: editingStep.useful_links
          .map(link => ({ title: link.title.trim(), url: link.url.trim() }))
          .filter(link => link.title && link.url),
        mike_tip: editingStep.mike_tip.trim(),
        step_order: isNew ? (guide?.steps?.length || 0) : (guide?.steps?.findIndex(s => s.id === editingStep.id) ?? 0),
        simulado_ids: editingStep.simulado_ids,
        microcourse_ids: editingStep.microcourse_ids,
      });
      toast.success(isNew ? 'Etapa adicionada!' : 'Etapa atualizada!');
      setEditingStep(null);
    } catch { toast.error('Erro ao salvar etapa'); }
  };

  const handleDeleteStep = async (id: string) => {
    if (!confirm('Excluir esta etapa?')) return;
    try {
      await deleteStep.mutateAsync({ id, guide_id: guideId });
      toast.success('Etapa excluída');
    } catch { toast.error('Erro ao excluir'); }
  };

  const addSimulado = (value: string) => {
    if (!editingStep || !value || value === 'none') return;
    const parts = value.split(':');
    const idWithMode = parts.slice(1).join(':');
    if (!editingStep.simulado_ids.includes(idWithMode)) {
      setEditingStep({ ...editingStep, simulado_ids: [...editingStep.simulado_ids, idWithMode] });
    }
  };

  const removeSimulado = (id: string) => {
    if (!editingStep) return;
    setEditingStep({ ...editingStep, simulado_ids: editingStep.simulado_ids.filter(s => s !== id) });
  };

  const addMicrocourse = (value: string) => {
    if (!editingStep || !value || value === 'none') return;
    if (!editingStep.microcourse_ids.includes(value)) {
      setEditingStep({ ...editingStep, microcourse_ids: [...editingStep.microcourse_ids, value] });
    }
  };

  const removeMicrocourse = (id: string) => {
    if (!editingStep) return;
    setEditingStep({ ...editingStep, microcourse_ids: editingStep.microcourse_ids.filter(m => m !== id) });
  };

  const getSimuladoLabel = (item: string) => {
    const [id, mode] = item.split(':');
    const opt = simuladoOptions?.find(o => o.id === id);
    if (!opt) return id.substring(0, 8);
    const baseName = opt.type === 'subcategory' && opt.parentName ? `${opt.parentName} - ${opt.name}` : opt.name;
    if (mode === 'banca_anac') return `${baseName} (Modo Banca)`;
    if (mode === 'livre') return `${baseName} (Modo Livre)`;
    if (mode === 'bloco') return `${baseName} (Modo Bloco)`;
    return baseName;
  };

  const getMicrocourseLabel = (id: string) => {
    return microcourseOptions?.find(m => m.id === id)?.title || id.substring(0, 8);
  };

  const renderStepForm = () => {
    if (!editingStep) return null;

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const textarea = e.currentTarget;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = editingStep.description.substring(start, end);
        
        const url = window.prompt('Digite a URL de destino:');
        if (url) {
          const textToInsert = `[${selectedText || 'clique aqui'}](${url})`;
          const newDescription = 
            editingStep.description.substring(0, start) + 
            textToInsert + 
            editingStep.description.substring(end);
          
          setEditingStep({ ...editingStep, description: newDescription });
          
          setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(start + textToInsert.length, start + textToInsert.length);
          }, 10);
        }
      }
    };

    return (
      <Card className="bg-muted/50 border-primary">
        <CardContent className="pt-6 space-y-4">
          <h3 className="font-semibold text-primary">{isNew ? 'Nova Etapa' : 'Editar Etapa'}</h3>
          <div>
            <Label>Título da Etapa</Label>
            <Input value={editingStep.title} onChange={e => setEditingStep({ ...editingStep, title: e.target.value })} placeholder="Ex: Inscrição no processo seletivo" />
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <Label>Descrição / Instruções</Label>
              <span className="text-[10px] text-muted-foreground">Selecione texto e pressione <kbd className="px-1 border rounded bg-background">Ctrl</kbd> + <kbd className="px-1 border rounded bg-background">K</kbd> para link</span>
            </div>
            <Textarea 
              value={editingStep.description} 
              onChange={e => setEditingStep({ ...editingStep, description: e.target.value })} 
              onKeyDown={handleKeyDown}
              placeholder="O que o aluno deve fazer nesta etapa..." 
              rows={4} 
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Tempo estimado</Label>
              <Input value={editingStep.estimated_time} onChange={e => setEditingStep({ ...editingStep, estimated_time: e.target.value })} placeholder="Ex.: 1 dia" />
            </div>
            <div>
              <Label>Custo estimado</Label>
              <Input value={editingStep.estimated_cost} onChange={e => setEditingStep({ ...editingStep, estimated_cost: e.target.value })} placeholder="Ex.: R$ 0,00" />
            </div>
          </div>
          <div>
            <Label>O que é</Label>
            <Textarea value={editingStep.what_is} onChange={e => setEditingStep({ ...editingStep, what_is: e.target.value })} placeholder="Explique o que é esta etapa..." rows={3} />
          </div>
          <div>
            <Label>Por que importa</Label>
            <Textarea value={editingStep.why_it_matters} onChange={e => setEditingStep({ ...editingStep, why_it_matters: e.target.value })} placeholder="Explique por que esta etapa é importante..." rows={3} />
          </div>
          <div className="space-y-2">
            <Label>O que fazer</Label>
            {editingStep.action_items.map((item, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  value={item}
                  onChange={e => setEditingStep({
                    ...editingStep,
                    action_items: editingStep.action_items.map((current, itemIndex) => itemIndex === index ? e.target.value : current),
                  })}
                  placeholder={`Ação ${index + 1}`}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Remover ação"
                  onClick={() => setEditingStep({ ...editingStep, action_items: editingStep.action_items.filter((_, itemIndex) => itemIndex !== index) })}
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setEditingStep({ ...editingStep, action_items: [...editingStep.action_items, ''] })}>
              <Plus className="w-4 h-4 mr-2" />Adicionar ação
            </Button>
            <p className="text-xs text-muted-foreground">O status da etapa será concluído automaticamente quando o usuário marcar todas as ações.</p>
          </div>
          <div className="space-y-2">
            <Label>Links úteis</Label>
            {editingStep.useful_links.map((link, index) => (
              <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <Input
                  value={link.title}
                  onChange={e => setEditingStep({
                    ...editingStep,
                    useful_links: editingStep.useful_links.map((current, linkIndex) => linkIndex === index ? { ...current, title: e.target.value } : current),
                  })}
                  placeholder="Nome do link"
                />
                <Input
                  value={link.url}
                  onChange={e => setEditingStep({
                    ...editingStep,
                    useful_links: editingStep.useful_links.map((current, linkIndex) => linkIndex === index ? { ...current, url: e.target.value } : current),
                  })}
                  placeholder="https://..."
                  type="url"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Remover link"
                  onClick={() => setEditingStep({ ...editingStep, useful_links: editingStep.useful_links.filter((_, linkIndex) => linkIndex !== index) })}
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setEditingStep({ ...editingStep, useful_links: [...editingStep.useful_links, { title: '', url: '' }] })}>
              <Plus className="w-4 h-4 mr-2" />Adicionar link
            </Button>
          </div>
          <div>
            <Label>Dica do Mike</Label>
            <Textarea value={editingStep.mike_tip} onChange={e => setEditingStep({ ...editingStep, mike_tip: e.target.value })} placeholder="Uma dica para orientar o aluno..." rows={3} />
          </div>

          {/* Simulados */}
          <div>
            <Label className="text-sm">Simulados Associados</Label>
            <div className="flex flex-wrap gap-1 mb-2">
              {editingStep.simulado_ids.map(id => (
                <Badge key={id} variant="secondary" className="flex items-center gap-1">
                  <BookOpen className="w-3 h-3" />{getSimuladoLabel(id)}
                  <button onClick={() => removeSimulado(id)} className="ml-1 hover:text-destructive"><X className="w-3 h-3" /></button>
                </Badge>
              ))}
            </div>
            <Select onValueChange={addSimulado}>
              <SelectTrigger className="max-w-md"><SelectValue placeholder="Adicionar simulado..." /></SelectTrigger>
              <SelectContent className="max-h-80">
                <SelectItem value="none">Selecione um simulado ou bloco...</SelectItem>
                
                {/* Grupos de Categorias / Simulados Completos */}
                {simuladoOptions?.some(o => o.type === 'category') && (
                  <SelectGroup>
                    <SelectLabel className="text-xs font-bold text-primary uppercase tracking-wider">📚 Simulados Completos por Carreira</SelectLabel>
                    {simuladoOptions
                      .filter(o => o.type === 'category')
                      .map(o => (
                        <React.Fragment key={o.id}>
                          <SelectItem value={`category:${o.id}`} disabled={editingStep.simulado_ids.includes(o.id)}>
                            {o.name} (Padrão)
                          </SelectItem>
                          {o.activeModes?.includes('banca_anac') && (
                            <SelectItem value={`category:${o.id}:banca_anac`} disabled={editingStep.simulado_ids.includes(`${o.id}:banca_anac`)}>
                              {o.name} (Modo Banca ANAC)
                            </SelectItem>
                          )}
                          {o.activeModes?.includes('livre') && (
                            <SelectItem value={`category:${o.id}:livre`} disabled={editingStep.simulado_ids.includes(`${o.id}:livre`)}>
                              {o.name} (Modo Livre)
                            </SelectItem>
                          )}
                          {o.activeModes?.includes('bloco') && (
                            <SelectItem value={`category:${o.id}:bloco`} disabled={editingStep.simulado_ids.includes(`${o.id}:bloco`)}>
                              {o.name} (Todos os Blocos)
                            </SelectItem>
                          )}
                        </React.Fragment>
                      ))}
                  </SelectGroup>
                )}

                <SelectSeparator />

                {/* Grupos de Subcategorias / Blocos Específicos */}
                {simuladoOptions?.some(o => o.type === 'subcategory') && (
                  <SelectGroup>
                    <SelectLabel className="text-xs font-bold text-amber-500 uppercase tracking-wider">📋 Blocos & Matérias Específicas</SelectLabel>
                    {simuladoOptions
                      .filter(o => o.type === 'subcategory')
                      .map(o => {
                        const fullName = o.parentName ? `${o.parentName} → ${o.name}` : o.name;
                        return (
                          <React.Fragment key={o.id}>
                            <SelectItem value={`subcategory:${o.id}`} disabled={editingStep.simulado_ids.includes(o.id)}>
                              {fullName}
                            </SelectItem>
                            {o.activeModes?.includes('banca_anac') && (
                              <SelectItem value={`subcategory:${o.id}:banca_anac`} disabled={editingStep.simulado_ids.includes(`${o.id}:banca_anac`)}>
                                {fullName} (Modo Banca)
                              </SelectItem>
                            )}
                            {o.activeModes?.includes('livre') && (
                              <SelectItem value={`subcategory:${o.id}:livre`} disabled={editingStep.simulado_ids.includes(`${o.id}:livre`)}>
                                {fullName} (Modo Livre)
                              </SelectItem>
                            )}
                          </React.Fragment>
                        );
                      })}
                  </SelectGroup>
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Microcursos */}
          <div>
            <Label className="text-sm">Microcursos Associados</Label>
            <div className="flex flex-wrap gap-1 mb-2">
              {editingStep.microcourse_ids.map(id => (
                <Badge key={id} variant="secondary" className="flex items-center gap-1">
                  <GraduationCap className="w-3 h-3" />{getMicrocourseLabel(id)}
                  <button onClick={() => removeMicrocourse(id)} className="ml-1 hover:text-destructive"><X className="w-3 h-3" /></button>
                </Badge>
              ))}
            </div>
            <Select onValueChange={addMicrocourse}>
              <SelectTrigger className="max-w-md"><SelectValue placeholder="Adicionar microcurso..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Selecione...</SelectItem>
                {microcourseOptions?.map(m => (
                  <SelectItem key={m.id} value={m.id} disabled={editingStep.microcourse_ids.includes(m.id)}>
                    🎓 {m.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <Button variant="ghost" onClick={() => setEditingStep(null)}>Cancelar</Button>
            <Button onClick={handleSaveStep} disabled={upsertStep.isPending}>
              {upsertStep.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              <Save className="w-4 h-4 mr-2" />Salvar
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (isLoading) return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onBack}><ArrowLeft className="w-4 h-4" /></Button>
        <div>
          <h2 className="text-2xl font-bold text-foreground">{guide?.title}</h2>
          <p className="text-muted-foreground">Gerencie as etapas deste guia</p>
        </div>
      </div>

      {/* Steps list */}
      <div className="space-y-3">
        {guide?.steps?.map((step, index) => (
          editingStep && !isNew && editingStep.id === step.id ? (
            <div key={step.id} className="animate-in fade-in slide-in-from-top-2">
              {renderStepForm()}
            </div>
          ) : (
            <Card key={step.id} className="border-l-4 border-l-accent">
              <CardHeader className="pb-2">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center text-sm font-bold text-accent shrink-0 mt-0.5">
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base font-bold text-foreground">{step.title}</CardTitle>
                      {step.description && <CardDescription className="mt-1.5 leading-relaxed line-clamp-2">{step.description}</CardDescription>}
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2.5 sm:pt-0 border-t border-border/50 sm:border-0 w-full sm:w-auto shrink-0 mt-1 sm:mt-0">
                    <Button variant="outline" size="sm" onClick={() => handleEditStep(step)} className="h-8 px-2.5 rounded-[5px]">
                      <Edit className="w-3.5 h-3.5 mr-1.5" />Editar
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteStep(step.id)} className="text-destructive hover:bg-destructive/10 h-8 w-8 p-0 rounded-[5px]">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex flex-wrap gap-1">
                  {step.simulado_ids?.map(id => (
                    <Badge key={id} variant="outline" className="text-xs"><BookOpen className="w-3 h-3 mr-1" />{getSimuladoLabel(id)}</Badge>
                  ))}
                  {step.microcourse_ids?.map(id => (
                    <Badge key={id} variant="secondary" className="text-xs"><GraduationCap className="w-3 h-3 mr-1" />{getMicrocourseLabel(id)}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )
        ))}
      </div>

      {/* Add new step or Add button */}
      {editingStep && isNew ? (
        <div className="animate-in fade-in slide-in-from-top-2">
          {renderStepForm()}
        </div>
      ) : (
        <Button variant="outline" className="w-full border-dashed" onClick={handleAddStep}>
          <Plus className="w-4 h-4 mr-2" />Adicionar Etapa
        </Button>
      )}
    </div>
  );
}

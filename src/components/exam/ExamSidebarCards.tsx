import { Lightbulb, Plane } from 'lucide-react';

interface ExamProgressCardProps {
  label: string;
  answered: number;
  total: number;
}

export function ExamProgressCard({ label, answered, total }: ExamProgressCardProps) {
  const percentage = total > 0 ? Math.round((answered / total) * 100) : 0;

  return (
    <div className="relative overflow-hidden rounded-[10px] border border-slate-800 bg-[#0f172a] p-5 text-white shadow-md dark:border-border dark:bg-card">
      <Plane className="absolute -right-2 top-1/2 h-16 w-16 -translate-y-1/2 rotate-12 text-white/[0.04]" />
      <div className="relative flex items-center gap-3">
        <div
          className="h-10 w-10 shrink-0 rounded-full p-[3px]"
          style={{
            background: `conic-gradient(#2dd4bf ${percentage}%, rgba(148, 163, 184, 0.24) ${percentage}% 100%)`,
          }}
        >
          <div className="flex h-full w-full items-center justify-center rounded-full bg-[#0f172a] text-[9px] font-black text-teal-300 dark:bg-card">
            {percentage}%
          </div>
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</p>
          <p className="leading-tight">
            <span className="text-xl font-black text-white">{answered}</span>
            <span className="ml-1 text-sm font-normal text-slate-400">/ {total} respondidas</span>
          </p>
        </div>
      </div>
    </div>
  );
}

export function ExamTipCard() {
  return (
    <div className="rounded-[10px] border border-[#2563EB]/20 bg-card p-2.5 shadow-sm">
      <div className="rounded-[8px] border border-[#2563EB]/15 bg-[#2563EB]/[0.04] p-3">
        <div className="mb-1.5 flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#2563EB]">
          <Lightbulb className="h-4 w-4" />
          <span>Dica</span>
        </div>
        <p className="pl-6 text-[11px] leading-relaxed text-muted-foreground">
          Leia o enunciado com atenção e identifique a alternativa que melhor segue os procedimentos operacionais padrão da aviação.
        </p>
      </div>
    </div>
  );
}

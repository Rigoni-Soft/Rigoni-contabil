import { Caixa, Pilha } from "@/presentation/components/atoms/caixa.component";

type FichaTemplateProps = {
  trilha: React.ReactNode;
  acoes?: React.ReactNode;
  passo: React.ReactNode;
  providencias?: React.ReactNode;
  linhaDoTempo?: React.ReactNode;
};

export function FichaTemplate({
  trilha,
  acoes,
  passo,
  providencias,
  linhaDoTempo,
}: FichaTemplateProps) {
  return (
    <Caixa className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <Caixa className="peer empty:hidden lg:sticky lg:top-4">{trilha}</Caixa>
      <Pilha espaco={6} className="min-w-0 peer-empty:lg:col-span-2">
        {acoes}
        {passo}
        {providencias}
        {linhaDoTempo}
      </Pilha>
    </Caixa>
  );
}

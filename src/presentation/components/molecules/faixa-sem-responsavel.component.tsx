import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Pilha } from "@/presentation/components/atoms/caixa.component";

export function FaixaSemResponsavel({ setor }: { setor?: string }) {
  return (
    <AvisoDeStatus
      tipo="atencao"
      legivel
      texto={`Cliente sem Responsável ${setor ? `no Setor ${setor}` : "neste Setor"}`}
      className="rounded-md border border-border bg-muted px-3 py-2 font-medium"
    />
  );
}

export function FaixasSemResponsavel({ setores }: { setores: string[] }) {
  if (setores.length === 0) return null;
  return (
    <Pilha espaco={2}>
      {setores.map((setor) => (
        <FaixaSemResponsavel key={setor} setor={setor} />
      ))}
    </Pilha>
  );
}

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";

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

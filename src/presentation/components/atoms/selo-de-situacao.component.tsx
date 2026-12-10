import { EtiquetaDeEnquadramento } from "@/presentation/components/atoms/etiqueta-de-enquadramento.component";
import { cn } from "@/presentation/lib/utils";
import {
  rotuloDoSeloDeSituacao,
  type SituacaoDoCliente,
} from "@/shared/kernel/situacao-do-cliente";

type SeloDeSituacaoProps = {
  situacao: SituacaoDoCliente;
  iniciaEm: string | null;
  className?: string;
};

export function SeloDeSituacao({ situacao, iniciaEm, className }: SeloDeSituacaoProps) {
  const rotulo = rotuloDoSeloDeSituacao(situacao, iniciaEm);
  if (!rotulo) return null;
  return (
    <EtiquetaDeEnquadramento className={cn("shrink-0", className)}>
      {rotulo}
    </EtiquetaDeEnquadramento>
  );
}

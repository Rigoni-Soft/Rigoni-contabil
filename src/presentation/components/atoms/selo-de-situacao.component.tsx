import { Etiqueta } from "@/presentation/components/atoms/etiqueta.component";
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
  return <Etiqueta className={cn("shrink-0", className)}>{rotulo}</Etiqueta>;
}

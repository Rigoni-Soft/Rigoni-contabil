import { Texto } from "@/presentation/components/atoms/texto.component";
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
    <Texto
      como="span"
      variante="nota"
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border border-border bg-muted px-2 py-0.5 font-medium text-muted-foreground",
        className,
      )}
    >
      {rotulo}
    </Texto>
  );
}

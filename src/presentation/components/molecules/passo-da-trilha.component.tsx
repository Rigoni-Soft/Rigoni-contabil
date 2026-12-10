import { Linha } from "@/presentation/components/atoms/caixa.component";
import { IndicadorDePendencia } from "@/presentation/components/atoms/indicador-de-pendencia.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { Button } from "@/presentation/components/ui/button";
import { cn } from "@/presentation/lib/utils";

export type PassoDaTrilhaProps = {
  rotulo: string;
  atual: boolean;
  pendente: boolean;
  aoEscolher: () => void;
};

export function PassoDaTrilha({ rotulo, atual, pendente, aoEscolher }: PassoDaTrilhaProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      aria-current={atual ? "step" : undefined}
      onClick={aoEscolher}
      className={cn("w-full justify-start", atual && "bg-accent font-semibold")}
    >
      <Linha como="span" alinhar="centro" espaco={2}>
        <IndicadorDePendencia pendente={pendente} />
        <Texto variante="corpo" como="span" className="text-inherit">
          {rotulo}
        </Texto>
      </Linha>
    </Button>
  );
}

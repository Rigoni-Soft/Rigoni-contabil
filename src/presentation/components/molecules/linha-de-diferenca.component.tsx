import { Caixa, Grade } from "@/presentation/components/atoms/caixa.component";

type LinhaDeDiferencaProps = { rotulo: string; atual: string; proposto: string };

const VAZIO = "Não informado";

export function LinhaDeDiferenca({ rotulo, atual, proposto }: LinhaDeDiferencaProps) {
  return (
    <Grade colunas="1>3" como="li" className="gap-x-4 gap-y-1 py-3 text-sm">
      <Caixa como="span" className="font-medium text-foreground">
        {rotulo}
      </Caixa>
      <Caixa como="span" className="min-w-0 break-words text-muted-foreground">
        <Caixa como="span" className="sm:sr-only">
          Atual:{" "}
        </Caixa>
        {atual || VAZIO}
      </Caixa>
      <Caixa como="span" className="min-w-0 font-medium break-words text-foreground">
        <Caixa como="span" className="sm:sr-only">
          Proposto:{" "}
        </Caixa>
        {proposto || VAZIO}
      </Caixa>
    </Grade>
  );
}

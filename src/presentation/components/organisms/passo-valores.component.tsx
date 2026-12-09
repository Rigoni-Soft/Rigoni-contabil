import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";

export type ValoresDoPassoValores = {
  despesasDeAbertura: string;
  honorariosMensais: string;
  balancoAnual: string;
  irpjAnual: string;
};

type PassoValoresProps = {
  valores: ValoresDoPassoValores;
  aoMudar: (parcial: Partial<ValoresDoPassoValores>) => void;
};

const CAMPOS: Array<[campo: keyof ValoresDoPassoValores, rotulo: string]> = [
  ["despesasDeAbertura", "Despesas de abertura (R$)"],
  ["honorariosMensais", "Honorários mensais (R$)"],
  ["balancoAnual", "Balanço anual (R$)"],
  ["irpjAnual", "IRPJ anual (R$)"],
];

export function PassoValores({ valores, aoMudar }: PassoValoresProps) {
  return (
    <CartaoDoPasso titulo="Valores" apoio="Só o Admin e o ADM veem estes valores.">
      {CAMPOS.map(([campo, rotulo]) => (
        <CampoDeTexto
          key={campo}
          id={`ficha-${campo}`}
          rotulo={rotulo}
          inputMode="decimal"
          maxLength={16}
          value={valores[campo]}
          onChange={(evento) => aoMudar({ [campo]: evento.target.value })}
        />
      ))}
    </CartaoDoPasso>
  );
}

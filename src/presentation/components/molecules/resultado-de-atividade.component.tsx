import { Caixa, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { EtiquetaDeEnquadramento } from "@/presentation/components/atoms/etiqueta-de-enquadramento.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { Button } from "@/presentation/components/ui/button";

export type AtividadeDoPasso = {
  cnae: string;
  cnaeFormatado: string;
  descricao: string;
  regime: string;
  anexos: string[];
  fatorR: boolean;
  principal?: boolean;
};

type ResultadoDeAtividadeProps = {
  atividade: AtividadeDoPasso;
  ocupado?: boolean;
  escolhida?: boolean;
  aoDefinirPrincipal?: () => void;
  aoAdicionarSecundaria?: () => void;
  aoRemover?: () => void;
};

export function ResultadoDeAtividade({
  atividade,
  ocupado,
  escolhida,
  aoDefinirPrincipal,
  aoAdicionarSecundaria,
  aoRemover,
}: ResultadoDeAtividadeProps) {
  const { cnaeFormatado, descricao, regime, anexos, fatorR, principal } = atividade;
  return (
    <Linha alinhar="centro" justificar="entre" espaco={3} quebra className="px-3 py-2">
      <Pilha espaco={1} className="min-w-0 flex-1 basis-56">
        <Texto como="span" variante="destaque" className="break-words">
          {descricao}
        </Texto>
        <Linha espaco={2} className="flex-wrap items-center">
          <Texto como="span" variante="apoio" className="tabular-nums">
            {cnaeFormatado}
          </Texto>
          <EtiquetaDeEnquadramento>{regime}</EtiquetaDeEnquadramento>
          {anexos.length > 0 && (
            <EtiquetaDeEnquadramento>Anexo {anexos.join(", ")}</EtiquetaDeEnquadramento>
          )}
          {fatorR && <EtiquetaDeEnquadramento>Fator R</EtiquetaDeEnquadramento>}
          {principal && <EtiquetaDeEnquadramento>Principal</EtiquetaDeEnquadramento>}
          {escolhida && !principal && (
            <EtiquetaDeEnquadramento>Secundária</EtiquetaDeEnquadramento>
          )}
        </Linha>
      </Pilha>
      <Caixa className="flex flex-wrap gap-2">
        {aoDefinirPrincipal && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={ocupado}
            aria-label={`Definir como principal: ${descricao}`}
            onClick={aoDefinirPrincipal}
          >
            Definir como principal
          </Button>
        )}
        {aoAdicionarSecundaria && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={ocupado}
            aria-label={`Adicionar como secundária: ${descricao}`}
            onClick={aoAdicionarSecundaria}
          >
            Adicionar como secundária
          </Button>
        )}
        {aoRemover && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={ocupado}
            aria-label={`Remover ${descricao}`}
            onClick={aoRemover}
          >
            Remover
          </Button>
        )}
      </Caixa>
    </Linha>
  );
}

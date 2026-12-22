import { BotaoDeArquivo } from "@/presentation/components/atoms/botao-de-arquivo.component";
import { Grade, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";

export type AlteracaoContratualParaAnexar = {
  numero: string;
  data: string;
  hoje: string;
  impedimento?: string;
  aoMudar: (parcial: { numero?: string; data?: string }) => void;
  aoEscolher: (arquivo: File) => void;
};

type Props = AlteracaoContratualParaAnexar & { aceitar: string; ocupado: boolean };

export function AnexarAlteracaoContratualDoCliente({
  numero,
  data,
  hoje,
  impedimento,
  aoMudar,
  aoEscolher,
  aceitar,
  ocupado,
}: Props) {
  return (
    <Pilha espaco={2}>
      <Texto como="h3" variante="destaque">
        Nova alteração contratual
      </Texto>
      <Grade colunas="1>2" espaco={3}>
        <CampoDeTexto
          id="cliente-alteracao-numero"
          rotulo="Número"
          obrigatorio
          type="number"
          inputMode="numeric"
          min={1}
          ajuda="Sugerido: o seguinte ao último. Corrija se for outro."
          value={numero}
          onChange={(evento) => aoMudar({ numero: evento.target.value })}
        />
        <CampoDeTexto
          id="cliente-alteracao-data"
          rotulo="Data da alteração"
          obrigatorio
          type="date"
          max={hoje}
          value={data}
          onChange={(evento) => aoMudar({ data: evento.target.value })}
        />
      </Grade>
      {impedimento && (
        <Texto variante="apoio" id="cliente-alteracao-impedimento">
          {impedimento}
        </Texto>
      )}
      <BotaoDeArquivo
        id="cliente-alteracao-arquivo"
        descritoPor={impedimento ? "cliente-alteracao-impedimento" : undefined}
        rotulo="Anexar alteração contratual"
        rotuloAcessivel="Anexar alteração contratual"
        aceitar={aceitar}
        ocupado={ocupado || Boolean(impedimento)}
        onEscolher={aoEscolher}
      />
    </Pilha>
  );
}

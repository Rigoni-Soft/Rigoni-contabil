import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Caixa, Grade, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { LinhaDeDiferenca } from "@/presentation/components/molecules/linha-de-diferenca.component";
import { MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";

export type CampoDaRevisao = { chave: string; rotulo: string; atual: string; proposto: string };

type RevisaoDaAlteracaoProps = {
  campos: CampoDaRevisao[];
  conflito: boolean;
  hrefDoCliente: string;
};

export function RevisaoDaAlteracao({ campos, conflito, hrefDoCliente }: RevisaoDaAlteracaoProps) {
  return (
    <Pilha espaco={6}>
      {conflito && (
        <Linha espaco={3} alinhar="centro" justificar="entre" quebra>
          <Caixa className="min-w-0 flex-1 basis-56">
            <AvisoDeStatus
              tipo="erro"
              legivel
              texto="O Cliente mudou desde que este formulário foi aberto. Não dá para concluir: abra um novo formulário de alteração."
            />
          </Caixa>
          <LinkDeAcao href={hrefDoCliente} variant="link" className="ml-auto">
            Abrir o Cliente
          </LinkDeAcao>
        </Linha>
      )}
      <Pilha
        espaco={3}
        como="section"
        aria-labelledby="revisao-da-alteracao"
        className={MOLDURA_DO_CARTAO}
      >
        <Pilha espaco={1}>
          <Texto como="h2" variante="subtela" id="revisao-da-alteracao">
            O que muda no Cliente
          </Texto>
          <Texto variante="apoio">Só os campos alterados, com o valor atual e o proposto.</Texto>
        </Pilha>
        {campos.length === 0 ? (
          <Texto variante="apoio">Nada foi alterado ainda.</Texto>
        ) : (
          <Caixa como="div">
            <Grade
              colunas="1>3"
              className="hidden gap-x-4 border-b pb-2 text-xs text-muted-foreground sm:grid"
            >
              <Caixa como="span">Campo</Caixa>
              <Caixa como="span">Atual</Caixa>
              <Caixa como="span">Proposto</Caixa>
            </Grade>
            <Caixa como="ul" className="divide-y">
              {campos.map((campo) => (
                <LinhaDeDiferenca key={campo.chave} {...campo} />
              ))}
            </Caixa>
          </Caixa>
        )}
      </Pilha>
    </Pilha>
  );
}

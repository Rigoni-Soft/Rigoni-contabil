import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { BotaoNeutro } from "@/presentation/components/atoms/botoes-de-acao.component";

type BotaoDeAbrirAlteracaoProps = { aoAbrir: () => void; abrindo: boolean; erro?: string };

export function BotaoDeAbrirAlteracao({ aoAbrir, abrindo, erro }: BotaoDeAbrirAlteracaoProps) {
  return (
    <Pilha espaco={2}>
      <Linha espaco={3} quebra alinhar="centro" justificar="entre">
        <Texto variante="apoio" className="min-w-0 flex-1 basis-56">
          Empresa, CNPJ, e-mail, endereço, atividades, sócios, valores e Regime só mudam por
          formulário de alteração.
        </Texto>
        <BotaoNeutro
          className="ml-auto w-fit"
          rotulo="Abrir formulário de alteração"
          rotuloOcupado="Abrindo…"
          ocupado={abrindo}
          onClick={aoAbrir}
        />
      </Linha>
      {erro && <AvisoDeStatus tipo="erro" legivel texto={erro} />}
    </Pilha>
  );
}

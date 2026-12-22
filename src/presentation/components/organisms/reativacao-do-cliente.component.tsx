import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { BotaoNeutro } from "@/presentation/components/atoms/botoes-de-acao.component";
import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";

type ReativacaoDoClienteProps = {
  /** "baixada": a data de fim já passou; "agendada": ainda vem aí, e a ação cancela a baixa. */
  situacao: "baixada" | "agendada";
  dataDeFim: string;
  abrindo: boolean;
  erro?: string;
  aoReativar: () => void;
};

export function ReativacaoDoCliente({
  situacao,
  dataDeFim,
  abrindo,
  erro,
  aoReativar,
}: ReativacaoDoClienteProps) {
  const baixada = situacao === "baixada";
  return (
    <Pilha espaco={2}>
      <Linha espaco={3} quebra alinhar="centro" justificar="entre">
        <Texto variante="apoio" className="min-w-0 flex-1 basis-56">
          {baixada
            ? `Empresa baixada: a responsabilidade terminou em ${dataDeFim}. Reativar abre um formulário de alteração que limpa a data de fim; o Responsável não volta.`
            : `Baixa marcada para ${dataDeFim}: a empresa segue ativa até lá. Cancelar a baixa abre um formulário de alteração que limpa a data de fim.`}
        </Texto>
        <BotaoNeutro
          className="ml-auto w-fit"
          rotulo={baixada ? "Reativar" : "Cancelar baixa"}
          rotuloOcupado="Abrindo…"
          ocupado={abrindo}
          onClick={aoReativar}
        />
      </Linha>
      {erro && <AvisoDeStatus tipo="erro" legivel texto={erro} />}
    </Pilha>
  );
}

import { ApoioComAcao } from "@/presentation/components/molecules/apoio-com-acao.component";

type ReativacaoDoClienteProps = {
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
    <ApoioComAcao
      rotuloDaAcao={baixada ? "Reativar" : "Cancelar baixa"}
      ocupada={abrindo}
      erro={erro}
      aoAcionar={aoReativar}
    >
      {baixada
        ? `Empresa baixada: a responsabilidade terminou em ${dataDeFim}. Reativar abre um formulário de alteração que limpa a data de fim; o Responsável não volta.`
        : `Baixa marcada para ${dataDeFim}: a empresa segue ativa até lá. Cancelar a baixa abre um formulário de alteração que limpa a data de fim.`}
    </ApoioComAcao>
  );
}

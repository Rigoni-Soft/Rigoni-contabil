import { ApoioComAcao } from "@/presentation/components/molecules/apoio-com-acao.component";

type AvisoDeAbrirAlteracaoProps = { aoAbrir: () => void; abrindo: boolean; erro?: string };

export function AvisoDeAbrirAlteracao({ aoAbrir, abrindo, erro }: AvisoDeAbrirAlteracaoProps) {
  return (
    <ApoioComAcao
      rotuloDaAcao="Abrir formulário de alteração"
      ocupada={abrindo}
      erro={erro}
      aoAcionar={aoAbrir}
    >
      Empresa, CNPJ, e-mail, endereço, atividades, sócios, valores e Regime só mudam por formulário
      de alteração.
    </ApoioComAcao>
  );
}

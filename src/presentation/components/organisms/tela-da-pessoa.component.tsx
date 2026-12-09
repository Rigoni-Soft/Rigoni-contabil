import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Caixa } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { DadosEmLista } from "@/presentation/components/molecules/dados-em-lista.component";
import { PAPEL_LABEL } from "@/shared/kernel/papeis";

type TelaDaPessoaProps = {
  email: string;
  papel: string;
  setor: string;
  desativado: boolean;
  desativacaoPendente: boolean;
  acoes: React.ReactNode;
};

export function TelaDaPessoa({
  email,
  papel,
  setor,
  desativado,
  desativacaoPendente,
  acoes,
}: TelaDaPessoaProps) {
  const dados = [
    { rotulo: "E-mail", valor: email },
    { rotulo: "Papel", valor: PAPEL_LABEL[papel] ?? papel },
    { rotulo: "Setor", valor: setor },
    { rotulo: "Situação", valor: desativado ? "Desativado" : "Ativo" },
  ];
  return (
    <>
      <DadosEmLista dados={dados} className="mb-8" />
      {desativacaoPendente && (
        <AvisoDeStatus
          tipo="erro"
          legivel
          texto="Desativado: conclusão pendente (bloqueio da conta ou foto ainda guardada)."
          className="mb-8"
        />
      )}
      <Caixa
        como="section"
        aria-labelledby="acoes-da-pessoa-titulo"
        className="border-t border-border pt-8"
      >
        <Texto variante="subtitulo" como="h2" id="acoes-da-pessoa-titulo" className="mb-2">
          Ações
        </Texto>
        <Texto variante="apoio" className="mb-6">
          Mude o papel ou desative o acesso desta pessoa.
        </Texto>
        {acoes}
      </Caixa>
    </>
  );
}

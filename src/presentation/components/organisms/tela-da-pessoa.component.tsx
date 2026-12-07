import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Caixa, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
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
    ["E-mail", email],
    ["Papel", PAPEL_LABEL[papel] ?? papel],
    ["Setor", setor],
    ["Situação", desativado ? "Desativado" : "Ativo"],
  ];
  return (
    <Pilha espaco={4}>
      <Caixa como="dl" className="divide-y divide-border rounded-lg border border-border bg-card">
        {dados.map(([rotulo, valor]) => (
          <Linha key={rotulo} quebra justificar="entre" espaco={3} className="px-4 py-3">
            <Texto como="dt" variante="apoio">
              {rotulo}
            </Texto>
            <Texto como="dd" variante="corpo" className="min-w-0 [overflow-wrap:anywhere]">
              {valor}
            </Texto>
          </Linha>
        ))}
      </Caixa>
      {desativacaoPendente && (
        <AvisoDeStatus
          tipo="erro"
          legivel
          texto="Desativado: conclusão pendente (bloqueio da conta ou foto ainda guardada)."
        />
      )}
      {acoes}
    </Pilha>
  );
}

import { AlertTriangle } from "lucide-react";

import { BotaoDaGuia } from "@/presentation/components/atoms/botao-da-guia.component";
import { Caixa } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";

type AlterarPapelProps = {
  nome: string;
  idDaLinha: string;
  papelAlvo: "lider_setor" | "funcionario";
  pendente: boolean;
  erro?: string;
  aoAlterar: () => void;
};

const TEXTOS = {
  lider_setor: {
    rotulo: "Promover",
    emCurso: "Promovendo…",
    nomeAcessivel: (nome: string) => `Promover ${nome} a Líder de setor`,
  },
  funcionario: {
    rotulo: "Rebaixar",
    emCurso: "Rebaixando…",
    nomeAcessivel: (nome: string) => `Rebaixar ${nome} a Funcionário`,
  },
} satisfies Record<AlterarPapelProps["papelAlvo"], unknown>;

export function AlterarPapel({
  nome,
  idDaLinha,
  papelAlvo,
  pendente,
  erro,
  aoAlterar,
}: AlterarPapelProps) {
  const textos = TEXTOS[papelAlvo];
  const idDoErro = erro ? `${idDaLinha}-erro` : undefined;
  return (
    <Caixa className="flex shrink-0 flex-col items-end gap-1">
      <BotaoDaGuia
        variant="outline"
        ocupado={pendente}
        aria-busy={pendente || undefined}
        aria-describedby={idDoErro}
        aria-label={pendente ? undefined : textos.nomeAcessivel(nome)}
        onClick={aoAlterar}
      >
        {pendente ? textos.emCurso : textos.rotulo}
      </BotaoDaGuia>
      {erro && (
        <Texto
          id={idDoErro}
          variante="alerta"
          role="alert"
          className="flex max-w-64 items-start gap-1"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {erro}
        </Texto>
      )}
    </Caixa>
  );
}

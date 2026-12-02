import { AlertTriangle } from "lucide-react";

import { BotaoDaGuia } from "@/presentation/components/atoms/botao-da-guia.component";
import { Caixa, Linha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { ConfirmacaoEmLinha } from "@/presentation/components/molecules/confirmacao-em-linha.component";
import { Button } from "@/presentation/components/ui/button";

type DesativarUsuarioProps = {
  nome: string;
  idDaLinha: string;
  desativacaoPendente?: boolean;
  confirmando: boolean;
  devolverFoco?: boolean;
  pendente: boolean;
  erro?: string;
  aoPedirConfirmacao: () => void;
  aoCancelar: () => void;
  aoConfirmar: () => void;
};

export function DesativarUsuario({
  nome,
  idDaLinha,
  desativacaoPendente = false,
  confirmando,
  devolverFoco = false,
  pendente,
  erro,
  aoPedirConfirmacao,
  aoCancelar,
  aoConfirmar,
}: DesativarUsuarioProps) {
  const idDoErro = erro ? `${idDaLinha}-erro` : undefined;
  return (
    <Caixa className="flex max-w-64 shrink-0 flex-col items-end gap-1">
      {desativacaoPendente ? (
        <BotaoDaGuia
          variant="outline"
          ocupado={pendente}
          aria-busy={pendente || undefined}
          aria-label={`Concluir desativação de ${nome}`}
          aria-describedby={idDoErro}
          onClick={aoConfirmar}
        >
          {pendente ? "Desativando…" : "Concluir desativação"}
        </BotaoDaGuia>
      ) : confirmando ? (
        <Linha quebra espaco={2} justificar="fim">
          <ConfirmacaoEmLinha
            idDoTexto={`${idDaLinha}-pergunta`}
            texto={`Desativar ${nome}? A pessoa deixa de acessar o sistema.`}
            rotuloDoConfirmar="Confirmar"
            rotuloEmCurso="Desativando…"
            nomeDoConfirmar={`Confirmar desativação de ${nome}`}
            nomeDoCancelar={`Cancelar desativação de ${nome}`}
            destrutiva
            emCurso={pendente}
            ocupado={pendente}
            onConfirmar={aoConfirmar}
            onCancelar={aoCancelar}
          />
        </Linha>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pendente}
          autoFocus={devolverFoco}
          aria-label={`Desativar ${nome}`}
          aria-describedby={idDoErro}
          onClick={aoPedirConfirmacao}
        >
          Desativar
        </Button>
      )}
      {erro && (
        <Texto id={idDoErro} variante="alerta" role="alert" className="flex items-start gap-1">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {erro}
        </Texto>
      )}
    </Caixa>
  );
}

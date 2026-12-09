"use client";

import { PainelDeAcoes } from "@/presentation/components/organisms/painel-de-acoes.component";
import { PainelDeEncerramento } from "@/presentation/components/organisms/painel-de-encerramento.component";
import { PainelDeServicos } from "@/presentation/components/organisms/painel-de-servicos.component";
import { PainelDeTransferencia } from "@/presentation/components/organisms/painel-de-transferencia.component";
import type { ConversaVista } from "@/modules/atendimento/application/ports/in/obter-conversa.provider";
import { ContatoUraContainer } from "@/modules/atendimento/presentation/view-models/conversa/contato-ura.container";
import { useAcoesConversa } from "@/modules/atendimento/presentation/view-models/conversa/use-acoes-conversa.hook";
import { SERVICOS_DO_CLIENTE } from "@/shared/kernel/servicos-do-cliente";

export function AcoesConversaContainer({
  atendimentoId,
  initialData,
  rotulosDeSetor,
  aoSair,
}: {
  atendimentoId: string;
  initialData: ConversaVista;
  rotulosDeSetor: Record<string, string>;
  aoSair?: () => void;
}) {
  const acoes = useAcoesConversa(atendimentoId, initialData, rotulosDeSetor, aoSair);

  if (!acoes.visivel) return null;
  return (
    <PainelDeAcoes
      transferidoPara={acoes.transferidoPara}
      servicos={
        !acoes.somenteLeitura && (
          <PainelDeServicos
            semCliente={acoes.semCliente}
            guias={SERVICOS_DO_CLIENTE}
            servicos={acoes.servicos}
            onEnviarServico={acoes.aoEnviarServico}
            enviando={acoes.enviando}
            aviso={acoes.aviso}
          />
        )
      }
      contatoUra={
        !acoes.somenteLeitura &&
        acoes.podeCadastrarContato && (
          <ContatoUraContainer atendimentoId={atendimentoId} initialData={initialData} />
        )
      }
      transferencia={
        !acoes.somenteLeitura && (
          <PainelDeTransferencia
            setoresDestino={acoes.setoresDestino}
            onTransferir={acoes.aoTransferir}
            transferindo={acoes.transferindo}
            aviso={acoes.avisoTransferencia}
          />
        )
      }
      encerramento={
        <PainelDeEncerramento
          confirmando={acoes.confirmandoEncerramento}
          encerrando={acoes.encerrando}
          onPedir={acoes.aoPedirEncerramento}
          onCancelar={acoes.aoCancelarEncerramento}
          onConfirmar={acoes.aoConfirmarEncerramento}
          aviso={acoes.avisoEncerramento}
        />
      }
    />
  );
}

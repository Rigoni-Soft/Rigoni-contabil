import { redirect } from "next/navigation";

import { NovaTransferenciaPage } from "@/presentation/components/pages/nova-transferencia.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { NovaTransferenciaContainer } from "@/modules/fichas/presentation/view-models/nova-transferencia/nova-transferencia.container";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

export default async function Page() {
  const sessao = await exigirSessao();
  if (!pode(sessao, "criar_ficha_de_transferencia")) redirect(ROTA_FICHAS);

  const navegacao = await carregarSetoresDaNavegacao();

  return (
    <NovaTransferenciaPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      nav={<ShellNavContainer setores={navegacao} />}
      voltarHref={ROTA_FICHAS}
      formulario={<NovaTransferenciaContainer />}
    />
  );
}

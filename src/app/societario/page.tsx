import { redirect } from "next/navigation";

import { FilasDeFichas } from "@/presentation/components/organisms/filas-de-fichas.component";
import { SocietarioPage } from "@/presentation/components/pages/societario.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { hrefDasProvidencias } from "@/modules/fichas/presentation/view-models/dashboard-do-societario/dashboard-do-societario.presenter";
import { carregarDashboardDoSocietario } from "@/modules/fichas/presentation/view-models/dashboard-do-societario/dashboard-do-societario.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { podeVerDashboardDoSetor } from "@/shared/kernel/papeis";
import { ROTA_SOCIETARIO, SETOR_SOCIETARIO } from "@/shared/kernel/setores";

export default async function Page() {
  const sessao = await exigirSessao();
  if (!podeVerDashboardDoSetor(sessao.papel, sessao.setor, SETOR_SOCIETARIO)) redirect("/");

  const [navegacao, dashboard] = await Promise.all([
    carregarSetoresDaNavegacao(),
    carregarDashboardDoSocietario(sessao),
  ]);

  return (
    <SocietarioPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      nav={<ShellNavContainer setores={navegacao} rotaAtual={ROTA_SOCIETARIO} />}
      erro={dashboard ? undefined : "Não foi possível carregar o resumo do Societário."}
      tentarNovamenteHref={ROTA_SOCIETARIO}
      cards={dashboard && <FilasDeFichas filas={dashboard.cards} rotulo="Resumo do Societário" />}
      providenciasHref={hrefDasProvidencias(null)}
    />
  );
}

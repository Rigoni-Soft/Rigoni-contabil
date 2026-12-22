import { redirect } from "next/navigation";

import { CardsDoSocietario } from "@/presentation/components/organisms/cards-do-societario.component";
import { ProvidenciasEmAberto } from "@/presentation/components/organisms/providencias-em-aberto.component";
import { SocietarioPage } from "@/presentation/components/pages/societario.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import {
  filtroDaUrl,
  hrefDoDashboard,
  paginaDaUrl,
  prazoPorExtenso,
  ROTULOS_DOS_FILTROS,
} from "@/modules/fichas/presentation/view-models/dashboard-do-societario/dashboard-do-societario.presenter";
import { carregarDashboardDoSocietario } from "@/modules/fichas/presentation/view-models/dashboard-do-societario/dashboard-do-societario.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { podeVerDashboardDoSetor } from "@/shared/kernel/papeis";
import { ROTA_SOCIETARIO, SETOR_SOCIETARIO } from "@/shared/kernel/setores";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ filtro?: string | string[]; pagina?: string | string[] }>;
}) {
  const sessao = await exigirSessao();
  if (!podeVerDashboardDoSetor(sessao.papel, sessao.setor, SETOR_SOCIETARIO)) redirect("/");

  const [{ filtro: filtroPedido, pagina: paginaPedida }, navegacao] = await Promise.all([
    searchParams,
    carregarSetoresDaNavegacao(),
  ]);
  const filtro = filtroDaUrl(filtroPedido);
  const dashboard = await carregarDashboardDoSocietario(sessao, filtro, paginaDaUrl(paginaPedida));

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
      tentarNovamenteHref={hrefDoDashboard(filtro)}
      cards={dashboard && <CardsDoSocietario cards={dashboard.cards} />}
      lista={
        dashboard && (
          <ProvidenciasEmAberto
            titulo={filtro ? ROTULOS_DOS_FILTROS[filtro] : "Providências em aberto"}
            empresas={dashboard.empresas}
            prazoPorExtenso={prazoPorExtenso}
            rotuloDaPagina={dashboard.paginacao.rotulo}
            anteriorHref={dashboard.paginacao.anteriorHref}
            proximaHref={dashboard.paginacao.proximaHref}
            limparFiltroHref={filtro ? hrefDoDashboard(null) : undefined}
          />
        )
      }
    />
  );
}

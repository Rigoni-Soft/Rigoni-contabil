import { redirect } from "next/navigation";

import { ProvidenciasEmAberto } from "@/presentation/components/organisms/providencias-em-aberto.component";
import { ProvidenciasEmAbertoPage } from "@/presentation/components/pages/providencias-em-aberto.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import {
  filtroDaUrl,
  hrefDasProvidencias,
  paginaDaUrl,
  prazoPorExtenso,
  ROTULOS_DOS_FILTROS,
} from "@/modules/fichas/presentation/view-models/dashboard-do-societario/dashboard-do-societario.presenter";
import { carregarProvidenciasEmAberto } from "@/modules/fichas/presentation/view-models/dashboard-do-societario/dashboard-do-societario.server";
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
  const pagina = paginaDaUrl(paginaPedida);
  const providencias = await carregarProvidenciasEmAberto(filtro, pagina);

  return (
    <ProvidenciasEmAbertoPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      nav={<ShellNavContainer setores={navegacao} rotaAtual={ROTA_SOCIETARIO} />}
      titulo={filtro ? ROTULOS_DOS_FILTROS[filtro] : "Providências em aberto"}
      voltarHref={ROTA_SOCIETARIO}
      erro={providencias ? undefined : "Não foi possível carregar as providências em aberto."}
      tentarNovamenteHref={hrefDasProvidencias(filtro, pagina)}
      lista={
        providencias && (
          <ProvidenciasEmAberto
            empresas={providencias.empresas}
            prazoPorExtenso={prazoPorExtenso}
            rotuloDaPagina={providencias.paginacao.rotulo}
            anteriorHref={providencias.paginacao.anteriorHref}
            proximaHref={providencias.paginacao.proximaHref}
            limparFiltroHref={filtro ? hrefDasProvidencias(null) : undefined}
          />
        )
      }
    />
  );
}

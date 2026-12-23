import { redirect } from "next/navigation";

import { FilasDeFichas } from "@/presentation/components/organisms/filas-de-fichas.component";
import { SecaoDeFormularios } from "@/presentation/components/organisms/secao-de-formularios.component";
import { SocietarioPage } from "@/presentation/components/pages/societario.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { BuscarClienteContainer } from "@/modules/clientes/presentation/view-models/buscar-cliente/buscar-cliente.container";
import { hrefDasProvidencias } from "@/modules/fichas/presentation/view-models/dashboard-do-societario/dashboard-do-societario.presenter";
import { carregarDashboardDoSocietario } from "@/modules/fichas/presentation/view-models/dashboard-do-societario/dashboard-do-societario.server";
import { carregarFilasDaTelaInicial } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { podeVerDashboardDoSetor } from "@/shared/kernel/papeis";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";
import { ROTA_SOCIETARIO, SETOR_SOCIETARIO } from "@/shared/kernel/setores";

export default async function Page() {
  const sessao = await exigirSessao();
  if (!podeVerDashboardDoSetor(sessao.papel, sessao.setor, SETOR_SOCIETARIO)) redirect("/");

  const [navegacao, dashboard, filas] = await Promise.all([
    carregarSetoresDaNavegacao(),
    carregarDashboardDoSocietario(sessao),
    carregarFilasDaTelaInicial(sessao),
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
      busca={
        <BuscarClienteContainer
          papel={sessao.papel}
          setor={sessao.setor}
          setorEhRecepcao={sessao.setorEhRecepcao}
        />
      }
      formularios={
        filas !== undefined && (
          <SecaoDeFormularios
            filas={filas}
            href={ROTA_FICHAS}
            tentarNovamenteHref={ROTA_SOCIETARIO}
          />
        )
      }
      erro={dashboard ? undefined : "Não foi possível carregar o resumo do Societário."}
      tentarNovamenteHref={ROTA_SOCIETARIO}
      cards={dashboard && <FilasDeFichas filas={dashboard.cards} rotulo="Resumo do Societário" />}
      providenciasHref={hrefDasProvidencias(null)}
    />
  );
}

import { redirect } from "next/navigation";

import { AcompanhamentoMensalPage } from "@/presentation/components/pages/acompanhamento-mensal.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { carregarAcompanhamentoMensal } from "@/modules/rh/presentation/view-models/acompanhamento-mensal/acompanhamento-mensal.server";
import { ServicosDoAcompanhamentoContainer } from "@/modules/rh/presentation/view-models/acompanhamento-mensal/servicos-do-acompanhamento.container";
import { configuracoesDoRh } from "@/modules/rh/presentation/view-models/resumo-rh/resumo-rh.presenter";
import { podeGerirServicosRh } from "@/shared/kernel/papeis";
import { ROTA_RH, ROTA_RH_SERVICOS } from "@/shared/kernel/setores";

export default async function Page() {
  const sessao = await exigirSessao();
  if (!podeGerirServicosRh(sessao.papel, sessao.setor)) redirect("/");

  const [setores, acompanhamento] = await Promise.all([
    carregarSetoresDaNavegacao(),
    carregarAcompanhamentoMensal(),
  ]);

  return (
    <AcompanhamentoMensalPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      nav={
        <ShellNavContainer
          setores={setores}
          rotaAtual={ROTA_RH}
          configuracoes={configuracoesDoRh(sessao.papel, sessao.setor)}
        />
      }
      titulo="Serviços do acompanhamento"
      tituloDaFalha="Não foi possível carregar os serviços do acompanhamento"
      voltarHref={ROTA_RH}
      erro={acompanhamento.ok ? undefined : acompanhamento.error.message}
      tentarNovamenteHref={ROTA_RH_SERVICOS}
      conteudo={
        acompanhamento.ok && (
          <ServicosDoAcompanhamentoContainer servicos={acompanhamento.value.servicos} />
        )
      }
    />
  );
}

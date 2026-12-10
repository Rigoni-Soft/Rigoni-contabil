import { redirect } from "next/navigation";

import { ListaDeClientes } from "@/presentation/components/molecules/lista-de-clientes.component";
import { AcompanhamentoMensalPage } from "@/presentation/components/pages/acompanhamento-mensal.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { carregarAcompanhamentoMensal } from "@/modules/rh/presentation/view-models/acompanhamento-mensal/acompanhamento-mensal.server";
import { hrefDaFolha } from "@/modules/rh/presentation/view-models/folha-de-ponto/folha-de-ponto.presenter";
import { configuracoesDoRh } from "@/modules/rh/presentation/view-models/resumo-rh/resumo-rh.presenter";
import { podeVerAcompanhamentoRh } from "@/shared/kernel/papeis";
import { ROTA_RH, ROTA_RH_FOLHA_DE_PONTO } from "@/shared/kernel/setores";

export default async function Page() {
  const sessao = await exigirSessao();
  if (!podeVerAcompanhamentoRh(sessao.papel, sessao.setor)) redirect("/");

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
      titulo="Folha de ponto"
      tituloDaFalha="Não foi possível carregar a folha de ponto"
      voltarHref={ROTA_RH}
      erro={acompanhamento.ok ? undefined : acompanhamento.error.message}
      tentarNovamenteHref={ROTA_RH_FOLHA_DE_PONTO}
      conteudo={
        acompanhamento.ok && (
          <ListaDeClientes
            clientes={acompanhamento.value.linhas.map((linha) => ({
              clienteId: linha.clienteId,
              empresa: linha.empresa,
              cnpj: linha.cnpj,
              href: hrefDaFolha(linha.clienteId, {}),
              acao: "Abrir folha",
            }))}
          />
        )
      }
    />
  );
}

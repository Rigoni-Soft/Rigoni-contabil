import { redirect } from "next/navigation";

import { AcaoDeNovaFicha } from "@/presentation/components/molecules/acao-de-nova-ficha.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { FilaEscolhida } from "@/presentation/components/molecules/fila-escolhida.component";
import { FichasPage } from "@/presentation/components/pages/fichas.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { ListaDeFichasContainer } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.container";
import {
  filasDeAtalho,
  filasDoAtor,
} from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";
import { carregarTelaDeFichas } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ fila?: string | string[] }>;
}) {
  const sessao = await exigirSessao();
  if (!pode(sessao, "ver_ficha")) redirect("/");

  const [{ fila }, navegacao] = await Promise.all([searchParams, carregarSetoresDaNavegacao()]);
  const tela = await carregarTelaDeFichas([...filasDoAtor(sessao), ...filasDeAtalho(sessao)], fila);

  return (
    <FichasPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      nav={<ShellNavContainer setores={navegacao} />}
      acao={pode(sessao, "criar_ficha_de_abertura") ? <AcaoDeNovaFicha /> : null}
      filtro={
        tela?.escolhida && (
          <FilaEscolhida titulo={tela.escolhida.titulo} hrefDeTodas={ROTA_FICHAS} />
        )
      }
      conteudo={
        tela ? (
          <ListaDeFichasContainer
            key={tela.escolhida?.id ?? "todas"}
            iniciais={tela.fichas}
            estadosDaFila={tela.escolhida?.estados}
            soAsDaLista={tela.escolhida?.comPedidoDeCancelamento}
            trabalhaAsPendentes={pode(sessao, "concluir_ficha")}
          />
        ) : (
          <FalhaDeCarga
            texto="Não foi possível carregar os formulários. Tente novamente."
            tentarNovamenteHref={ROTA_FICHAS}
          />
        )
      }
    />
  );
}

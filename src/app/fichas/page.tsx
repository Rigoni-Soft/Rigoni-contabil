import { redirect } from "next/navigation";

import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { FichasPage } from "@/presentation/components/pages/fichas.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { ListaDeFichasContainer } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.container";
import { ROTA_FICHAS } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";
import { carregarFichas } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.server";
import { NovaFichaContainer } from "@/modules/fichas/presentation/view-models/lista-de-fichas/nova-ficha.container";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { pode } from "@/shared/kernel/acesso-ao-cliente";

export default async function Page() {
  const sessao = await exigirSessao();
  if (!pode(sessao, "ver_ficha")) redirect("/");

  const [navegacao, fichas] = await Promise.all([carregarSetoresDaNavegacao(), carregarFichas()]);

  return (
    <FichasPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      nav={<ShellNavContainer setores={navegacao} />}
      acao={pode(sessao, "criar_ficha_de_abertura") ? <NovaFichaContainer /> : null}
      conteudo={
        fichas.ok ? (
          <ListaDeFichasContainer iniciais={fichas.value} />
        ) : (
          <FalhaDeCarga
            texto="Não foi possível carregar as Fichas. Tente novamente."
            tentarNovamenteHref={ROTA_FICHAS}
          />
        )
      }
    />
  );
}

import { redirect } from "next/navigation";

import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { SetoresLista } from "@/presentation/components/organisms/setores-lista.component";
import { AdministrativoPage } from "@/presentation/components/pages/administrativo.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { carregarSetoresDoAdm } from "@/modules/setores/presentation/view-models/lista-do-adm/lista-do-adm.server";
import { ehDoAdm } from "@/shared/kernel/papeis";
import { ROTA_ADM, ROTA_ADM_SETORES } from "@/shared/kernel/setores";

export default async function Page() {
  const sessao = await exigirSessao();
  if (!ehDoAdm(sessao.papel, sessao.setor)) redirect("/");

  const [navegacao, setores] = await Promise.all([
    carregarSetoresDaNavegacao(),
    carregarSetoresDoAdm(),
  ]);

  return (
    <AdministrativoPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      nav={<ShellNavContainer setores={navegacao} rotaAtual={ROTA_ADM} />}
      titulo={setores.ok ? "Setores" : "Não foi possível carregar os Setores"}
      acao={{ href: `${ROTA_ADM_SETORES}/novo`, rotulo: "Criar setor" }}
      conteudo={
        setores.ok ? (
          <SetoresLista setores={setores.value} />
        ) : (
          <FalhaDeCarga
            texto="Houve um erro ao ler os dados. Tente novamente."
            tentarNovamenteHref={ROTA_ADM_SETORES}
          />
        )
      }
    />
  );
}

import { redirect } from "next/navigation";

import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { SetoresLista } from "@/presentation/components/organisms/setores-lista.component";
import { AdministrativoPage } from "@/presentation/components/pages/administrativo.page";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { CabecalhoDoShellContainer } from "@/modules/clientes/presentation/view-models/avisos-cadastro/cabecalho-do-shell.container";
import { BuscarClienteContainer } from "@/modules/clientes/presentation/view-models/buscar-cliente/buscar-cliente.container";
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
      header={<CabecalhoDoShellContainer sessao={sessao} />}
      nav={<ShellNavContainer setores={navegacao} rotaAtual={ROTA_ADM} />}
      rotaAtual={ROTA_ADM_SETORES}
      conteudo={
        <>
          <BuscarClienteContainer
            papel={sessao.papel}
            setor={sessao.setor}
            setorEhRecepcao={sessao.setorEhRecepcao}
          />
          <LinkDeAcao href={`${ROTA_ADM_SETORES}/novo`} variant="default" className="my-4">
            Criar setor
          </LinkDeAcao>
          {setores.ok ? (
            <SetoresLista setores={setores.value} />
          ) : (
            <FalhaDeCarga
              texto="Não foi possível carregar os Setores. Tente novamente."
              tentarNovamenteHref={ROTA_ADM_SETORES}
            />
          )}
        </>
      }
    />
  );
}

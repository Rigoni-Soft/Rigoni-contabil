import { redirect } from "next/navigation";

import { ResumoDoAdmPage } from "@/presentation/components/pages/resumo-do-adm.page";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { CabecalhoDoShellContainer } from "@/modules/clientes/presentation/view-models/avisos-cadastro/cabecalho-do-shell.container";
import { BuscarClienteContainer } from "@/modules/clientes/presentation/view-models/buscar-cliente/buscar-cliente.container";
import { ehDoAdm, PAPEL_ADMIN } from "@/shared/kernel/papeis";
import { ROTA_ADM } from "@/shared/kernel/setores";

export default async function Page() {
  const sessao = await exigirSessao();
  const ehAdmin = sessao.papel === PAPEL_ADMIN;
  if (!ehAdmin && !ehDoAdm(sessao.papel, sessao.setor)) redirect("/");
  const navegacao = await carregarSetoresDaNavegacao();

  return (
    <ResumoDoAdmPage
      header={<CabecalhoDoShellContainer sessao={sessao} />}
      nav={<ShellNavContainer setores={navegacao} rotaAtual={ROTA_ADM} />}
      semSetores={ehAdmin}
      busca={
        <BuscarClienteContainer
          papel={sessao.papel}
          setor={sessao.setor}
          setorEhRecepcao={sessao.setorEhRecepcao}
        />
      }
    />
  );
}

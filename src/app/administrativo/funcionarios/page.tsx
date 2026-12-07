import { redirect } from "next/navigation";

import { Texto } from "@/presentation/components/atoms/texto.component";
import { AdministrativoPage } from "@/presentation/components/pages/administrativo.page";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { CabecalhoDoShellContainer } from "@/modules/clientes/presentation/view-models/avisos-cadastro/cabecalho-do-shell.container";
import { ehDoAdm } from "@/shared/kernel/papeis";
import { ROTA_ADM, ROTA_ADM_FUNCIONARIOS } from "@/shared/kernel/setores";

export default async function Page() {
  const sessao = await exigirSessao();
  if (!ehDoAdm(sessao.papel, sessao.setor)) redirect("/");
  const navegacao = await carregarSetoresDaNavegacao();

  return (
    <AdministrativoPage
      header={<CabecalhoDoShellContainer sessao={sessao} />}
      nav={<ShellNavContainer setores={navegacao} rotaAtual={ROTA_ADM} />}
      rotaAtual={ROTA_ADM_FUNCIONARIOS}
      conteudo={
        <Texto variante="apoio">A lista de Funcionários e Líderes ainda não está disponível.</Texto>
      }
    />
  );
}

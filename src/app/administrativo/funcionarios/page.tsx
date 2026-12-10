import { redirect } from "next/navigation";

import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { AdministrativoPage } from "@/presentation/components/pages/administrativo.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarRotulosDeSetor,
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { carregarPessoas } from "@/modules/usuarios/presentation/view-models/listar-pessoas/listar-pessoas.server";
import { PessoasListaContainer } from "@/modules/usuarios/presentation/view-models/listar-pessoas/pessoas-lista.container";
import { ehDoAdm, PAPEL_ADMIN } from "@/shared/kernel/papeis";
import { ROTA_ADM, ROTA_ADM_FUNCIONARIOS } from "@/shared/kernel/setores";

export default async function Page() {
  const sessao = await exigirSessao();
  if (sessao.papel !== PAPEL_ADMIN && !ehDoAdm(sessao.papel, sessao.setor)) redirect("/");

  const [navegacao, pessoas, rotulos] = await Promise.all([
    carregarSetoresDaNavegacao(),
    carregarPessoas(),
    carregarRotulosDeSetor(),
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
      titulo="Funcionários e Líderes"
      conteudo={
        pessoas.ok ? (
          <PessoasListaContainer iniciais={pessoas.value} rotulosDeSetor={rotulos} />
        ) : (
          <FalhaDeCarga
            texto="Não foi possível carregar as pessoas. Tente novamente."
            tentarNovamenteHref={ROTA_ADM_FUNCIONARIOS}
          />
        )
      }
    />
  );
}

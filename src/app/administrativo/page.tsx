import { redirect } from "next/navigation";

import { SecaoDeFormularios } from "@/presentation/components/organisms/secao-de-formularios.component";
import { ResumoDoAdmPage } from "@/presentation/components/pages/resumo-do-adm.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { BuscarClienteContainer } from "@/modules/clientes/presentation/view-models/buscar-cliente/buscar-cliente.container";
import { filasDoAtor } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";
import { carregarCardsDasFilas } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { ehDoAdm, PAPEL_ADMIN } from "@/shared/kernel/papeis";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";
import { ROTA_ADM } from "@/shared/kernel/setores";

export default async function Page() {
  const sessao = await exigirSessao();
  const ehAdmin = sessao.papel === PAPEL_ADMIN;
  if (!ehAdmin && !ehDoAdm(sessao.papel, sessao.setor)) redirect("/");
  const navegacao = await carregarSetoresDaNavegacao();
  const filas = pode(sessao, "ver_ficha")
    ? await carregarCardsDasFilas(filasDoAtor(sessao))
    : undefined;

  return (
    <ResumoDoAdmPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      nav={<ShellNavContainer setores={navegacao} rotaAtual={ROTA_ADM} />}
      semSetores={ehAdmin}
      formularios={
        filas !== undefined && (
          <SecaoDeFormularios filas={filas} href={ROTA_FICHAS} tentarNovamenteHref={ROTA_ADM} />
        )
      }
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

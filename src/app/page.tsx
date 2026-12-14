import { redirect } from "next/navigation";

import { SecaoDeFormularios } from "@/presentation/components/organisms/secao-de-formularios.component";
import { HomePage } from "@/presentation/components/pages/home.page";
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
import { escopoDoUsuario } from "@/shared/kernel/escopo-do-usuario";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

export default async function Home() {
  const sessao = await exigirSessao();
  const { home } = escopoDoUsuario(sessao);
  if (home !== "/") redirect(home);

  const setores = await carregarSetoresDaNavegacao();
  const filas = pode(sessao, "ver_ficha")
    ? await carregarCardsDasFilas(filasDoAtor(sessao))
    : undefined;

  return (
    <HomePage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      nav={<ShellNavContainer setores={setores} />}
      formularios={
        filas !== undefined && (
          <SecaoDeFormularios filas={filas} href={ROTA_FICHAS} tentarNovamenteHref="/" />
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

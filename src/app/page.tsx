import { redirect } from "next/navigation";

import { HomePage } from "@/presentation/components/pages/home.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { BuscarClienteContainer } from "@/modules/clientes/presentation/view-models/buscar-cliente/buscar-cliente.container";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { escopoDoUsuario } from "@/shared/kernel/escopo-do-usuario";

export default async function Home() {
  const sessao = await exigirSessao();
  const { home } = escopoDoUsuario(sessao);
  if (home !== "/") redirect(home);

  const setores = await carregarSetoresDaNavegacao();

  return (
    <HomePage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      nav={<ShellNavContainer setores={setores} />}
      comFormularios={pode(sessao, "ver_ficha")}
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

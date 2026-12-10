import { redirect } from "next/navigation";

import { CriarClientePage } from "@/presentation/components/pages/criar-cliente.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import { exigirSessao } from "@/presentation/view-models/shell/shell.server";
import { CriarClienteContainer } from "@/modules/clientes/presentation/view-models/criar-cliente/criar-cliente.container";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";

export default async function Page() {
  const sessao = await exigirSessao();
  if (sessao.papel !== "admin") redirect("/");

  return (
    <CriarClientePage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      formulario={<CriarClienteContainer />}
    />
  );
}

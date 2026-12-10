import { redirect } from "next/navigation";

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { FeriadosPage } from "@/presentation/components/pages/feriados.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import { exigirSessao } from "@/presentation/view-models/shell/shell.server";
import { FeriadosContainer } from "@/modules/atendimento/presentation/view-models/feriados/feriados.container";
import { carregarFeriados } from "@/modules/atendimento/presentation/view-models/feriados/feriados.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";

export default async function Page() {
  const sessao = await exigirSessao();
  const feriados = await carregarFeriados();
  if (!feriados.ok && feriados.error.code === "FORBIDDEN") redirect("/");

  return (
    <FeriadosPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      conteudo={
        feriados.ok ? (
          <FeriadosContainer feriados={feriados.value} />
        ) : (
          <AvisoDeStatus tipo="erro" texto={feriados.error.message} />
        )
      }
    />
  );
}

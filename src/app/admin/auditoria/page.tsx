import { redirect } from "next/navigation";

import { AuditoriaFeedPage } from "@/presentation/components/pages/auditoria-feed.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSessao,
  carregarSetoresDoFiltro,
  validarSessao,
} from "@/presentation/view-models/shell/shell.server";
import { FeedContainer } from "@/modules/auditoria/presentation/view-models/feed/feed.container";
import { carregarFeedAuditoria } from "@/modules/auditoria/presentation/view-models/feed/feed.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";

export default async function Page() {
  const [sessaoOuNula, feed, setores] = await Promise.all([
    carregarSessao(),
    carregarFeedAuditoria(),
    carregarSetoresDoFiltro(),
  ]);
  const sessao = validarSessao(sessaoOuNula);
  if (!feed.ok) redirect("/");

  return (
    <AuditoriaFeedPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      feed={<FeedContainer initialData={feed.value} setores={setores} />}
    />
  );
}

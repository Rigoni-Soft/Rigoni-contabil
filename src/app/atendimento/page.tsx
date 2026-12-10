import { redirect } from "next/navigation";

import { AtendimentoTemplate } from "@/presentation/components/templates/atendimento-template.component";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarRotulosDeSetor,
  carregarSetoresAtivos,
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { AcoesCentralContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/acoes-central.container";
import { ChatCentralContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/chat-central.container";
import { ListaAtendimentoContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/lista-atendimento.container";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { carregarFila } from "@/modules/atendimento/presentation/view-models/fila/fila.server";
import { carregarMeusAtendimentos } from "@/modules/atendimento/presentation/view-models/meus-atendimentos/meus-atendimentos.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { ROTA_ATENDIMENTO } from "@/shared/kernel/rotas";
import { ehSetor } from "@/shared/kernel/setores";

export default async function Page() {
  const sessao = await exigirSessao();

  const ehAdmin = sessao.papel === "admin";
  const [ativos, rotulos] = await Promise.all([carregarSetoresAtivos(), carregarRotulosDeSetor()]);
  const setor = ehAdmin ? ativos[0]?.slug : sessao.setor;
  if (!setor || !ehSetor(setor)) redirect("/");

  const [setores, fila, meus] = await Promise.all([
    carregarSetoresDaNavegacao(),
    carregarFila(setor),
    carregarMeusAtendimentos(),
  ]);

  return (
    <AtendimentoTemplate
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      nav={<ShellNavContainer setores={setores} rotaAtual={ROTA_ATENDIMENTO} />}
      lista={
        <ListaAtendimentoContainer
          usuarioId={sessao.id}
          setorInicial={setor}
          filaInicial={fila.ok ? fila.value : []}
          meusInicial={meus.ok ? meus.value : []}
          podeEscolherSetor={ehAdmin}
          supervisiona={ehAdmin || sessao.papel === "lider_setor"}
          rotulosDeSetor={rotulos}
          opcoesDeSetor={ativos.map(({ slug, nome }) => ({ valor: slug, rotulo: nome }))}
        />
      }
      chat={<ChatCentralContainer rotulosDeSetor={rotulos} />}
      acoes={<AcoesCentralContainer rotulosDeSetor={rotulos} />}
    />
  );
}

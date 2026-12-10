import { redirect } from "next/navigation";

import { CriarUsuarioPage } from "@/presentation/components/pages/criar-usuario.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresAtivos,
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { CriarUsuarioContainer } from "@/modules/usuarios/presentation/view-models/criar-usuario/criar-usuario.container";
import type { PapelCadastravel } from "@/shared/kernel/papeis";
import { SETOR_ADM } from "@/shared/kernel/setores";

export default async function Page() {
  const sessao = await exigirSessao();
  if (sessao.papel !== "admin" && sessao.papel !== "lider_setor") redirect("/");

  const setores =
    sessao.papel === "admin"
      ? (await carregarSetoresAtivos()).filter((setor) => setor.slug === SETOR_ADM)
      : await carregarSetoresDaNavegacao();
  const papeisDisponiveis: PapelCadastravel[] =
    sessao.papel === "admin" ? ["lider_setor", "funcionario"] : ["funcionario"];

  return (
    <CriarUsuarioPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      falhou={setores.length === 0}
      formulario={
        <CriarUsuarioContainer papeisDisponiveis={papeisDisponiveis} setoresDisponiveis={setores} />
      }
    />
  );
}

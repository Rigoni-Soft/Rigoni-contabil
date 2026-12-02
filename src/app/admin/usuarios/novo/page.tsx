import { redirect } from "next/navigation";

import { CriarUsuarioPage } from "@/presentation/components/pages/criar-usuario.page";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { CabecalhoDoShellContainer } from "@/modules/clientes/presentation/view-models/avisos-cadastro/cabecalho-do-shell.container";
import { CriarUsuarioContainer } from "@/modules/usuarios/presentation/view-models/criar-usuario/criar-usuario.container";
import type { PapelCadastravel } from "@/shared/kernel/papeis";
import { SETOR_ADM } from "@/shared/kernel/setores";

export default async function Page() {
  const sessao = await exigirSessao();
  if (sessao.papel !== "admin" && sessao.papel !== "lider_setor") redirect("/");

  // O Admin só cadastra dentro do ADM (ADR 0015); o Líder já recebe apenas o próprio Setor.
  const setores = (await carregarSetoresDaNavegacao()).filter(
    (setor) => sessao.papel !== "admin" || setor.slug === SETOR_ADM,
  );
  const papeisDisponiveis: PapelCadastravel[] =
    sessao.papel === "admin" ? ["lider_setor", "funcionario"] : ["funcionario"];

  return (
    <CriarUsuarioPage
      header={<CabecalhoDoShellContainer sessao={sessao} />}
      formulario={
        <CriarUsuarioContainer papeisDisponiveis={papeisDisponiveis} setoresDisponiveis={setores} />
      }
    />
  );
}

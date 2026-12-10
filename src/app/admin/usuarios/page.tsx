import { redirect } from "next/navigation";

import { UsuariosLista } from "@/presentation/components/organisms/usuarios-lista.component";
import { UsuariosListaPage } from "@/presentation/components/pages/usuarios-lista.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarRotulosDeSetor,
  carregarSessao,
  validarSessao,
} from "@/presentation/view-models/shell/shell.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { pessoasVisiveisNaLista } from "@/modules/usuarios/presentation/view-models/listar-pessoas/listar-pessoas.presenter";
import { carregarPessoas } from "@/modules/usuarios/presentation/view-models/listar-pessoas/listar-pessoas.server";
import { PAPEL_ADMIN } from "@/shared/kernel/papeis";

export default async function Page() {
  const [sessaoOuNula, usuarios, rotulos] = await Promise.all([
    carregarSessao(),
    carregarPessoas(),
    carregarRotulosDeSetor(),
  ]);
  const sessao = validarSessao(sessaoOuNula);
  if (sessao.papel !== PAPEL_ADMIN) redirect("/");

  return (
    <UsuariosListaPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      falhou={!usuarios.ok}
      lista={
        usuarios.ok && (
          <UsuariosLista
            usuarios={pessoasVisiveisNaLista(usuarios.value)}
            rotulosDeSetor={rotulos}
          />
        )
      }
    />
  );
}

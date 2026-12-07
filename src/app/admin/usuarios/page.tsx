import { redirect } from "next/navigation";

import { GrupoDeAcoes } from "@/presentation/components/atoms/grupo-de-acoes.component";
import { UsuariosLista } from "@/presentation/components/organisms/usuarios-lista.component";
import { UsuariosListaPage } from "@/presentation/components/pages/usuarios-lista.page";
import {
  carregarRotulosDeSetor,
  carregarSessao,
  validarSessao,
} from "@/presentation/view-models/shell/shell.server";
import { CabecalhoDoShellContainer } from "@/modules/clientes/presentation/view-models/avisos-cadastro/cabecalho-do-shell.container";
import { AlterarPapelContainer } from "@/modules/usuarios/presentation/view-models/alterar-papel/alterar-papel.container";
import { AnuncioDaListaContainer } from "@/modules/usuarios/presentation/view-models/anuncio-da-lista/anuncio-da-lista.container";
import { DesativarUsuarioContainer } from "@/modules/usuarios/presentation/view-models/desativar-usuario/desativar-usuario.container";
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
      header={<CabecalhoDoShellContainer sessao={sessao} />}
      falhou={!usuarios.ok}
      lista={
        usuarios.ok && (
          <AnuncioDaListaContainer>
            <UsuariosLista
              usuarios={usuarios.value.filter((u) => !u.desativado || u.desativacaoPendente)}
              rotulosDeSetor={rotulos}
              acoes={({ acoes, ...usuario }) => (
                <GrupoDeAcoes>
                  {(acoes.includes("promover") || acoes.includes("rebaixar")) && (
                    <AlterarPapelContainer
                      usuarioId={usuario.id}
                      nome={usuario.nome}
                      papel={usuario.papel}
                    />
                  )}
                  {acoes.includes("desativar") && (
                    <DesativarUsuarioContainer
                      usuarioId={usuario.id}
                      nome={usuario.nome}
                      desativacaoPendente={usuario.desativacaoPendente}
                    />
                  )}
                </GrupoDeAcoes>
              )}
            />
          </AnuncioDaListaContainer>
        )
      }
    />
  );
}

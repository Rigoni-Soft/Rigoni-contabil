import { redirect } from "next/navigation";

import { GrupoDeAcoes } from "@/presentation/components/atoms/grupo-de-acoes.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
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
import { carregarUsuarios } from "@/modules/usuarios/presentation/view-models/listar-usuarios/listar-usuarios.server";

export default async function Page() {
  const [sessaoOuNula, usuarios, rotulos] = await Promise.all([
    carregarSessao(),
    carregarUsuarios(),
    carregarRotulosDeSetor(),
  ]);
  const sessao = validarSessao(sessaoOuNula);
  if (!usuarios.ok && usuarios.error.code === "FORBIDDEN") redirect("/");

  return (
    <UsuariosListaPage
      header={<CabecalhoDoShellContainer sessao={sessao} />}
      falhou={!usuarios.ok}
      lista={
        !usuarios.ok ? (
          <FalhaDeCarga
            texto="Houve um erro ao ler os dados. Tente novamente."
            tentarNovamenteHref="/admin/usuarios"
          />
        ) : (
          <AnuncioDaListaContainer>
            <UsuariosLista
              usuarios={usuarios.value}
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

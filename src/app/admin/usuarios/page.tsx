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
import { DesativarUsuarioContainer } from "@/modules/usuarios/presentation/view-models/desativar-usuario/desativar-usuario.container";
import { carregarUsuarios } from "@/modules/usuarios/presentation/view-models/listar-usuarios/listar-usuarios.server";

export default async function Page() {
  const [sessaoOuNula, usuarios, rotulos] = await Promise.all([
    carregarSessao(),
    carregarUsuarios(),
    carregarRotulosDeSetor(),
  ]);
  const sessao = validarSessao(sessaoOuNula);
  if (!usuarios.ok) redirect("/");
  const acoesPorId = new Map(usuarios.value.map((u) => [u.id, u.acoes]));

  return (
    <UsuariosListaPage
      header={<CabecalhoDoShellContainer sessao={sessao} />}
      lista={
        <UsuariosLista
          usuarios={usuarios.value}
          rotulosDeSetor={rotulos}
          acoes={(usuario) => {
            const acoes = acoesPorId.get(usuario.id) ?? [];
            return (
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
            );
          }}
        />
      }
    />
  );
}

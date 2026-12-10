import { notFound, redirect } from "next/navigation";

import { GrupoDeAcoes } from "@/presentation/components/atoms/grupo-de-acoes.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { TelaDaPessoa } from "@/presentation/components/organisms/tela-da-pessoa.component";
import { TelaDaPessoaPage } from "@/presentation/components/pages/tela-da-pessoa.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarRotulosDeSetor,
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { AlterarPapelContainer } from "@/modules/usuarios/presentation/view-models/alterar-papel/alterar-papel.container";
import { AnuncioDaListaContainer } from "@/modules/usuarios/presentation/view-models/anuncio-da-lista/anuncio-da-lista.container";
import { DesativarUsuarioContainer } from "@/modules/usuarios/presentation/view-models/desativar-usuario/desativar-usuario.container";
import { carregarPessoas } from "@/modules/usuarios/presentation/view-models/listar-pessoas/listar-pessoas.server";
import { ehDoAdm, PAPEL_ADMIN } from "@/shared/kernel/papeis";
import { ROTA_ADM, ROTA_ADM_FUNCIONARIOS, rotuloDoSetor } from "@/shared/kernel/setores";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const sessao = await exigirSessao();
  if (sessao.papel !== PAPEL_ADMIN && !ehDoAdm(sessao.papel, sessao.setor)) redirect("/");

  const [{ id }, navegacao, pessoas, rotulos] = await Promise.all([
    params,
    carregarSetoresDaNavegacao(),
    carregarPessoas(),
    carregarRotulosDeSetor(),
  ]);
  const pessoa = pessoas.ok ? pessoas.value.find((p) => p.id === id) : undefined;
  if (pessoas.ok && !pessoa) notFound();

  const header = (
    <CabecalhoDoShellContainer
      sessao={sessao}
      sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
    />
  );
  const nav = <ShellNavContainer setores={navegacao} rotaAtual={ROTA_ADM} />;
  if (!pessoa) {
    return (
      <TelaDaPessoaPage
        header={header}
        nav={nav}
        titulo="Não foi possível carregar a pessoa"
        conteudo={
          <FalhaDeCarga
            texto="Houve um erro ao ler os dados. Tente novamente."
            tentarNovamenteHref={`${ROTA_ADM_FUNCIONARIOS}/${id}`}
          />
        }
      />
    );
  }

  const podeAlterarPapel = pessoa.acoes.includes("promover") || pessoa.acoes.includes("rebaixar");
  const podeDesativar = pessoa.acoes.includes("desativar");

  return (
    <TelaDaPessoaPage
      header={header}
      nav={nav}
      titulo={pessoa.nome}
      conteudo={
        <TelaDaPessoa
          email={pessoa.email}
          papel={pessoa.papel}
          setor={rotuloDoSetor(rotulos, pessoa.setor)}
          desativado={pessoa.desativado}
          desativacaoPendente={pessoa.desativacaoPendente}
          acoes={
            <AnuncioDaListaContainer rotulo="Ações sobre a pessoa">
              <GrupoDeAcoes>
                {podeAlterarPapel && (
                  <AlterarPapelContainer
                    usuarioId={pessoa.id}
                    nome={pessoa.nome}
                    papel={pessoa.papel}
                  />
                )}
                {podeDesativar && (
                  <DesativarUsuarioContainer
                    usuarioId={pessoa.id}
                    nome={pessoa.nome}
                    ehLider={pessoa.papel === "lider_setor"}
                    desativacaoPendente={pessoa.desativacaoPendente}
                  />
                )}
                {!podeAlterarPapel && !podeDesativar && (
                  <Texto variante="apoio">Você não tem ações sobre esta pessoa.</Texto>
                )}
              </GrupoDeAcoes>
            </AnuncioDaListaContainer>
          }
        />
      }
    />
  );
}

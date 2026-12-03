import { CabecalhoDeTela } from "@/presentation/components/molecules/cabecalho-de-tela.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";

type UsuariosListaPageProps = {
  header: React.ReactNode;
  lista: React.ReactNode;
  falhou?: boolean;
};

export function UsuariosListaPage({ header, lista, falhou }: UsuariosListaPageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      largura="lista"
      cabecalho={
        <CabecalhoDeTela
          voltarHref="/"
          titulo={falhou ? "Não foi possível carregar os usuários" : "Usuários"}
          descricao={
            falhou
              ? undefined
              : "O Admin só age no Setor Administrativo, e o último usuário ativo dele não pode ser desativado."
          }
        />
      }
      conteudo={
        falhou ? (
          <FalhaDeCarga
            texto="Houve um erro ao ler os dados. Tente novamente."
            tentarNovamenteHref="/admin/usuarios"
          />
        ) : (
          lista
        )
      }
    />
  );
}

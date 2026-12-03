import { CabecalhoDeTela } from "@/presentation/components/molecules/cabecalho-de-tela.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";

type CriarUsuarioPageProps = {
  header: React.ReactNode;
  formulario: React.ReactNode;
  falhou?: boolean;
};

export function CriarUsuarioPage({ header, formulario, falhou }: CriarUsuarioPageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      largura="cadastro"
      cabecalho={
        <CabecalhoDeTela
          voltarHref="/"
          titulo={
            falhou ? "Não foi possível carregar os Setores" : "Cadastrar Líder ou Funcionário"
          }
        />
      }
      conteudo={
        falhou ? (
          <FalhaDeCarga
            texto="Houve um erro ao ler os dados. Tente novamente."
            tentarNovamenteHref="/admin/usuarios/novo"
          />
        ) : (
          formulario
        )
      }
    />
  );
}

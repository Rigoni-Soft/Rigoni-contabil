import { ListaComDivisores } from "@/presentation/components/atoms/lista-com-divisores.component";
import { LinhaDeUsuario } from "@/presentation/components/molecules/linha-de-usuario.component";
import { PAPEL_LABEL } from "@/shared/kernel/papeis";
import { rotuloDoSetor } from "@/shared/kernel/setores";

type UsuarioListado = {
  id: string;
  nome: string;
  email: string;
  papel: string;
  setor: string;
  desativacaoPendente?: boolean;
};

type UsuariosListaProps = {
  usuarios: UsuarioListado[];
  /** Slug → nome de todos os Setores, inclusive inativos. */
  rotulosDeSetor: Record<string, string>;
  acoes: (usuario: UsuarioListado) => React.ReactNode;
};

export function UsuariosLista({ usuarios, rotulosDeSetor, acoes }: UsuariosListaProps) {
  return (
    <ListaComDivisores cartao>
      {usuarios.map((usuario) => (
        <LinhaDeUsuario
          key={usuario.id}
          nome={usuario.nome}
          resumo={`${usuario.email} · ${PAPEL_LABEL[usuario.papel] ?? usuario.papel} · ${rotuloDoSetor(rotulosDeSetor, usuario.setor)}`}
          desativacaoPendente={usuario.desativacaoPendente}
          acoes={acoes(usuario)}
        />
      ))}
    </ListaComDivisores>
  );
}

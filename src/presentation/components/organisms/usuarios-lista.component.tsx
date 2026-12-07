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
  desativado?: boolean;
  desativacaoPendente?: boolean;
};

type UsuariosListaProps<T extends UsuarioListado> = {
  usuarios: T[];
  rotulosDeSetor: Record<string, string>;
  href?: (usuario: T) => string;
};

export function UsuariosLista<T extends UsuarioListado>({
  usuarios,
  rotulosDeSetor,
  href,
}: UsuariosListaProps<T>) {
  return (
    <ListaComDivisores cartao>
      {usuarios.map((usuario) => (
        <LinhaDeUsuario
          key={usuario.id}
          nome={usuario.nome}
          resumo={`${usuario.email} · ${PAPEL_LABEL[usuario.papel] ?? usuario.papel} · ${rotuloDoSetor(rotulosDeSetor, usuario.setor)}`}
          href={href?.(usuario)}
          desativado={usuario.desativado}
          desativacaoPendente={usuario.desativacaoPendente}
        />
      ))}
    </ListaComDivisores>
  );
}

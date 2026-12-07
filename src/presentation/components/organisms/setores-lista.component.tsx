import { ListaComDivisores } from "@/presentation/components/atoms/lista-com-divisores.component";
import { LinhaDeSetor } from "@/presentation/components/molecules/linha-de-setor.component";
import { ROTA_ADM_SETORES } from "@/shared/kernel/setores";

type SetorListado = {
  slug: string;
  nome: string;
  ativo: boolean;
  recepcao: boolean;
  lider: string | null;
  pessoasAtivas: number;
};

export function SetoresLista({ setores }: { setores: SetorListado[] }) {
  return (
    <ListaComDivisores cartao>
      {setores.map(({ slug, ...setor }) => (
        <LinhaDeSetor key={slug} href={`${ROTA_ADM_SETORES}/${slug}`} {...setor} />
      ))}
    </ListaComDivisores>
  );
}

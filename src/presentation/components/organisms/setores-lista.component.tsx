import { ListaComDivisores } from "@/presentation/components/atoms/lista-com-divisores.component";
import {
  LinhaDeSetor,
  type LinhaDeSetorProps,
} from "@/presentation/components/molecules/linha-de-setor.component";
import { ROTA_ADM_SETORES } from "@/shared/kernel/setores";

type SetorListado = Omit<LinhaDeSetorProps, "href"> & { slug: string };

export function SetoresLista({ setores }: { setores: SetorListado[] }) {
  return (
    <ListaComDivisores cartao>
      {setores.map(({ slug, ...setor }) => (
        <LinhaDeSetor key={slug} href={`${ROTA_ADM_SETORES}/${slug}`} {...setor} />
      ))}
    </ListaComDivisores>
  );
}

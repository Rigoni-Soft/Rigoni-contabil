import { Caixa, Pilha } from "@/presentation/components/atoms/caixa.component";
import { TituloDoGrupo } from "@/presentation/components/atoms/titulo-de-grupo.component";
import {
  PassoDaTrilha,
  type PassoDaTrilhaProps,
} from "@/presentation/components/molecules/passo-da-trilha.component";
import { MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";

export type PassoDaTrilhaItem = Omit<PassoDaTrilhaProps, "aoEscolher"> & { id: string };

type TrilhaDePassosProps = {
  passos: PassoDaTrilhaItem[];
  aoEscolher: (id: string) => void;
};

export function TrilhaDePassos({ passos, aoEscolher }: TrilhaDePassosProps) {
  return (
    <Caixa como="nav" aria-label="Passos do formulário" className={MOLDURA_DO_CARTAO}>
      <Pilha espaco={2}>
        <TituloDoGrupo>Passos</TituloDoGrupo>
        {passos.map(({ id, ...passo }) => (
          <PassoDaTrilha key={id} {...passo} aoEscolher={() => aoEscolher(id)} />
        ))}
      </Pilha>
    </Caixa>
  );
}

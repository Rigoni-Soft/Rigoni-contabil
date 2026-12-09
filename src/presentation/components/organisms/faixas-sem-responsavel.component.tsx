import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { FaixaSemResponsavel } from "@/presentation/components/molecules/faixa-sem-responsavel.component";

export function FaixasSemResponsavel({ setores }: { setores: string[] }) {
  if (setores.length === 0) return null;

  return (
    <Pilha espaco={2}>
      {setores.map((setor) => (
        <FaixaSemResponsavel key={setor} setor={setor} />
      ))}
    </Pilha>
  );
}

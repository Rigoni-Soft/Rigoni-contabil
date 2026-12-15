import { Caixa, Pilha } from "@/presentation/components/atoms/caixa.component";
import { ListaComDivisores } from "@/presentation/components/atoms/lista-com-divisores.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";

export type EventoDaFicha = {
  id: string;
  rotulo: string;
  detalhe?: string;
  autor: string;
  quando: string;
};

export function LinhaDoTempoDaFicha({ eventos }: { eventos: EventoDaFicha[] }) {
  return (
    <Pilha espaco={3} className={MOLDURA_DO_CARTAO}>
      <Texto como="h2" variante="subtela">
        Linha do tempo
      </Texto>
      {eventos.length === 0 ? (
        <Texto variante="apoio">Nada registrado ainda.</Texto>
      ) : (
        <ListaComDivisores>
          {eventos.map(({ id, rotulo, detalhe, autor, quando }) => (
            <Caixa como="li" key={id} className="px-4 py-3">
              <Texto variante="destaque">{rotulo}</Texto>
              {detalhe && <Texto variante="corpo">{detalhe}</Texto>}
              <Texto variante="apoio">
                {autor} · {quando}
              </Texto>
            </Caixa>
          ))}
        </ListaComDivisores>
      )}
    </Pilha>
  );
}

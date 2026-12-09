import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Caixa, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { ListaComDivisores } from "@/presentation/components/atoms/lista-com-divisores.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";
import { Button } from "@/presentation/components/ui/button";

export type PendenciaDoPasso = { passoId: string; rotulo: string; mensagens: string[] };

type RevisaoDaFichaProps = {
  pendencias: PendenciaDoPasso[];
  podeEnviar: boolean;
  enviando: boolean;
  enviada: boolean;
  erro?: string;
  aoIrParaPasso: (passoId: string) => void;
  aoEnviar: () => void;
  aoVoltar: () => void;
};

export function RevisaoDaFicha({
  pendencias,
  podeEnviar,
  enviando,
  enviada,
  erro,
  aoIrParaPasso,
  aoEnviar,
  aoVoltar,
}: RevisaoDaFichaProps) {
  return (
    <CartaoDoPasso
      titulo="Revisão"
      apoio={
        enviada
          ? "A Ficha foi enviada."
          : "Confira o que falta. Para enviar bastam o nome, a data e o Regime."
      }
      colunas={false}
    >
      <Pilha espaco={4}>
        {pendencias.length === 0 ? (
          <AvisoDeStatus tipo="sucesso" legivel texto="Nada pendente." />
        ) : (
          <ListaComDivisores>
            {pendencias.map(({ passoId, rotulo, mensagens }) => (
              <Caixa como="li" key={passoId} className="px-4 py-3">
                <Linha justificar="entre" alinhar="centro" espaco={3} quebra>
                  <Pilha espaco={1} className="min-w-0 flex-1 basis-56">
                    <Texto variante="destaque">{rotulo}</Texto>
                    {mensagens.map((mensagem) => (
                      <Texto key={mensagem} variante="apoio">
                        {mensagem}
                      </Texto>
                    ))}
                  </Pilha>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`Ir para ${rotulo}`}
                    onClick={() => aoIrParaPasso(passoId)}
                  >
                    Ir para o passo
                  </Button>
                </Linha>
              </Caixa>
            ))}
          </ListaComDivisores>
        )}
        {erro && <AvisoDeStatus tipo="erro" legivel texto={erro} />}
        <Linha espaco={2} quebra>
          <Button type="button" variant="outline" onClick={aoVoltar}>
            Anterior
          </Button>
          {!enviada && (
            <Button
              type="button"
              aria-disabled={!podeEnviar || enviando || undefined}
              aria-busy={enviando || undefined}
              onClick={() => {
                if (podeEnviar && !enviando) aoEnviar();
              }}
            >
              {enviando ? "Enviando…" : "Enviar"}
            </Button>
          )}
        </Linha>
      </Pilha>
    </CartaoDoPasso>
  );
}

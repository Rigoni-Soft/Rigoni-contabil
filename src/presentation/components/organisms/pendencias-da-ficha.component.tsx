import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Caixa, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { ListaComDivisores } from "@/presentation/components/atoms/lista-com-divisores.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { Button } from "@/presentation/components/ui/button";

export type PendenciaDoPasso = { passoId: string; rotulo: string; mensagens: string[] };

type PendenciasDaFichaProps = {
  pendencias: PendenciaDoPasso[];
  enviada: boolean;
  instrucao?: string;
  aoIrParaPasso: (passoId: string) => void;
};

export function PendenciasDaFicha({
  pendencias,
  enviada,
  instrucao = "Confira o que falta. Para enviar bastam o nome, a data e o Regime.",
  aoIrParaPasso,
}: PendenciasDaFichaProps) {
  if (enviada) return <AvisoDeStatus tipo="sucesso" legivel texto="O formulário foi enviado." />;
  if (pendencias.length === 0) {
    return <AvisoDeStatus tipo="sucesso" legivel texto="Nada pendente." />;
  }
  return (
    <Pilha espaco={2}>
      <Texto variante="apoio">{instrucao}</Texto>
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
                onClick={() => aoIrParaPasso(passoId)}
              >
                Ir para {rotulo}
              </Button>
            </Linha>
          </Caixa>
        ))}
      </ListaComDivisores>
    </Pilha>
  );
}

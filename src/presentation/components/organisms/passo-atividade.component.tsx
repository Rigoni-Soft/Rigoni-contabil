import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Caixa, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { ListaComDivisores } from "@/presentation/components/atoms/lista-com-divisores.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";
import {
  ResultadoDeAtividade,
  type AtividadeDoPasso,
} from "@/presentation/components/molecules/resultado-de-atividade.component";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { contarCaracteres, TAMANHO_MINIMO_DO_TERMO_DE_BUSCA } from "@/shared/kernel/texto";

type PassoAtividadeProps = {
  termo: string;
  aoMudarTermo: (termo: string) => void;
  aoFecharBusca: () => void;
  buscando: boolean;
  resultados: AtividadeDoPasso[];
  escolhidas: AtividadeDoPasso[];
  ocupado: boolean;
  erro?: string;
  aoDefinirPrincipal: (cnae: string) => void;
  aoAdicionarSecundaria: (cnae: string) => void;
  aoRemover: (cnae: string) => void;
};

export function PassoAtividade({
  termo,
  aoMudarTermo,
  aoFecharBusca,
  buscando,
  resultados,
  escolhidas,
  ocupado,
  erro,
  aoDefinirPrincipal,
  aoAdicionarSecundaria,
  aoRemover,
}: PassoAtividadeProps) {
  const principal = escolhidas.find((a) => a.principal);
  const secundarias = escolhidas.filter((a) => !a.principal);
  const jaEscolhida = (cnae: string) => escolhidas.some((a) => a.cnae === cnae);

  return (
    <CartaoDoPasso
      titulo="Atividade"
      apoio="Busque pela descrição ou pelo CNAE. O enquadramento é uma sugestão, não uma decisão."
      colunas={false}
    >
      <Pilha espaco={4}>
        <Pilha espaco={1}>
          <Linha alinhar="centro" justificar="entre" espaco={2} quebra>
            <Label htmlFor="ficha-atividade-busca">Descrição ou CNAE</Label>
            {termo !== "" && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  aoFecharBusca();
                  document.getElementById("ficha-atividade-busca")?.focus();
                }}
              >
                Fechar busca
              </Button>
            )}
          </Linha>
          <Input
            id="ficha-atividade-busca"
            value={termo}
            placeholder={`Digite ao menos ${TAMANHO_MINIMO_DO_TERMO_DE_BUSCA} caracteres`}
            aria-invalid={erro ? true : undefined}
            aria-describedby={erro ? "ficha-atividade-erro" : undefined}
            onChange={(evento) => aoMudarTermo(evento.target.value)}
            onKeyDown={(evento) => {
              if (evento.key === "Escape" && termo !== "") aoFecharBusca();
            }}
          />
        </Pilha>

        {buscando && (
          <Texto variante="apoio" role="status">
            Buscando…
          </Texto>
        )}
        {erro && <AvisoDeStatus id="ficha-atividade-erro" tipo="erro" legivel texto={erro} />}
        {!buscando &&
          !erro &&
          contarCaracteres(termo.trim()) >= TAMANHO_MINIMO_DO_TERMO_DE_BUSCA &&
          resultados.length === 0 && (
            <Texto variante="apoio" role="status">
              Nenhuma atividade encontrada.
            </Texto>
          )}

        {resultados.length > 0 && (
          <ListaComDivisores>
            {resultados.map((atividade) => (
              <Caixa como="li" key={atividade.cnae}>
                <ResultadoDeAtividade
                  atividade={{ ...atividade, principal: atividade.cnae === principal?.cnae }}
                  ocupado={ocupado}
                  escolhida={jaEscolhida(atividade.cnae)}
                  aoDefinirPrincipal={
                    atividade.cnae === principal?.cnae
                      ? undefined
                      : () => aoDefinirPrincipal(atividade.cnae)
                  }
                  aoAdicionarSecundaria={
                    jaEscolhida(atividade.cnae)
                      ? undefined
                      : () => aoAdicionarSecundaria(atividade.cnae)
                  }
                />
              </Caixa>
            ))}
          </ListaComDivisores>
        )}

        <Pilha espaco={2}>
          <Texto como="h3" variante="destaque">
            Atividade principal
          </Texto>
          {principal ? (
            <ResultadoDeAtividade
              atividade={principal}
              ocupado={ocupado}
              aoRemover={() => aoRemover(principal.cnae)}
            />
          ) : (
            <Texto variante="apoio">Nenhuma atividade principal escolhida.</Texto>
          )}
        </Pilha>

        <Pilha espaco={2}>
          <Texto como="h3" variante="destaque">
            Atividades secundárias
          </Texto>
          {secundarias.length === 0 ? (
            <Texto variante="apoio">Nenhuma atividade secundária escolhida.</Texto>
          ) : (
            <ListaComDivisores>
              {secundarias.map((atividade) => (
                <Caixa como="li" key={atividade.cnae}>
                  <ResultadoDeAtividade
                    atividade={atividade}
                    ocupado={ocupado}
                    aoRemover={() => aoRemover(atividade.cnae)}
                  />
                </Caixa>
              ))}
            </ListaComDivisores>
          )}
        </Pilha>
      </Pilha>
    </CartaoDoPasso>
  );
}

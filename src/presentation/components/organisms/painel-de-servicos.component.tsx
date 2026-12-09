import { BadgeCheck, CalendarClock, FileText, Receipt, type LucideIcon } from "lucide-react";

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Grade, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Opcao } from "@/presentation/components/atoms/opcao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { TituloDoGrupo } from "@/presentation/components/atoms/titulo-de-grupo.component";
import { CampoSelect } from "@/presentation/components/molecules/campo-select.component";
import { Button } from "@/presentation/components/ui/button";
import type { IdDeServico } from "@/shared/kernel/servicos-do-cliente";

const ICONE_DA_GUIA: Record<IdDeServico, LucideIcon> = {
  das: Receipt,
  parcelamento: CalendarClock,
  cnd: BadgeCheck,
};

const CLASSE_SERVICO =
  "h-auto min-h-10 justify-start py-1.5 text-left leading-tight whitespace-normal pointer-coarse:min-h-11";

type PainelDeServicosProps = {
  semCliente: boolean;
  guias: readonly { id: IdDeServico; rotulo: string }[];
  servicos: { valor: string; rotulo: string; grupo: "contrato" | "alteracao" }[];
  onEnviarServico: (valor: string) => void;
  enviando: boolean;
  aviso?: { tipo: "erro" | "sucesso"; texto: string };
};

export function PainelDeServicos({
  semCliente,
  guias,
  servicos,
  onEnviarServico,
  enviando,
  aviso,
}: PainelDeServicosProps) {
  const contrato = servicos.find((servico) => servico.grupo === "contrato");
  const alteracoes = servicos.filter((servico) => servico.grupo === "alteracao");

  const feedback = (
    <>
      {enviando && (
        <Texto variante="nota" role="status">
          Enviando…
        </Texto>
      )}
      {aviso && <AvisoDeStatus {...aviso} />}
    </>
  );

  return (
    <Pilha espaco={2}>
      <TituloDoGrupo>Serviços do cliente</TituloDoGrupo>
      {semCliente ? (
        <>
          <Texto variante="nota">Sem Cliente vinculado a este número.</Texto>
          {feedback}
        </>
      ) : (
        <>
          <Grade colunas="duas" espaco={2}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={CLASSE_SERVICO}
              disabled={enviando || !contrato}
              onClick={() => contrato && onEnviarServico(contrato.valor)}
            >
              <FileText aria-hidden="true" />
              Contrato social
            </Button>
            {guias.map(({ id, rotulo }) => {
              const Icone = ICONE_DA_GUIA[id];
              return (
                <Button
                  key={id}
                  type="button"
                  variant="outline"
                  size="sm"
                  className={CLASSE_SERVICO}
                  disabled={enviando || id === "cnd"}
                  onClick={() => onEnviarServico(id)}
                >
                  <Icone aria-hidden="true" />
                  {rotulo}
                </Button>
              );
            })}
          </Grade>
          {!contrato && <Texto variante="nota">Contrato social não cadastrado.</Texto>}
          {feedback}
          <Pilha
            espaco={2}
            como="form"
            onSubmit={(evento) => {
              evento.preventDefault();
              onEnviarServico(String(new FormData(evento.currentTarget).get("alteracao")));
            }}
          >
            <CampoSelect
              id="servico-alteracao"
              rotulo="Alteração contratual"
              name="alteracao"
              required
              defaultValue=""
              disabled={alteracoes.length === 0}
            >
              <Opcao value="" disabled>
                {alteracoes.length === 0 ? "Nenhuma cadastrada" : "Escolha a alteração"}
              </Opcao>
              {alteracoes.map((alteracao) => (
                <Opcao key={alteracao.valor} value={alteracao.valor}>
                  {alteracao.rotulo}
                </Opcao>
              ))}
            </CampoSelect>
            <Button
              type="submit"
              size="sm"
              className="w-full"
              aria-label="Enviar alteração"
              disabled={enviando || alteracoes.length === 0}
            >
              Enviar
            </Button>
          </Pilha>
        </>
      )}
    </Pilha>
  );
}

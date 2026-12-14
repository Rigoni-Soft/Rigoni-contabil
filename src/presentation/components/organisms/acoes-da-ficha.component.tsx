import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { BotaoOcupado } from "@/presentation/components/atoms/botao-ocupado.component";
import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoTextarea } from "@/presentation/components/molecules/campo-textarea.component";
import {
  ConfirmacaoEmModal,
  type ConfirmacaoEmModalProps,
} from "@/presentation/components/molecules/confirmacao-em-modal.component";
import {
  PainelDeDelegacao,
  type PainelDeDelegacaoProps,
} from "@/presentation/components/organisms/painel-de-delegacao.component";
import { MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";

type Acao = { ocupado: boolean; aoAcionar: () => void };

type Devolucao = Pick<
  ConfirmacaoEmModalProps,
  "painelId" | "pendente" | "erro" | "aoAbrir" | "aoFechar" | "aoConfirmar"
> & {
  motivo: string;
  tamanhoMaximo: number;
  aoMudarMotivo: (motivo: string) => void;
};

export type AcoesDaFichaProps = {
  situacao: string;
  delegadoNome?: string;
  motivoDaDevolucao?: string;
  erro?: string;
  refDaSituacao?: React.Ref<HTMLElement>;
  confirmar?: Acao & { rotulo: string };
  enviarAoAdm?: Acao;
  devolver?: Devolucao;
  delegar?: PainelDeDelegacaoProps;
  revogar?: Acao;
};

export function AcoesDaFicha({
  situacao,
  delegadoNome,
  motivoDaDevolucao,
  erro,
  refDaSituacao,
  confirmar,
  enviarAoAdm,
  devolver,
  delegar,
  revogar,
}: AcoesDaFichaProps) {
  const temAcao = confirmar || enviarAoAdm || devolver || delegar || revogar;
  return (
    <Pilha espaco={3} como="section" aria-label="Situação da Ficha" className={MOLDURA_DO_CARTAO}>
      <Texto variante="destaque" ref={refDaSituacao} tabIndex={-1} className="rounded-sm">
        {situacao}
        {delegadoNome && (
          <Texto variante="apoio" como="span" className="font-normal">
            {" "}
            · confirmação delegada a {delegadoNome}
          </Texto>
        )}
      </Texto>
      {motivoDaDevolucao && (
        <AvisoDeStatus tipo="atencao" legivel texto={`Motivo da devolução: ${motivoDaDevolucao}`} />
      )}
      {erro && <AvisoDeStatus tipo="erro" legivel texto={erro} />}
      {temAcao && (
        <Linha espaco={3} quebra alinhar="centro">
          {confirmar && <BotaoOcupado {...confirmar} rotuloEmCurso="Confirmando…" />}
          {enviarAoAdm && (
            <BotaoOcupado
              {...enviarAoAdm}
              rotulo="Enviar ao ADM"
              rotuloEmCurso="Enviando…"
              variante="outline"
            />
          )}
          {devolver && (
            <ConfirmacaoEmModal
              painelId={devolver.painelId}
              pendente={devolver.pendente}
              erro={devolver.erro}
              aoAbrir={devolver.aoAbrir}
              aoFechar={devolver.aoFechar}
              aoConfirmar={devolver.aoConfirmar}
              titulo="Devolver a Ficha"
              rotulo="Devolver"
              rotuloEmCurso="Devolvendo…"
              variante="destructive"
              impedido={!devolver.motivo.trim()}
            >
              <CampoTextarea
                id={`${devolver.painelId}-motivo`}
                rotulo="Motivo da devolução (obrigatório)"
                required
                rows={4}
                maxLength={devolver.tamanhoMaximo}
                value={devolver.motivo}
                onChange={(evento) => devolver.aoMudarMotivo(evento.target.value)}
              />
            </ConfirmacaoEmModal>
          )}
          {delegar && <PainelDeDelegacao {...delegar} />}
          {revogar && (
            <BotaoOcupado
              {...revogar}
              rotulo="Revogar delegação"
              rotuloEmCurso="Revogando…"
              variante="outline"
            />
          )}
        </Linha>
      )}
    </Pilha>
  );
}

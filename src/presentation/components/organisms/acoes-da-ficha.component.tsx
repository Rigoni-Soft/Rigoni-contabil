import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import {
  BotaoOcupado,
  type AcaoOcupavel,
} from "@/presentation/components/atoms/botao-ocupado.component";
import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoTextarea } from "@/presentation/components/molecules/campo-textarea.component";
import {
  ConfirmacaoEmModal,
  type ConfirmacaoControlada,
} from "@/presentation/components/molecules/confirmacao-em-modal.component";
import {
  PainelDeDelegacao,
  type PainelDeDelegacaoProps,
} from "@/presentation/components/organisms/painel-de-delegacao.component";
import { MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";

type Devolucao = ConfirmacaoControlada & {
  motivo: string;
  tamanhoMaximo: number;
  aoMudarMotivo: (motivo: string) => void;
};

export type AcoesDaFichaProps = {
  situacao: string;
  situacaoVisivel?: boolean;
  delegadoNome?: string;
  motivoDaDevolucao?: string;
  erro?: string;
  refDaSituacao?: React.Ref<HTMLElement>;
  confirmar?: AcaoOcupavel & { rotulo: string };
  enviarAoAdm?: AcaoOcupavel;
  devolver?: Devolucao;
  delegar?: PainelDeDelegacaoProps;
  revogar?: AcaoOcupavel;
  conclusao?: React.ReactNode;
};

export function AcoesDaFicha({
  situacao,
  situacaoVisivel,
  delegadoNome,
  motivoDaDevolucao,
  erro,
  refDaSituacao,
  confirmar,
  enviarAoAdm,
  devolver,
  delegar,
  revogar,
  conclusao,
}: AcoesDaFichaProps) {
  const temAcao = confirmar || enviarAoAdm || devolver || delegar || revogar;
  const temQuadro = temAcao || delegadoNome || conclusao;
  const temAviso = motivoDaDevolucao || erro;
  return (
    <Pilha
      espaco={3}
      como="section"
      aria-label="Situação do formulário"
      className={temQuadro || temAviso || situacaoVisivel ? undefined : "sr-only"}
    >
      <Texto
        variante={situacaoVisivel ? "apoio" : "somenteLeitor"}
        ref={refDaSituacao}
        tabIndex={-1}
        className="rounded-sm focus:ring-2 focus:ring-ring focus:outline-none"
      >
        {situacao}
      </Texto>
      {motivoDaDevolucao && (
        <AvisoDeStatus tipo="atencao" legivel texto={`Motivo da devolução: ${motivoDaDevolucao}`} />
      )}
      {erro && <AvisoDeStatus tipo="erro" legivel texto={erro} />}
      {temQuadro && (
        <Pilha espaco={3} className={MOLDURA_DO_CARTAO}>
          {delegadoNome && <Texto variante="apoio">Confirmação delegada a {delegadoNome}</Texto>}
          {conclusao}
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
                  titulo="Devolver o formulário"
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
      )}
    </Pilha>
  );
}

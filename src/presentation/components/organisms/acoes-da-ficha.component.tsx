import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import {
  BotaoExcluir,
  BotaoNeutro,
  BotaoSalvar,
} from "@/presentation/components/atoms/botoes-de-acao.component";
import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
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

type Acao = { ocupado: boolean; aoAcionar: () => void };

type Devolucao = ConfirmacaoControlada & {
  textos: { titulo: string; rotulo: string; rotuloEmCurso: string; campo: string };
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
  confirmar?: Acao & { rotulo: string };
  verificar?: Acao;
  hrefDeProvidenciar?: string;
  enviarAoAdm?: Acao;
  devolver?: Devolucao;
  delegar?: PainelDeDelegacaoProps;
  revogar?: Acao;
  pedidoDeCancelamento?: { pedidoPorNome: string; justificativa: string };
  cancelar?: Devolucao;
  pedirCancelamento?: Devolucao;
  anuirCancelamento?: Acao;
  negarCancelamento?: Devolucao;
};

function PainelComMotivo({ acao }: { acao: Devolucao }) {
  return (
    <ConfirmacaoEmModal
      painelId={acao.painelId}
      pendente={acao.pendente}
      erro={acao.erro}
      aoAbrir={acao.aoAbrir}
      aoFechar={acao.aoFechar}
      aoConfirmar={acao.aoConfirmar}
      titulo={acao.textos.titulo}
      rotulo={acao.textos.rotulo}
      rotuloEmCurso={acao.textos.rotuloEmCurso}
      variante="destructive"
      impedido={!acao.motivo.trim()}
    >
      <CampoTextarea
        id={`${acao.painelId}-motivo`}
        rotulo={acao.textos.campo}
        required
        rows={4}
        maxLength={acao.tamanhoMaximo}
        value={acao.motivo}
        onChange={(evento) => acao.aoMudarMotivo(evento.target.value)}
      />
    </ConfirmacaoEmModal>
  );
}

export function AcoesDaFicha({
  situacao,
  situacaoVisivel,
  delegadoNome,
  motivoDaDevolucao,
  erro,
  refDaSituacao,
  confirmar,
  verificar,
  hrefDeProvidenciar,
  enviarAoAdm,
  devolver,
  delegar,
  revogar,
  pedidoDeCancelamento,
  cancelar,
  pedirCancelamento,
  anuirCancelamento,
  negarCancelamento,
}: AcoesDaFichaProps) {
  const temAcao =
    confirmar ||
    verificar ||
    hrefDeProvidenciar ||
    enviarAoAdm ||
    devolver ||
    delegar ||
    revogar ||
    cancelar ||
    pedirCancelamento ||
    anuirCancelamento ||
    negarCancelamento;
  const temAviso = motivoDaDevolucao || erro || delegadoNome || pedidoDeCancelamento;
  const acoes = temAcao && (
    <>
      {verificar && (
        <BotaoSalvar
          rotulo="Está tudo certo"
          rotuloOcupado="Registrando…"
          ocupado={verificar.ocupado}
          onClick={verificar.aoAcionar}
        />
      )}
      {hrefDeProvidenciar && (
        <LinkDeAcao href={hrefDeProvidenciar} variant="default">
          Providenciar
        </LinkDeAcao>
      )}
      {confirmar && (
        <BotaoSalvar
          rotulo={confirmar.rotulo}
          rotuloOcupado="Confirmando…"
          ocupado={confirmar.ocupado}
          onClick={confirmar.aoAcionar}
        />
      )}
      {enviarAoAdm && (
        <BotaoNeutro
          rotulo="Enviar ao ADM"
          rotuloOcupado="Enviando…"
          ocupado={enviarAoAdm.ocupado}
          onClick={enviarAoAdm.aoAcionar}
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
          titulo={devolver.textos.titulo}
          rotulo={devolver.textos.rotulo}
          rotuloEmCurso={devolver.textos.rotuloEmCurso}
          variante="destructive"
          impedido={!devolver.motivo.trim()}
        >
          <CampoTextarea
            id={`${devolver.painelId}-motivo`}
            rotulo={devolver.textos.campo}
            required
            rows={4}
            maxLength={devolver.tamanhoMaximo}
            value={devolver.motivo}
            onChange={(evento) => devolver.aoMudarMotivo(evento.target.value)}
          />
        </ConfirmacaoEmModal>
      )}
      {delegar && <PainelDeDelegacao {...delegar} />}
      {anuirCancelamento && (
        <BotaoExcluir
          rotulo="Anuir cancelamento"
          rotuloOcupado="Cancelando…"
          ocupado={anuirCancelamento.ocupado}
          onClick={anuirCancelamento.aoAcionar}
        />
      )}
      {negarCancelamento && <PainelComMotivo acao={negarCancelamento} />}
      {pedirCancelamento && <PainelComMotivo acao={pedirCancelamento} />}
      {cancelar && <PainelComMotivo acao={cancelar} />}
      {revogar && (
        <BotaoNeutro
          rotulo="Revogar delegação"
          rotuloOcupado="Revogando…"
          ocupado={revogar.ocupado}
          onClick={revogar.aoAcionar}
        />
      )}
    </>
  );
  return (
    <Pilha
      espaco={3}
      como="section"
      aria-label="Situação do formulário"
      className={temAcao || temAviso || situacaoVisivel ? undefined : "sr-only"}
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
      {pedidoDeCancelamento && (
        <AvisoDeStatus
          tipo="atencao"
          legivel
          texto={`Pedido de cancelamento${
            pedidoDeCancelamento.pedidoPorNome ? ` de ${pedidoDeCancelamento.pedidoPorNome}` : ""
          }: ${pedidoDeCancelamento.justificativa}`}
        />
      )}
      {erro && <AvisoDeStatus tipo="erro" legivel texto={erro} />}
      {delegadoNome && <Texto variante="apoio">Confirmação delegada a {delegadoNome}</Texto>}
      {temAcao && (
        <Linha espaco={3} quebra alinhar="centro" justificar={verificar ? "entre" : "fim"}>
          {verificar && (
            <Texto variante="apoio" className="min-w-0 flex-1 basis-56">
              Confira se o formulário tem o necessário para as providências.
            </Texto>
          )}
          <Linha espaco={3} quebra alinhar="centro" justificar="fim" className="ml-auto">
            {acoes}
          </Linha>
        </Linha>
      )}
    </Pilha>
  );
}

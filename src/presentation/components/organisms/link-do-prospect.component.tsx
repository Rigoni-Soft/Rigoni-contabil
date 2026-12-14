import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { BotaoOcupado } from "@/presentation/components/atoms/botao-ocupado.component";
import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Etiqueta } from "@/presentation/components/atoms/etiqueta.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import {
  ConfirmacaoEmModal,
  type ConfirmacaoEmModalProps,
} from "@/presentation/components/molecules/confirmacao-em-modal.component";
import { TextoCopiavel } from "@/presentation/components/molecules/texto-copiavel.component";
import { MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";

type Acao = { ocupado: boolean; aoAcionar: () => void };

export type LinkDoProspectProps = {
  carregando: boolean;
  situacao?: { rotulo: string; detalhe: string };
  novo?: {
    url: string;
    mensagem: string;
    avisoDoLink?: string;
    avisoDaMensagem?: string;
    aoCopiar: (qual: "url" | "mensagem") => void;
  };
  erro?: string;
  refDoTitulo?: React.Ref<HTMLElement>;
  gerar?: Acao;
  gerarOutro?: Pick<
    ConfirmacaoEmModalProps,
    "painelId" | "pendente" | "erro" | "aoAbrir" | "aoFechar" | "aoConfirmar"
  >;
  revogar?: Acao;
  reabrir?: Acao;
};

export function LinkDoProspect({
  carregando,
  situacao,
  novo,
  erro,
  refDoTitulo,
  gerar,
  gerarOutro,
  revogar,
  reabrir,
}: LinkDoProspectProps) {
  return (
    <Pilha
      espaco={3}
      como="section"
      aria-labelledby="link-do-prospect"
      className={MOLDURA_DO_CARTAO}
    >
      <Linha espaco={3} alinhar="centro" quebra>
        <Texto
          como="h2"
          variante="subtela"
          id="link-do-prospect"
          ref={refDoTitulo}
          tabIndex={-1}
          className="rounded-sm"
        >
          Link do prospect
        </Texto>
        {situacao && <Etiqueta>{situacao.rotulo}</Etiqueta>}
      </Linha>
      <Texto variante="apoio">
        {carregando
          ? "Carregando o link…"
          : (situacao?.detalhe ??
            (gerar &&
              "Gere um link para o futuro cliente preencher a própria Ficha, sem entrar no sistema."))}
      </Texto>
      {novo && (
        <Pilha espaco={4}>
          <TextoCopiavel
            id="link-url"
            rotulo="Link"
            texto={novo.url}
            rotuloDoBotao="Copiar link"
            aviso={novo.avisoDoLink}
            aoCopiar={() => novo.aoCopiar("url")}
          />
          <TextoCopiavel
            id="link-mensagem"
            rotulo="Mensagem sugerida para o WhatsApp"
            texto={novo.mensagem}
            rotuloDoBotao="Copiar mensagem"
            linhas={6}
            aviso={novo.avisoDaMensagem}
            aoCopiar={() => novo.aoCopiar("mensagem")}
          />
        </Pilha>
      )}
      {erro && <AvisoDeStatus tipo="erro" legivel texto={erro} />}
      <Linha espaco={3} quebra alinhar="centro">
        {gerar && (
          <BotaoOcupado
            {...gerar}
            rotulo="Gerar link"
            rotuloEmCurso="Gerando…"
            variante="default"
          />
        )}
        {reabrir && (
          <BotaoOcupado
            {...reabrir}
            rotulo="Reabrir o mesmo link"
            rotuloEmCurso="Reabrindo…"
            variante="outline"
          />
        )}
        {gerarOutro && (
          <ConfirmacaoEmModal
            {...gerarOutro}
            titulo="Gerar outro link"
            rotulo="Gerar outro link"
            rotuloEmCurso="Gerando…"
            variante="outline"
          >
            <Texto variante="corpo">
              O link atual é revogado e deixa de abrir a Ficha. Quem já o recebeu precisa do novo.
            </Texto>
          </ConfirmacaoEmModal>
        )}
        {revogar && (
          <BotaoOcupado
            {...revogar}
            rotulo="Revogar link"
            rotuloEmCurso="Revogando…"
            variante="destructive"
          />
        )}
      </Linha>
    </Pilha>
  );
}

import { Grade } from "@/presentation/components/atoms/caixa.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CampoTextarea } from "@/presentation/components/molecules/campo-textarea.component";
import { ConfirmacaoEmModal } from "@/presentation/components/molecules/confirmacao-em-modal.component";

type CamposDaBaixa = {
  dataDeFim: string;
  motivo: string;
  escritorioQueAssume: string;
  contatoNome: string;
  contatoTelefone: string;
};

type AberturaDeBaixaProps = {
  painelId: string;
  campos: CamposDaBaixa;
  tamanhos: Record<"motivo" | "escritorioQueAssume" | "contatoNome" | "contatoTelefone", number>;
  pendente: boolean;
  erro?: string;
  errosDosCampos?: { dataDeFim?: string; motivo?: string };
  aoMudar: (parcial: Partial<CamposDaBaixa>) => void;
  aoAbrir: () => void;
  aoFechar: () => void;
  aoConfirmar: () => void;
};

export function AberturaDeBaixa({
  painelId,
  campos,
  tamanhos,
  pendente,
  erro,
  errosDosCampos = {},
  aoMudar,
  aoAbrir,
  aoFechar,
  aoConfirmar,
}: AberturaDeBaixaProps) {
  return (
    <ConfirmacaoEmModal
      painelId={painelId}
      titulo="Abrir Ficha de baixa"
      rotulo="Abrir Ficha de baixa"
      rotuloEmCurso="Abrindo…"
      variante="destructive"
      pendente={pendente}
      erro={erro}
      aoAbrir={aoAbrir}
      aoFechar={aoFechar}
      aoConfirmar={aoConfirmar}
    >
      <CampoDeTexto
        id={`${painelId}-data`}
        rotulo="Fim da responsabilidade"
        type="date"
        obrigatorio
        erro={errosDosCampos.dataDeFim}
        value={campos.dataDeFim}
        onChange={(evento) => aoMudar({ dataDeFim: evento.target.value })}
      />
      <CampoTextarea
        id={`${painelId}-motivo`}
        rotulo="Motivo da baixa (obrigatório)"
        required
        rows={3}
        maxLength={tamanhos.motivo}
        erro={errosDosCampos.motivo}
        value={campos.motivo}
        onChange={(evento) => aoMudar({ motivo: evento.target.value })}
      />
      <CampoDeTexto
        id={`${painelId}-escritorio`}
        rotulo="Escritório que assume (opcional)"
        maxLength={tamanhos.escritorioQueAssume}
        value={campos.escritorioQueAssume}
        onChange={(evento) => aoMudar({ escritorioQueAssume: evento.target.value })}
      />
      <Grade colunas="1>2" className="gap-3">
        <CampoDeTexto
          id={`${painelId}-contato-nome`}
          rotulo="Contato do escritório (opcional)"
          maxLength={tamanhos.contatoNome}
          value={campos.contatoNome}
          onChange={(evento) => aoMudar({ contatoNome: evento.target.value })}
        />
        <CampoDeTexto
          id={`${painelId}-contato-telefone`}
          rotulo="Telefone do contato"
          type="tel"
          maxLength={tamanhos.contatoTelefone}
          value={campos.contatoTelefone}
          onChange={(evento) => aoMudar({ contatoTelefone: evento.target.value })}
        />
      </Grade>
    </ConfirmacaoEmModal>
  );
}

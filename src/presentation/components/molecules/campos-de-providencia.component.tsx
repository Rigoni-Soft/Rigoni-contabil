import { Grade, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { PrazoDaProvidencia } from "@/presentation/components/atoms/prazo-da-providencia.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoDeOpcoes } from "@/presentation/components/molecules/campo-de-opcoes.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CampoTextarea } from "@/presentation/components/molecules/campo-textarea.component";

export type ValoresDaProvidencia = {
  estado: string;
  data: string;
  valor: string;
  setorDoAcesso: string;
  responsavel: string;
  observacao: string;
};

type OpcaoDeCampo = { valor: string; rotulo: string };

export type ProvidenciaNoFormulario = {
  chave: string;
  nome: string;
  prazo: { texto: string; vencida: boolean } | null;
  valores: ValoresDaProvidencia;
  opcoesDeEstado: OpcaoDeCampo[];
  rotuloDoValor?: string;
  opcoesDeSetor?: OpcaoDeCampo[];
  aoMudar: (parcial: Partial<ValoresDaProvidencia>) => void;
};

export function CamposDeProvidencia({
  chave,
  nome,
  prazo,
  valores,
  opcoesDeEstado,
  rotuloDoValor,
  opcoesDeSetor,
  aoMudar,
}: ProvidenciaNoFormulario) {
  const id = `providencia-${chave}`;
  return (
    <Pilha espaco={3} como="section" role="group" aria-labelledby={`${id}-nome`}>
      <Linha espaco={2} alinhar="centro" quebra>
        <Texto como="h3" variante="destaque" id={`${id}-nome`}>
          {nome}
        </Texto>
        {prazo && <PrazoDaProvidencia texto={prazo.texto} vencida={prazo.vencida} />}
      </Linha>
      <Grade colunas="1>2>4" className="items-start gap-4">
        <CampoDeOpcoes
          id={`${id}-estado`}
          rotulo="Estado"
          opcoes={opcoesDeEstado}
          value={valores.estado}
          onChange={(evento) => aoMudar({ estado: evento.target.value })}
        />
        <CampoDeTexto
          id={`${id}-data`}
          rotulo="Data"
          type="date"
          value={valores.data}
          onChange={(evento) => aoMudar({ data: evento.target.value })}
        />
        <CampoDeTexto
          id={`${id}-responsavel`}
          rotulo="Responsável"
          maxLength={120}
          value={valores.responsavel}
          onChange={(evento) => aoMudar({ responsavel: evento.target.value })}
        />
        {rotuloDoValor && (
          <CampoDeTexto
            id={`${id}-valor`}
            rotulo={rotuloDoValor}
            maxLength={100}
            value={valores.valor}
            onChange={(evento) => aoMudar({ valor: evento.target.value })}
          />
        )}
        {opcoesDeSetor && (
          <CampoDeOpcoes
            id={`${id}-setor`}
            rotulo="Setor que tem o acesso"
            placeholder="Nenhum"
            opcoes={opcoesDeSetor}
            value={valores.setorDoAcesso}
            onChange={(evento) => aoMudar({ setorDoAcesso: evento.target.value })}
          />
        )}
      </Grade>
      <CampoTextarea
        id={`${id}-observacao`}
        rotulo="Observação"
        maxLength={500}
        rows={2}
        value={valores.observacao}
        onChange={(evento) => aoMudar({ observacao: evento.target.value })}
      />
    </Pilha>
  );
}

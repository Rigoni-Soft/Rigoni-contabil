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
  somenteLeitura?: boolean;
};

function campoDeLeitura(somenteLeitura: boolean) {
  return somenteLeitura ? { readOnly: true, visualizacao: true } : {};
}

export function CamposDeProvidencia({
  chave,
  nome,
  prazo,
  valores,
  opcoesDeEstado,
  rotuloDoValor,
  opcoesDeSetor,
  aoMudar,
  somenteLeitura = false,
}: ProvidenciaNoFormulario) {
  const id = `providencia-${chave}`;
  const leitura = campoDeLeitura(somenteLeitura);
  const rotuloDe = (opcoes: readonly OpcaoDeCampo[], valor: string) =>
    opcoes.find((opcao) => opcao.valor === valor)?.rotulo ?? "";
  return (
    <Pilha espaco={3} como="section" role="group" aria-labelledby={`${id}-nome`}>
      <Linha espaco={2} alinhar="centro" quebra>
        <Texto como="h3" variante="destaque" id={`${id}-nome`}>
          {nome}
        </Texto>
        {prazo && <PrazoDaProvidencia texto={prazo.texto} vencida={prazo.vencida} />}
      </Linha>
      <Grade colunas="1>2>4" className="items-start gap-4">
        {somenteLeitura ? (
          <CampoDeTexto
            id={`${id}-estado`}
            rotulo="Estado"
            value={rotuloDe(opcoesDeEstado, valores.estado)}
            {...leitura}
          />
        ) : (
          <CampoDeOpcoes
            id={`${id}-estado`}
            rotulo="Estado"
            opcoes={opcoesDeEstado}
            value={valores.estado}
            onChange={(evento) => aoMudar({ estado: evento.target.value })}
          />
        )}
        <CampoDeTexto
          id={`${id}-data`}
          rotulo="Data"
          type="date"
          {...leitura}
          value={valores.data}
          onChange={(evento) => aoMudar({ data: evento.target.value })}
        />
        <CampoDeTexto
          id={`${id}-responsavel`}
          rotulo="Responsável"
          maxLength={120}
          {...leitura}
          value={valores.responsavel}
          onChange={(evento) => aoMudar({ responsavel: evento.target.value })}
        />
        {rotuloDoValor && (
          <CampoDeTexto
            id={`${id}-valor`}
            rotulo={rotuloDoValor}
            maxLength={100}
            {...leitura}
            value={valores.valor}
            onChange={(evento) => aoMudar({ valor: evento.target.value })}
          />
        )}
        {opcoesDeSetor && somenteLeitura && (
          <CampoDeTexto
            id={`${id}-setor`}
            rotulo="Setor que tem o acesso"
            value={rotuloDe(opcoesDeSetor, valores.setorDoAcesso) || "Nenhum"}
            {...leitura}
          />
        )}
        {opcoesDeSetor && !somenteLeitura && (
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
        readOnly={somenteLeitura}
        className={somenteLeitura ? "read-only:cursor-default read-only:opacity-100" : undefined}
        value={valores.observacao}
        onChange={(evento) => aoMudar({ observacao: evento.target.value })}
      />
    </Pilha>
  );
}

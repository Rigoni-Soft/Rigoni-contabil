import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import {
  BotaoCancelar,
  BotaoSalvar,
} from "@/presentation/components/atoms/botoes-de-acao.component";
import { Grade, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Opcao } from "@/presentation/components/atoms/opcao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CampoSelect } from "@/presentation/components/molecules/campo-select.component";
import { CampoTextarea } from "@/presentation/components/molecules/campo-textarea.component";

export type ValoresDaProvidencia = {
  estado: string;
  data: string;
  valor: string;
  setorDoAcesso: string;
  responsavel: string;
  observacao: string;
};

type Opcao = { valor: string; rotulo: string };

type FormularioDeProvidenciaProps = {
  id: string;
  nome: string;
  valores: ValoresDaProvidencia;
  aoMudar: (parcial: Partial<ValoresDaProvidencia>) => void;
  opcoesDeEstado: Opcao[];
  rotuloDoValor?: string;
  opcoesDeSetor?: Opcao[];
  salvando: boolean;
  erro?: string;
  aoSalvar: () => void;
  aoCancelar: () => void;
};

export function FormularioDeProvidencia({
  id,
  nome,
  valores,
  aoMudar,
  opcoesDeEstado,
  rotuloDoValor,
  opcoesDeSetor,
  salvando,
  erro,
  aoSalvar,
  aoCancelar,
}: FormularioDeProvidenciaProps) {
  return (
    <Pilha
      espaco={3}
      como="form"
      noValidate
      aria-label={`Editar ${nome}`}
      className="bg-muted/40 px-3 py-3"
      onSubmit={(evento: React.FormEvent) => {
        evento.preventDefault();
        if (!salvando) aoSalvar();
      }}
    >
      <Texto como="h3" variante="destaque">
        {nome}
      </Texto>
      <Grade colunas="1>2" espaco={3} className="items-end">
        <CampoSelect
          id={`${id}-estado`}
          rotulo="Estado"
          autoFocus
          value={valores.estado}
          onChange={(evento) => aoMudar({ estado: evento.target.value })}
        >
          {opcoesDeEstado.map((opcao) => (
            <Opcao key={opcao.valor} value={opcao.valor}>
              {opcao.rotulo}
            </Opcao>
          ))}
        </CampoSelect>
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
          <CampoSelect
            id={`${id}-setor`}
            rotulo="Setor que tem o acesso"
            value={valores.setorDoAcesso}
            onChange={(evento) => aoMudar({ setorDoAcesso: evento.target.value })}
          >
            <Opcao value="">Nenhum</Opcao>
            {opcoesDeSetor.map((opcao) => (
              <Opcao key={opcao.valor} value={opcao.valor}>
                {opcao.rotulo}
              </Opcao>
            ))}
          </CampoSelect>
        )}
      </Grade>
      <CampoTextarea
        id={`${id}-observacao`}
        rotulo="Observação"
        maxLength={500}
        rows={2}
        aria-describedby={`${id}-observacao-aviso`}
        value={valores.observacao}
        onChange={(evento) => aoMudar({ observacao: evento.target.value })}
      />
      <Texto variante="nota" id={`${id}-observacao-aviso`}>
        Não coloque senha nem dados de acesso na observação.
      </Texto>
      {erro && <AvisoDeStatus tipo="erro" legivel texto={erro} />}
      <Linha espaco={2} quebra>
        <BotaoSalvar type="submit" ocupado={salvando}>
          {salvando ? "Salvando…" : "Salvar"}
        </BotaoSalvar>
        <BotaoCancelar onClick={aoCancelar} bloqueado={salvando} />
      </Linha>
    </Pilha>
  );
}

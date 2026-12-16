import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import {
  BotaoCancelar,
  BotaoSalvar,
} from "@/presentation/components/atoms/botoes-de-acao.component";
import { Caixa, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import {
  CamposDeProvidencia,
  type ProvidenciaNoFormulario,
} from "@/presentation/components/molecules/campos-de-providencia.component";
import { CartaoDaTela } from "@/presentation/components/molecules/cartao-da-tela.component";

export type GrupoNoFormulario = { titulo: string; providencias: ProvidenciaNoFormulario[] };

type FormularioDeProvidenciasProps = {
  grupos: GrupoNoFormulario[];
  faltamParaConcluir?: string[];
  salvando: boolean;
  travado?: boolean;
  erro?: string;
  sucesso?: string;
  aoSalvar: () => void;
  aoCancelar: () => void;
};

export function FormularioDeProvidencias({
  grupos,
  faltamParaConcluir = [],
  salvando,
  travado = false,
  erro,
  sucesso,
  aoSalvar,
  aoCancelar,
}: FormularioDeProvidenciasProps) {
  return (
    <Pilha
      espaco={6}
      como="form"
      noValidate
      aria-label="Providências"
      onSubmit={(evento: React.FormEvent) => {
        evento.preventDefault();
        if (!salvando && !travado) aoSalvar();
      }}
    >
      {!travado && faltamParaConcluir.length > 0 && (
        <AvisoDeStatus
          tipo="atencao"
          legivel
          texto={`Faltam para concluir: ${faltamParaConcluir.join(", ")}.`}
        />
      )}
      <CartaoDaTela>
        <Texto variante="nota">Não coloque senha nem dados de acesso nas observações.</Texto>
        <Caixa como="fieldset" disabled={salvando && !travado} className="min-w-0 space-y-6">
          {grupos.map((grupo) => (
            <Pilha espaco={6} key={grupo.titulo}>
              <Texto como="h2" variante="rotuloDeSecao">
                {grupo.titulo}
              </Texto>
              {grupo.providencias.map((providencia) => (
                <CamposDeProvidencia
                  key={providencia.chave}
                  {...providencia}
                  somenteLeitura={travado}
                />
              ))}
            </Pilha>
          ))}
        </Caixa>
        {erro && <AvisoDeStatus tipo="erro" legivel texto={erro} />}
        {sucesso && <AvisoDeStatus tipo="sucesso" legivel texto={sucesso} />}
        {!travado && (
          <Linha espaco={2} quebra>
            <BotaoSalvar type="submit" ocupado={salvando}>
              {salvando ? "Salvando…" : "Salvar"}
            </BotaoSalvar>
            <BotaoCancelar onClick={aoCancelar} bloqueado={salvando} />
          </Linha>
        )}
      </CartaoDaTela>
    </Pilha>
  );
}

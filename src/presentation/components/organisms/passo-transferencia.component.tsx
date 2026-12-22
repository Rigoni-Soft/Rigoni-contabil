import { CampoDeOpcoes } from "@/presentation/components/molecules/campo-de-opcoes.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CamposComunsDaEmpresa } from "@/presentation/components/molecules/campos-comuns-da-empresa.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";
import { SugestaoDaConsulta } from "@/presentation/components/molecules/sugestao-da-consulta.component";
import type { ValoresDoPassoEmpresa } from "@/presentation/components/organisms/passo-empresa.component";

export type ValoresDoPassoTransferencia = ValoresDoPassoEmpresa & {
  cnpj: string;
  escritorioAntigo: string;
  dataDeInicio: string;
  consultaEm: string;
  /** Só na alteração de Cliente com baixa: vazio, o formulário reativa o Cliente. */
  dataDeFim?: string;
};

type CampoObrigatorio = "escritorioAntigo" | "dataDeInicio";

type PassoTransferenciaProps = {
  valores: ValoresDoPassoTransferencia;
  exibicao: { cnpj: string; consultadaEm: string | null };
  regimes: Array<[valor: string, rotulo: string]>;
  portes: Array<[valor: string, rotulo: string]>;
  aoMudar: (parcial: Partial<ValoresDoPassoTransferencia>) => void;
  erros?: Partial<Record<CampoObrigatorio, string>>;
  aoSair?: (campo: CampoObrigatorio) => void;
};

export function PassoTransferencia({
  valores,
  exibicao,
  regimes,
  portes,
  aoMudar,
  erros = {},
  aoSair,
}: PassoTransferenciaProps) {
  return (
    <CartaoDoPasso
      titulo="Empresa transferida"
      apoio="A empresa vem de outro escritório. Os dados públicos do CNPJ entram como sugestão: confira e corrija."
    >
      <CampoDeTexto
        id="ficha-cnpj"
        rotulo="CNPJ"
        readOnly
        visualizacao
        value={exibicao.cnpj}
        ajuda="O CNPJ não muda depois que o formulário é aberto."
        className="sm:col-span-2"
      />
      <SugestaoDaConsulta
        consultadaEm={exibicao.consultadaEm}
        className="sm:col-span-2 lg:col-span-4"
      />
      <CampoDeTexto
        id="ficha-razao-social-1"
        rotulo="Razão social"
        maxLength={200}
        value={valores.razaoSocial[0] ?? ""}
        onChange={(evento) => aoMudar({ razaoSocial: [evento.target.value] })}
        className="sm:col-span-2"
      />
      <CampoDeOpcoes
        id="ficha-regime"
        rotulo="Regime"
        value={valores.regime}
        onChange={(evento) => aoMudar({ regime: evento.target.value })}
        placeholder="Escolha"
        opcoes={regimes.map(([valor, rotulo]) => ({ valor, rotulo }))}
      />
      <CamposComunsDaEmpresa valores={valores} portes={portes} aoMudar={aoMudar} />
      <CampoDeTexto
        id="ficha-escritorio-antigo"
        rotulo="Escritório antigo"
        obrigatorio
        erro={erros.escritorioAntigo}
        onBlur={() => aoSair?.("escritorioAntigo")}
        maxLength={200}
        value={valores.escritorioAntigo}
        onChange={(evento) => aoMudar({ escritorioAntigo: evento.target.value })}
        className="sm:col-span-2"
      />
      <CampoDeTexto
        id="ficha-data-de-inicio"
        rotulo="Início da responsabilidade"
        obrigatorio
        erro={erros.dataDeInicio}
        onBlur={() => aoSair?.("dataDeInicio")}
        type="date"
        ajuda="Pode ser uma data passada ou futura."
        value={valores.dataDeInicio}
        onChange={(evento) => aoMudar({ dataDeInicio: evento.target.value })}
      />
    </CartaoDoPasso>
  );
}

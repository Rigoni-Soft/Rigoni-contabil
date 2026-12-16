import { CampoDeOpcoes } from "@/presentation/components/molecules/campo-de-opcoes.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";
import { SugestaoDaConsulta } from "@/presentation/components/molecules/sugestao-da-consulta.component";
import type { ValoresDoPassoEmpresa } from "@/presentation/components/organisms/passo-empresa.component";
import { formatarCnpj } from "@/presentation/lib/cnpj-mask";

export type ValoresDoPassoTransferencia = ValoresDoPassoEmpresa & {
  cnpj: string;
  escritorioAntigo: string;
  dataDeInicio: string;
  consultaEm: string;
};

type CampoObrigatorio = "escritorioAntigo" | "dataDeInicio";

type PassoTransferenciaProps = {
  valores: ValoresDoPassoTransferencia;
  regimes: Array<[valor: string, rotulo: string]>;
  portes: Array<[valor: string, rotulo: string]>;
  aoMudar: (parcial: Partial<ValoresDoPassoTransferencia>) => void;
  erros?: Partial<Record<CampoObrigatorio, string>>;
  aoSair?: (campo: CampoObrigatorio) => void;
};

export function PassoTransferencia({
  valores,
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
        value={formatarCnpj(valores.cnpj)}
        ajuda="O CNPJ não muda depois que o formulário é aberto."
        className="sm:col-span-2"
      />
      <SugestaoDaConsulta consultaEm={valores.consultaEm} />
      <CampoDeTexto
        id="ficha-razao-social-1"
        rotulo="Razão social"
        maxLength={200}
        value={valores.razaoSocial[0] ?? ""}
        onChange={(evento) => aoMudar({ razaoSocial: [evento.target.value] })}
        className="sm:col-span-2"
      />
      <CampoDeTexto
        id="ficha-nome-fantasia"
        rotulo="Nome fantasia"
        maxLength={200}
        value={valores.nomeFantasia}
        onChange={(evento) => aoMudar({ nomeFantasia: evento.target.value })}
      />
      <CampoDeOpcoes
        id="ficha-porte"
        rotulo="Porte"
        value={valores.porte}
        onChange={(evento) => aoMudar({ porte: evento.target.value })}
        placeholder="Escolha"
        opcoes={portes.map(([valor, rotulo]) => ({ valor, rotulo }))}
      />
      <CampoDeOpcoes
        id="ficha-regime"
        rotulo="Regime"
        value={valores.regime}
        onChange={(evento) => aoMudar({ regime: evento.target.value })}
        placeholder="Escolha"
        opcoes={regimes.map(([valor, rotulo]) => ({ valor, rotulo }))}
      />
      <CampoDeTexto
        id="ficha-telefone"
        rotulo="Telefone"
        type="tel"
        inputMode="tel"
        maxLength={20}
        value={valores.telefone}
        onChange={(evento) => aoMudar({ telefone: evento.target.value })}
      />
      <CampoDeTexto
        id="ficha-email"
        rotulo="E-mail"
        type="email"
        maxLength={254}
        value={valores.email}
        onChange={(evento) => aoMudar({ email: evento.target.value })}
        className="sm:col-span-2"
      />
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

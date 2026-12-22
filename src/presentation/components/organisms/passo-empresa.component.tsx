import { CampoDeOpcoes } from "@/presentation/components/molecules/campo-de-opcoes.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CamposComunsDaEmpresa } from "@/presentation/components/molecules/campos-comuns-da-empresa.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";

export type ValoresDoPassoEmpresa = {
  razaoSocial: string[];
  data: string;
  regime: string;
  porte: string;
  nomeFantasia: string;
  telefone: string;
  email: string;
};

type CampoObrigatorio = "razaoSocial" | "data" | "regime";

type PassoEmpresaProps = {
  valores: ValoresDoPassoEmpresa;
  regimes?: Array<[valor: string, rotulo: string]>;
  portes: Array<[valor: string, rotulo: string]>;
  aoMudar: (parcial: Partial<ValoresDoPassoEmpresa>) => void;
  erros?: Partial<Record<CampoObrigatorio, string>>;
  aoSair?: (campo: CampoObrigatorio) => void;
  alteracao?: boolean;
};

const ROTULOS_DAS_OPCOES = ["Razão social, 1ª opção", "2ª opção", "3ª opção"];

export function PassoEmpresa({
  valores,
  regimes,
  portes,
  aoMudar,
  erros = {},
  aoSair,
  alteracao = false,
}: PassoEmpresaProps) {
  const mudarOpcao = (indice: number, texto: string) => {
    const opcoes = ROTULOS_DAS_OPCOES.map((_, i) => valores.razaoSocial[i] ?? "");
    opcoes[indice] = texto;
    aoMudar({ razaoSocial: opcoes });
  };
  return (
    <CartaoDoPasso
      titulo="Empresa"
      apoio="Informe até três opções de razão social, por ordem de preferência."
    >
      {ROTULOS_DAS_OPCOES.map((rotulo, indice) => (
        <CampoDeTexto
          key={rotulo}
          id={`ficha-razao-social-${indice + 1}`}
          rotulo={rotulo}
          obrigatorio={indice === 0}
          erro={indice === 0 ? erros.razaoSocial : undefined}
          onBlur={indice === 0 ? () => aoSair?.("razaoSocial") : undefined}
          maxLength={200}
          value={valores.razaoSocial[indice] ?? ""}
          onChange={(evento) => mudarOpcao(indice, evento.target.value)}
          className={indice === 0 ? "sm:col-span-2" : undefined}
        />
      ))}
      {!alteracao && (
        <CampoDeTexto
          id="ficha-data"
          rotulo="Data de início"
          obrigatorio
          erro={erros.data}
          onBlur={() => aoSair?.("data")}
          type="date"
          value={valores.data}
          onChange={(evento) => aoMudar({ data: evento.target.value })}
        />
      )}
      {regimes && alteracao && (
        <CampoDeTexto
          id="ficha-regime"
          rotulo="Regime"
          readOnly
          visualizacao
          value={regimes.find(([valor]) => valor === valores.regime)?.[1] ?? valores.regime}
        />
      )}
      {regimes && !alteracao && (
        <CampoDeOpcoes
          id="ficha-regime"
          rotulo="Regime"
          obrigatorio
          erro={erros.regime}
          onBlur={() => aoSair?.("regime")}
          value={valores.regime}
          onChange={(evento) => aoMudar({ regime: evento.target.value })}
          placeholder="Escolha"
          opcoes={regimes.map(([valor, rotulo]) => ({ valor, rotulo }))}
        />
      )}
      <CamposComunsDaEmpresa valores={valores} portes={portes} aoMudar={aoMudar} />
    </CartaoDoPasso>
  );
}

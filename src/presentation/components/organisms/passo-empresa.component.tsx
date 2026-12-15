import { CampoDeOpcoes } from "@/presentation/components/molecules/campo-de-opcoes.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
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
  /** Na alteração o Cliente já existe: sem data de início e com o Regime só de leitura. */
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
      {regimes && (
        <CampoDeOpcoes
          id="ficha-regime"
          rotulo="Regime"
          obrigatorio={!alteracao}
          disabled={alteracao}
          erro={erros.regime}
          onBlur={() => aoSair?.("regime")}
          value={valores.regime}
          onChange={(evento) => aoMudar({ regime: evento.target.value })}
          placeholder="Escolha"
          opcoes={regimes.map(([valor, rotulo]) => ({ valor, rotulo }))}
        />
      )}
      <CampoDeOpcoes
        id="ficha-porte"
        rotulo="Porte"
        value={valores.porte}
        onChange={(evento) => aoMudar({ porte: evento.target.value })}
        placeholder="Escolha"
        opcoes={portes.map(([valor, rotulo]) => ({ valor, rotulo }))}
      />
      <CampoDeTexto
        id="ficha-nome-fantasia"
        rotulo="Nome fantasia"
        maxLength={200}
        value={valores.nomeFantasia}
        onChange={(evento) => aoMudar({ nomeFantasia: evento.target.value })}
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
    </CartaoDoPasso>
  );
}

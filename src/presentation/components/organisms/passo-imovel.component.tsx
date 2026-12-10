import { CampoDeOpcoes } from "@/presentation/components/molecules/campo-de-opcoes.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";

export type ValoresDoPassoImovel = {
  inscricaoImobiliaria: string;
  tipoDoImovel: string;
  areaTotal: string;
  areaDoEstabelecimento: string;
  corpoDeBombeiros: string;
};

type PassoImovelProps = {
  valores: ValoresDoPassoImovel;
  tiposDeImovel: Array<[valor: string, rotulo: string]>;
  situacoesDoCorpoDeBombeiros: Array<[valor: string, rotulo: string]>;
  aoMudar: (parcial: Partial<ValoresDoPassoImovel>) => void;
};

export function PassoImovel({
  valores,
  tiposDeImovel,
  situacoesDoCorpoDeBombeiros,
  aoMudar,
}: PassoImovelProps) {
  return (
    <CartaoDoPasso titulo="Imóvel e áreas">
      <CampoDeTexto
        id="ficha-inscricao-imobiliaria"
        rotulo="Inscrição imobiliária"
        maxLength={40}
        value={valores.inscricaoImobiliaria}
        onChange={(evento) => aoMudar({ inscricaoImobiliaria: evento.target.value })}
      />
      <CampoDeOpcoes
        id="ficha-tipo-do-imovel"
        rotulo="Situação do imóvel"
        value={valores.tipoDoImovel}
        onChange={(evento) => aoMudar({ tipoDoImovel: evento.target.value })}

        placeholder="Escolha"
        opcoes={tiposDeImovel.map(([valor, rotulo]) => ({ valor, rotulo }))}
      />
      <CampoDeTexto
        id="ficha-area-total"
        rotulo="Área total (m²)"
        inputMode="decimal"
        maxLength={12}
        value={valores.areaTotal}
        onChange={(evento) => aoMudar({ areaTotal: evento.target.value })}
      />
      <CampoDeTexto
        id="ficha-area-do-estabelecimento"
        rotulo="Área do estabelecimento (m²)"
        inputMode="decimal"
        maxLength={12}
        value={valores.areaDoEstabelecimento}
        onChange={(evento) => aoMudar({ areaDoEstabelecimento: evento.target.value })}
      />
      <CampoDeOpcoes
        id="ficha-corpo-de-bombeiros"
        rotulo="Corpo de Bombeiros"
        value={valores.corpoDeBombeiros}
        onChange={(evento) => aoMudar({ corpoDeBombeiros: evento.target.value })}

        placeholder="Escolha"
        opcoes={situacoesDoCorpoDeBombeiros.map(([valor, rotulo]) => ({ valor, rotulo }))}
      />
    </CartaoDoPasso>
  );
}

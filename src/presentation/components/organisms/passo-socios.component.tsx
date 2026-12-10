import { CaixaDeMarcacao } from "@/presentation/components/atoms/caixa-de-marcacao.component";
import { Linha } from "@/presentation/components/atoms/caixa.component";
import { Opcao } from "@/presentation/components/atoms/opcao.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CampoSelect } from "@/presentation/components/molecules/campo-select.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";
import { ListaRepetivel } from "@/presentation/components/molecules/lista-repetivel.component";

export type SocioDaFicha = {
  tipo: string;
  nome: string;
  identificacao: string;
  participacao: string;
  administrador: boolean;
};
type ValoresDoPassoSocios = { socios: SocioDaFicha[] };

type PassoSociosProps = {
  valores: ValoresDoPassoSocios;
  aoMudar: (socios: SocioDaFicha[]) => void;
};

const SOCIO_NOVO: SocioDaFicha = {
  tipo: "pf",
  nome: "",
  identificacao: "",
  participacao: "",
  administrador: false,
};

export function PassoSocios({ valores, aoMudar }: PassoSociosProps) {
  return (
    <CartaoDoPasso
      titulo="Sócios"
      apoio="Pessoa física ou jurídica, com a participação no capital."
      colunas={false}
    >
      <ListaRepetivel
        itens={valores.socios}
        aoMudar={aoMudar}
        novo={SOCIO_NOVO}
        idBase="ficha-socio"
        campoInicial="tipo"
        nomeDoItem="sócio"
        vazio="Nenhum sócio informado."
        linha={({ item, indice, mudar, remover }) => (
          <>
            <CampoSelect
              id={`ficha-socio-${indice}-tipo`}
              rotulo="Tipo"
              value={item.tipo}
              onChange={(evento) => mudar({ tipo: evento.target.value })}
            >
              <Opcao value="pf">Pessoa física</Opcao>
              <Opcao value="pj">Pessoa jurídica</Opcao>
            </CampoSelect>
            <CampoDeTexto
              id={`ficha-socio-${indice}-nome`}
              rotulo="Nome"
              maxLength={200}
              value={item.nome}
              onChange={(evento) => mudar({ nome: evento.target.value })}
            />
            <CampoDeTexto
              id={`ficha-socio-${indice}-identificacao`}
              rotulo={item.tipo === "pj" ? "CNPJ" : "CPF"}
              inputMode="numeric"
              maxLength={18}
              value={item.identificacao}
              onChange={(evento) => mudar({ identificacao: evento.target.value })}
            />
            <CampoDeTexto
              id={`ficha-socio-${indice}-participacao`}
              rotulo="Participação (%)"
              inputMode="decimal"
              maxLength={6}
              value={item.participacao}
              onChange={(evento) => mudar({ participacao: evento.target.value })}
            />
            <Linha alinhar="centro" espaco={3} className="sm:col-span-2 lg:col-span-4">
              <CaixaDeMarcacao
                rotulo="Administrador"
                checked={item.administrador}
                onChange={(evento) => mudar({ administrador: evento.target.checked })}
              />
              {remover}
            </Linha>
          </>
        )}
      />
    </CartaoDoPasso>
  );
}

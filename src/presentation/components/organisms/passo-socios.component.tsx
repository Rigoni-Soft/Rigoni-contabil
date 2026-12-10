import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { CaixaDeMarcacao } from "@/presentation/components/atoms/caixa-de-marcacao.component";
import { Caixa, Pilha } from "@/presentation/components/atoms/caixa.component";
import { ListaComDivisores } from "@/presentation/components/atoms/lista-com-divisores.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoDeOpcoes } from "@/presentation/components/molecules/campo-de-opcoes.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";
import { LinhaDeDocumento } from "@/presentation/components/molecules/linha-de-documento.component";
import {
  BotaoAdicionarItem,
  CelulaDeAcoes,
  ListaRepetivel,
} from "@/presentation/components/molecules/lista-repetivel.component";
import type { GrupoDeDocumentos } from "@/presentation/components/organisms/passo-documentos.component";

export type SocioDaFicha = {
  tipo: string;
  nome: string;
  identificacao: string;
  participacao: string;
  administrador: boolean;
};
type ValoresDoPassoSocios = { socios: SocioDaFicha[] };

type DocumentosDosSocios = {
  grupos: GrupoDeDocumentos[];
  aceitar: string;
  ocupado: boolean;
  erro?: string;
};

type PassoSociosProps = {
  valores: ValoresDoPassoSocios;
  aoMudar: (socios: SocioDaFicha[]) => void;
  documentos?: DocumentosDosSocios;
};

const CAMPO_DO_SOCIO = "min-w-[8rem] flex-1 gap-1";
const CAMPO_CURTO = "w-32 flex-none gap-1";

const TIPOS_DE_SOCIO = [
  { valor: "pf", rotulo: "Pessoa física" },
  { valor: "pj", rotulo: "Pessoa jurídica" },
];

const SOCIO_NOVO: SocioDaFicha = {
  tipo: "pf",
  nome: "",
  identificacao: "",
  participacao: "",
  administrador: false,
};

export function PassoSocios({ valores, aoMudar, documentos }: PassoSociosProps) {
  const lista = {
    itens: valores.socios,
    aoMudar,
    novo: SOCIO_NOVO,
    idBase: "ficha-socio",
    campoInicial: "tipo",
    nomeDoItem: "sócio",
  };
  return (
    <CartaoDoPasso
      titulo="Sócios"
      apoio="Pessoa física ou jurídica, com a participação no capital."
      colunas={false}
      acao={<BotaoAdicionarItem {...lista} />}
    >
      <ListaRepetivel
        {...lista}
        vazio="Nenhum sócio informado."
        linha={({ item, idDoCampo, mudar, remover }) => (
          <>
            <CampoDeOpcoes
              id={idDoCampo("tipo")}
              rotulo="Tipo"
              className={CAMPO_DO_SOCIO}
              value={item.tipo}
              onChange={(evento) => mudar({ tipo: evento.target.value })}
              opcoes={TIPOS_DE_SOCIO}
            />
            <CampoDeTexto
              id={idDoCampo("nome")}
              rotulo="Nome"
              maxLength={200}
              className={CAMPO_DO_SOCIO}
              value={item.nome}
              onChange={(evento) => mudar({ nome: evento.target.value })}
            />
            <CampoDeTexto
              id={idDoCampo("identificacao")}
              rotulo={item.tipo === "pj" ? "CNPJ" : "CPF"}
              inputMode="numeric"
              maxLength={18}
              className={CAMPO_DO_SOCIO}
              value={item.identificacao}
              onChange={(evento) => mudar({ identificacao: evento.target.value })}
            />
            <CampoDeTexto
              id={idDoCampo("participacao")}
              rotulo="Participação (%)"
              inputMode="decimal"
              maxLength={6}
              className={CAMPO_CURTO}
              value={item.participacao}
              onChange={(evento) => mudar({ participacao: evento.target.value })}
            />
            <CelulaDeAcoes>
              <CaixaDeMarcacao
                rotulo="Administrador"
                checked={item.administrador}
                onChange={(evento) => mudar({ administrador: evento.target.checked })}
              />
              {remover}
            </CelulaDeAcoes>
          </>
        )}
      />
      {documentos && documentos.grupos.length > 0 && (
        <Pilha espaco={4} className="mt-6">
          {documentos.erro && <AvisoDeStatus tipo="erro" legivel texto={documentos.erro} />}
          {documentos.grupos.map(({ titulo, linhas }) => (
            <Pilha espaco={2} key={linhas[0]?.chave ?? titulo}>
              <Texto como="h3" variante="destaque">
                {titulo}
              </Texto>
              <ListaComDivisores>
                {linhas.map((linha) => (
                  <Caixa como="li" key={linha.chave}>
                    <LinhaDeDocumento
                      linha={linha}
                      aceitar={documentos.aceitar}
                      ocupado={documentos.ocupado}
                    />
                  </Caixa>
                ))}
              </ListaComDivisores>
            </Pilha>
          ))}
        </Pilha>
      )}
    </CartaoDoPasso>
  );
}

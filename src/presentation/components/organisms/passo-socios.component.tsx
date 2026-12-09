import { Plus } from "lucide-react";

import { BotaoExcluir } from "@/presentation/components/atoms/botoes-de-acao.component";
import { CaixaDeMarcacao } from "@/presentation/components/atoms/caixa-de-marcacao.component";
import { Grade, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Opcao } from "@/presentation/components/atoms/opcao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CampoSelect } from "@/presentation/components/molecules/campo-select.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";
import { Button } from "@/presentation/components/ui/button";
import { focarNoProximoQuadro } from "@/presentation/lib/focar-no-proximo-quadro";

export type SocioDaFicha = {
  tipo: string;
  nome: string;
  identificacao: string;
  participacao: string;
  administrador: boolean;
};
export type ValoresDoPassoSocios = { socios: SocioDaFicha[] };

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
  const { socios } = valores;
  const mudar = (indice: number, parcial: Partial<SocioDaFicha>) =>
    aoMudar(socios.map((socio, i) => (i === indice ? { ...socio, ...parcial } : socio)));
  return (
    <CartaoDoPasso
      titulo="Sócios"
      apoio="Pessoa física ou jurídica, com a participação no capital."
      colunas={false}
    >
      <Pilha espaco={4}>
        {socios.map((socio, indice) => (
          <Grade key={indice} colunas="1>2>4" className="items-end gap-4">
            <CampoSelect
              id={`ficha-socio-${indice}-tipo`}
              rotulo="Tipo"
              value={socio.tipo}
              onChange={(evento) => mudar(indice, { tipo: evento.target.value })}
            >
              <Opcao value="pf">Pessoa física</Opcao>
              <Opcao value="pj">Pessoa jurídica</Opcao>
            </CampoSelect>
            <CampoDeTexto
              id={`ficha-socio-${indice}-nome`}
              rotulo="Nome"
              maxLength={200}
              value={socio.nome}
              onChange={(evento) => mudar(indice, { nome: evento.target.value })}
            />
            <CampoDeTexto
              id={`ficha-socio-${indice}-identificacao`}
              rotulo={socio.tipo === "pj" ? "CNPJ" : "CPF"}
              inputMode="numeric"
              maxLength={18}
              value={socio.identificacao}
              onChange={(evento) => mudar(indice, { identificacao: evento.target.value })}
            />
            <CampoDeTexto
              id={`ficha-socio-${indice}-participacao`}
              rotulo="Participação (%)"
              inputMode="decimal"
              maxLength={6}
              value={socio.participacao}
              onChange={(evento) => mudar(indice, { participacao: evento.target.value })}
            />
            <Linha alinhar="centro" espaco={3} className="sm:col-span-2 lg:col-span-4">
              <CaixaDeMarcacao
                rotulo="Administrador"
                checked={socio.administrador}
                onChange={(evento) => mudar(indice, { administrador: evento.target.checked })}
              />
              <BotaoExcluir
                modo="icone"
                rotulo={`Remover sócio ${indice + 1}`}
                onClick={() => {
                  aoMudar(socios.filter((_, i) => i !== indice));
                  focarNoProximoQuadro("ficha-socio-adicionar");
                }}
              />
            </Linha>
          </Grade>
        ))}
        {socios.length === 0 && <Texto variante="apoio">Nenhum sócio informado.</Texto>}
        <Linha>
          <Button
            id="ficha-socio-adicionar"
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              aoMudar([...socios, SOCIO_NOVO]);
              focarNoProximoQuadro(`ficha-socio-${socios.length}-tipo`);
            }}
          >
            <Plus aria-hidden="true" />
            Adicionar sócio
          </Button>
        </Linha>
      </Pilha>
    </CartaoDoPasso>
  );
}

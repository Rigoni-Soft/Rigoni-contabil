import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Grade, Pilha } from "@/presentation/components/atoms/caixa.component";
import { ListaComDivisores } from "@/presentation/components/atoms/lista-com-divisores.component";
import { Opcao } from "@/presentation/components/atoms/opcao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CampoSelect } from "@/presentation/components/molecules/campo-select.component";
import {
  LinhaDeFicha,
  type LinhaDeFichaProps,
} from "@/presentation/components/molecules/linha-de-ficha.component";
import { TAMANHO_MINIMO_DO_TERMO_DE_BUSCA } from "@/shared/kernel/texto";

type FichaListada = LinhaDeFichaProps & { id: string };

type ListaDeFichasProps = {
  fichas: FichaListada[];
  tipos: Array<[valor: string, rotulo: string]>;
  estados: Array<[valor: string, rotulo: string]>;
  tipo: string;
  estado: string;
  aoMudarTipo: (tipo: string) => void;
  aoMudarEstado: (estado: string) => void;
  termo: string;
  aoMudarTermo: (termo: string) => void;
  buscando: boolean;
  erro?: string;
};

function resumoDaLista(buscando: boolean, quantidade: number): string {
  if (buscando) return "Buscando…";
  if (quantidade === 0) return "Nenhum formulário encontrado.";
  return quantidade === 1 ? "1 formulário" : `${quantidade} formulários`;
}

export function ListaDeFichas({
  fichas,
  tipos,
  estados,
  tipo,
  estado,
  aoMudarTipo,
  aoMudarEstado,
  termo,
  aoMudarTermo,
  buscando,
  erro,
}: ListaDeFichasProps) {
  return (
    <Pilha espaco={3}>
      <CampoDeTexto
        id="fichas-busca"
        rotulo="Buscar formulário"
        value={termo}
        placeholder={`Nome da empresa (ao menos ${TAMANHO_MINIMO_DO_TERMO_DE_BUSCA} caracteres)`}
        onChange={(evento) => aoMudarTermo(evento.target.value)}
      />
      <Grade colunas="1>2>4" className="gap-3">
        <CampoSelect
          id="fichas-tipo"
          rotulo="Tipo"
          value={tipo}
          onChange={(evento) => aoMudarTipo(evento.target.value)}
        >
          <Opcao value="">Todos</Opcao>
          {tipos.map(([valor, rotulo]) => (
            <Opcao key={valor} value={valor}>
              {rotulo}
            </Opcao>
          ))}
        </CampoSelect>
        <CampoSelect
          id="fichas-estado"
          rotulo="Estado"
          value={estado}
          onChange={(evento) => aoMudarEstado(evento.target.value)}
        >
          <Opcao value="">Todos</Opcao>
          {estados.map(([valor, rotulo]) => (
            <Opcao key={valor} value={valor}>
              {rotulo}
            </Opcao>
          ))}
        </CampoSelect>
      </Grade>
      {erro ? (
        <AvisoDeStatus tipo="erro" legivel texto={erro} />
      ) : (
        <Texto variante="apoio" role="status">
          {resumoDaLista(buscando, fichas.length)}
        </Texto>
      )}
      {fichas.length > 0 && (
        <ListaComDivisores>
          {fichas.map(({ id, ...ficha }) => (
            <LinhaDeFicha key={id} {...ficha} />
          ))}
        </ListaComDivisores>
      )}
    </Pilha>
  );
}

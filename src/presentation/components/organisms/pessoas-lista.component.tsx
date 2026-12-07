import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Grade, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Opcao } from "@/presentation/components/atoms/opcao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoSelect } from "@/presentation/components/molecules/campo-select.component";
import { UsuariosLista } from "@/presentation/components/organisms/usuarios-lista.component";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { ROTA_ADM_FUNCIONARIOS } from "@/shared/kernel/setores";
import { TAMANHO_MAXIMO_DO_TERMO_DE_BUSCA } from "@/shared/kernel/texto";

type PessoaDaLista = {
  id: string;
  nome: string;
  email: string;
  papel: string;
  setor: string;
  desativado: boolean;
  desativacaoPendente: boolean;
};

export type PessoasListaProps = {
  pessoas: PessoaDaLista[];
  rotulosDeSetor: Record<string, string>;
  termo: string;
  setor: string;
  situacao: string;
  aoMudarTermo: (termo: string) => void;
  aoMudarSetor: (setor: string) => void;
  aoMudarSituacao: (situacao: string) => void;
  buscando: boolean;
  erro?: string;
};

function resumoDaLista(buscando: boolean, quantidade: number): string {
  if (buscando) return "Buscando…";
  if (quantidade === 0) return "Nenhuma pessoa encontrada.";
  return quantidade === 1 ? "1 pessoa" : `${quantidade} pessoas`;
}

export function PessoasLista({
  pessoas,
  rotulosDeSetor,
  termo,
  setor,
  situacao,
  aoMudarTermo,
  aoMudarSetor,
  aoMudarSituacao,
  buscando,
  erro,
}: PessoasListaProps) {
  const setores = Object.entries(rotulosDeSetor).sort(([, a], [, b]) =>
    a.localeCompare(b, "pt-BR"),
  );
  return (
    <Pilha espaco={3}>
      <Grade colunas="1>2>4" className="gap-3">
        <Pilha espaco={1} className="sm:col-span-2">
          <Label htmlFor="pessoas-termo" className="text-xs">
            Buscar por nome
          </Label>
          <Input
            id="pessoas-termo"
            type="search"
            autoComplete="off"
            maxLength={TAMANHO_MAXIMO_DO_TERMO_DE_BUSCA}
            value={termo}
            onChange={(evento) => aoMudarTermo(evento.target.value)}
            className="h-10 pointer-coarse:h-11"
          />
        </Pilha>
        <CampoSelect
          id="pessoas-setor"
          rotulo="Setor"
          value={setor}
          onChange={(evento) => aoMudarSetor(evento.target.value)}
        >
          <Opcao value="">Todos</Opcao>
          {setores.map(([slug, nome]) => (
            <Opcao key={slug} value={slug}>
              {nome}
            </Opcao>
          ))}
        </CampoSelect>
        <CampoSelect
          id="pessoas-situacao"
          rotulo="Situação"
          value={situacao}
          onChange={(evento) => aoMudarSituacao(evento.target.value)}
        >
          <Opcao value="">Todas</Opcao>
          <Opcao value="ativo">Ativos</Opcao>
          <Opcao value="desativado">Desativados</Opcao>
        </CampoSelect>
      </Grade>
      {erro ? (
        <AvisoDeStatus tipo="erro" legivel texto={erro} />
      ) : (
        <Texto variante="apoio" role="status">
          {resumoDaLista(buscando, pessoas.length)}
        </Texto>
      )}
      {!erro && pessoas.length > 0 && (
        <UsuariosLista
          usuarios={pessoas}
          rotulosDeSetor={rotulosDeSetor}
          href={({ id }) => `${ROTA_ADM_FUNCIONARIOS}/${id}`}
        />
      )}
    </Pilha>
  );
}

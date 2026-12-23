import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { CaixaDeMarcacao } from "@/presentation/components/atoms/caixa-de-marcacao.component";
import { Caixa, Pilha } from "@/presentation/components/atoms/caixa.component";
import { SeloDeSituacao } from "@/presentation/components/atoms/selo-de-situacao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { AvisoComAcao } from "@/presentation/components/molecules/aviso-com-acao.component";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { cn } from "@/presentation/lib/utils";
import type { SituacaoDoCliente } from "@/shared/kernel/situacao-do-cliente";

type Sugestao = {
  id: string;
  empresa: string;
  cnpj: string;
  situacao: SituacaoDoCliente;
  iniciaEm: string | null;
};

type BuscaDeClienteProps = {
  termo: string;
  onTermoChange: (termo: string) => void;
  inativos: boolean;
  onInativosChange: (inativos: boolean) => void;
  onKeyDown: React.KeyboardEventHandler<HTMLInputElement>;
  campoRef?: React.Ref<HTMLInputElement>;
  buscando: boolean;
  falhaDaBusca?: string;
  semResultado: boolean;
  onTentarNovamente: () => void;
  abrindo: boolean;
  falhaAoAbrir?: string;
  sugestoes: Sugestao[];
  indiceAtivo: number | null;
  onDestacar: (indice: number) => void;
  onSelecionar: (id: string) => void;
  idLista: string;
  idOpcao: (indice: number) => string;
};

function mensagemDeSituacao(buscando: boolean, abrindo: boolean, semResultado: boolean) {
  if (abrindo) return "Abrindo…";
  if (buscando) return "Buscando…";
  return semResultado ? "Nenhum cliente encontrado." : "";
}

function contagem(quantidade: number) {
  if (quantidade === 0) return "";
  const plural = quantidade > 1;
  return `${quantidade} sugest${plural ? "ões" : "ão"} encontrada${plural ? "s" : ""}.`;
}

export function BuscaDeCliente({
  termo,
  onTermoChange,
  inativos,
  onInativosChange,
  onKeyDown,
  campoRef,
  buscando,
  falhaDaBusca,
  semResultado,
  onTentarNovamente,
  abrindo,
  falhaAoAbrir,
  sugestoes,
  indiceAtivo,
  onDestacar,
  onSelecionar,
  idLista,
  idOpcao,
}: BuscaDeClienteProps) {
  const situacao = mensagemDeSituacao(buscando, abrindo, semResultado);
  return (
    <Pilha espaco={3} como="section">
      <Texto como="h2" variante="subtitulo">
        Buscar cliente
      </Texto>
      <Pilha espaco={1}>
        <Label htmlFor="buscar-cliente-termo">Empresa ou CNPJ</Label>
        <Input
          ref={campoRef}
          id="buscar-cliente-termo"
          placeholder="Digite ao menos 3 caracteres"
          value={termo}
          onChange={(evento) => onTermoChange(evento.target.value)}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded={sugestoes.length > 0}
          aria-controls={idLista}
          aria-autocomplete="list"
          aria-activedescendant={indiceAtivo !== null ? idOpcao(indiceAtivo) : undefined}
        />
        <CaixaDeMarcacao
          rotulo="Só inativos"
          checked={inativos}
          onChange={(evento) => onInativosChange(evento.target.checked)}
        />
      </Pilha>

      <Texto variante="somenteLeitor" role="status" aria-live="polite">
        {situacao || contagem(sugestoes.length)}
      </Texto>
      {situacao && <Texto variante="apoio">{situacao}</Texto>}
      {falhaAoAbrir && <AvisoDeStatus tipo="erro" legivel texto={falhaAoAbrir} />}
      {falhaDaBusca && !falhaAoAbrir && (
        <AvisoComAcao
          texto={falhaDaBusca}
          rotuloDaAcao="Tentar novamente"
          onAcao={onTentarNovamente}
        />
      )}

      {sugestoes.length > 0 && (
        <Caixa
          como="ul"
          id={idLista}
          role="listbox"
          aria-label="Sugestões de clientes"
          className="divide-y divide-border rounded-md border border-border"
        >
          {sugestoes.map((sugestao, indice) => (
            <Caixa
              como="li"
              key={sugestao.id}
              id={idOpcao(indice)}
              role="option"
              aria-selected={indice === indiceAtivo}
              onMouseEnter={() => onDestacar(indice)}
              onClick={() => onSelecionar(sugestao.id)}
              className={cn(
                "flex cursor-pointer flex-col items-start gap-0.5 px-3 py-2 text-left",
                indice === indiceAtivo && "bg-accent",
              )}
            >
              <Texto como="span" variante="destaque">
                {sugestao.empresa}{" "}
                <SeloDeSituacao situacao={sugestao.situacao} iniciaEm={sugestao.iniciaEm} />
              </Texto>
              <Texto como="span" variante="apoio">
                {sugestao.cnpj}
              </Texto>
            </Caixa>
          ))}
        </Caixa>
      )}
    </Pilha>
  );
}

import { X } from "lucide-react";

import { Caixa, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { FieldError } from "@/presentation/components/atoms/field-error.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { cn } from "@/presentation/lib/utils";
import {
  TAMANHO_MAXIMO_DO_TERMO_DE_BUSCA,
  TAMANHO_MINIMO_DO_TERMO_DE_BUSCA,
} from "@/shared/kernel/texto";

const ID_DO_ERRO = "ator-erro";
const AVISO_DE_CORTE = "Há mais resultados. Digite o nome completo.";

type OpcaoDeAtor = { id: string; nome: string; detalhe: string };

export type CampoDeAtorProps = {
  termo: string;
  onTermoChange: (termo: string) => void;
  onKeyDown: React.KeyboardEventHandler<HTMLInputElement>;
  onAbrir: () => void;
  onFechar: () => void;
  aberta: boolean;
  buscando: boolean;
  orientacao: string;
  opcoes: OpcaoDeAtor[];
  temMais: boolean;
  indiceAtivo: number | null;
  onDestacar: (indice: number) => void;
  onEscolher: (id: string) => void;
  escolhido: { id: string; nome: string } | null;
  onRemover: () => void;
  idCampo: string;
  idLista: string;
  idOpcao: (indice: number) => string;
  erro?: string;
  erroDeBusca?: string;
};

function anuncio(buscando: boolean, quantidade: number, orientacao: string, corte: string) {
  if (buscando) return "Buscando…";
  if (quantidade > 0 && corte) return corte;
  if (quantidade > 0)
    return `${quantidade} usuário${quantidade > 1 ? "s" : ""} encontrado${quantidade > 1 ? "s" : ""}.`;
  return orientacao;
}

export function CampoDeAtor({
  termo,
  onTermoChange,
  onKeyDown,
  onAbrir,
  onFechar,
  aberta,
  buscando,
  orientacao,
  opcoes,
  temMais,
  indiceAtivo,
  onDestacar,
  onEscolher,
  escolhido,
  onRemover,
  idCampo,
  idLista,
  idOpcao,
  erro,
  erroDeBusca,
}: CampoDeAtorProps) {
  const listaAberta = !escolhido && aberta && opcoes.length > 0;
  const corte = temMais && !escolhido && !buscando ? AVISO_DE_CORTE : "";

  return (
    <Pilha espaco="campo" className="relative">
      <Label htmlFor={idCampo}>Ator</Label>
      <Linha espaco={2} alinhar="centro">
        <Input
          id={idCampo}
          maxLength={TAMANHO_MAXIMO_DO_TERMO_DE_BUSCA}
          placeholder={`Digite ao menos ${TAMANHO_MINIMO_DO_TERMO_DE_BUSCA} letras do nome`}
          autoComplete="off"
          value={escolhido ? escolhido.nome : termo}
          readOnly={!!escolhido}
          visualizacao={!!escolhido}
          aria-invalid={!!erro}
          aria-describedby={erro ? ID_DO_ERRO : undefined}
          onChange={(evento) => onTermoChange(evento.target.value)}
          onKeyDown={onKeyDown}
          onFocus={onAbrir}
          onBlur={onFechar}
          role="combobox"
          aria-expanded={listaAberta}
          aria-controls={listaAberta ? idLista : undefined}
          aria-autocomplete="list"
          aria-activedescendant={
            listaAberta && indiceAtivo !== null ? idOpcao(indiceAtivo) : undefined
          }
        />
        {escolhido && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0"
            aria-label="Remover ator"
            title="Remover ator"
            onClick={onRemover}
          >
            <X aria-hidden="true" />
          </Button>
        )}
      </Linha>

      <Texto variante="somenteLeitor" role="status" aria-live="polite">
        {escolhido
          ? `${escolhido.nome} selecionado.`
          : anuncio(buscando, opcoes.length, orientacao, corte)}
      </Texto>
      {!escolhido && !buscando && opcoes.length === 0 && orientacao && (
        <Texto variante="apoio">{orientacao}</Texto>
      )}
      {!escolhido && buscando && <Texto variante="apoio">Buscando…</Texto>}
      {corte && (
        <Texto variante="apoio" aria-hidden="true">
          {corte}
        </Texto>
      )}
      {!escolhido && !buscando && erroDeBusca && <FieldError>{erroDeBusca}</FieldError>}

      {erro && <FieldError id={ID_DO_ERRO}>{erro}</FieldError>}

      {listaAberta && (
        <Caixa
          como="ul"
          id={idLista}
          role="listbox"
          aria-label="Usuários encontrados"
          onMouseDown={(evento: React.MouseEvent) => evento.preventDefault()}
          className="absolute top-full right-0 left-0 z-10 mt-1 max-h-64 divide-y divide-border overflow-auto rounded-md border border-input bg-popover text-popover-foreground shadow-md"
        >
          {opcoes.map((opcao, indice) => (
            <Caixa
              como="li"
              key={opcao.id}
              id={idOpcao(indice)}
              role="option"
              aria-selected={indice === indiceAtivo}
              onMouseMove={() => onDestacar(indice)}
              onClick={() => onEscolher(opcao.id)}
              className={cn(
                "flex cursor-pointer flex-col items-start gap-0.5 px-3 py-2 text-left",
                indice === indiceAtivo && "bg-accent ring-2 ring-ring ring-inset",
              )}
            >
              <Texto como="span" variante="destaque">
                {opcao.nome}
              </Texto>
              <Texto como="span" variante="apoio">
                {opcao.detalhe}
              </Texto>
            </Caixa>
          ))}
        </Caixa>
      )}
    </Pilha>
  );
}

import { Plus } from "lucide-react";

import { BotaoExcluir } from "@/presentation/components/atoms/botoes-de-acao.component";
import { Grade, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";
import { Button } from "@/presentation/components/ui/button";
import { focarNoProximoQuadro } from "@/presentation/lib/focar-no-proximo-quadro";

export type ContatoDaFicha = { nome: string; telefone: string; email: string };
export type ValoresDoPassoContatos = { contatos: ContatoDaFicha[] };

type PassoContatosProps = {
  valores: ValoresDoPassoContatos;
  aoMudar: (contatos: ContatoDaFicha[]) => void;
};

export function PassoContatos({ valores, aoMudar }: PassoContatosProps) {
  const { contatos } = valores;
  const mudar = (indice: number, parcial: Partial<ContatoDaFicha>) =>
    aoMudar(contatos.map((contato, i) => (i === indice ? { ...contato, ...parcial } : contato)));
  return (
    <CartaoDoPasso
      titulo="Contatos"
      apoio="Informe ao menos um canal: telefone ou e-mail."
      colunas={false}
    >
      <Pilha espaco={4}>
        {contatos.map((contato, indice) => (
          <Grade key={indice} colunas="1>2>4" className="items-end gap-4">
            <CampoDeTexto
              id={`ficha-contato-${indice}-nome`}
              rotulo="Nome"
              maxLength={120}
              value={contato.nome}
              onChange={(evento) => mudar(indice, { nome: evento.target.value })}
            />
            <CampoDeTexto
              id={`ficha-contato-${indice}-telefone`}
              rotulo="Telefone"
              type="tel"
              inputMode="tel"
              maxLength={20}
              value={contato.telefone}
              onChange={(evento) => mudar(indice, { telefone: evento.target.value })}
            />
            <CampoDeTexto
              id={`ficha-contato-${indice}-email`}
              rotulo="E-mail"
              type="email"
              maxLength={254}
              value={contato.email}
              onChange={(evento) => mudar(indice, { email: evento.target.value })}
            />
            <Linha>
              <BotaoExcluir
                modo="icone"
                rotulo={`Remover contato ${indice + 1}`}
                onClick={() => {
                  aoMudar(contatos.filter((_, i) => i !== indice));
                  focarNoProximoQuadro("ficha-contato-adicionar");
                }}
              />
            </Linha>
          </Grade>
        ))}
        {contatos.length === 0 && <Texto variante="apoio">Nenhum contato informado.</Texto>}
        <Linha>
          <Button
            id="ficha-contato-adicionar"
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              aoMudar([...contatos, { nome: "", telefone: "", email: "" }]);
              focarNoProximoQuadro(`ficha-contato-${contatos.length}-nome`);
            }}
          >
            <Plus aria-hidden="true" />
            Adicionar contato
          </Button>
        </Linha>
      </Pilha>
    </CartaoDoPasso>
  );
}

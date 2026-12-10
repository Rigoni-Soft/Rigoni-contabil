import { Linha } from "@/presentation/components/atoms/caixa.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";
import { ListaRepetivel } from "@/presentation/components/molecules/lista-repetivel.component";

export type ContatoDaFicha = { nome: string; telefone: string; email: string };
type ValoresDoPassoContatos = { contatos: ContatoDaFicha[] };

type PassoContatosProps = {
  valores: ValoresDoPassoContatos;
  aoMudar: (contatos: ContatoDaFicha[]) => void;
};

const CONTATO_NOVO: ContatoDaFicha = { nome: "", telefone: "", email: "" };

export function PassoContatos({ valores, aoMudar }: PassoContatosProps) {
  return (
    <CartaoDoPasso
      titulo="Contatos"
      apoio="Informe ao menos um canal: telefone ou e-mail."
      colunas={false}
    >
      <ListaRepetivel
        itens={valores.contatos}
        aoMudar={aoMudar}
        novo={CONTATO_NOVO}
        idBase="ficha-contato"
        campoInicial="nome"
        nomeDoItem="contato"
        vazio="Nenhum contato informado."
        linha={({ item, indice, mudar, remover }) => (
          <>
            <CampoDeTexto
              id={`ficha-contato-${indice}-nome`}
              rotulo="Nome"
              maxLength={120}
              value={item.nome}
              onChange={(evento) => mudar({ nome: evento.target.value })}
            />
            <CampoDeTexto
              id={`ficha-contato-${indice}-telefone`}
              rotulo="Telefone"
              type="tel"
              inputMode="tel"
              maxLength={20}
              value={item.telefone}
              onChange={(evento) => mudar({ telefone: evento.target.value })}
            />
            <CampoDeTexto
              id={`ficha-contato-${indice}-email`}
              rotulo="E-mail"
              type="email"
              maxLength={254}
              value={item.email}
              onChange={(evento) => mudar({ email: evento.target.value })}
            />
            <Linha>{remover}</Linha>
          </>
        )}
      />
    </CartaoDoPasso>
  );
}

import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";
import {
  BotaoAdicionarItem,
  CAMPO_DA_LINHA,
  CelulaDeAcoes,
  ListaRepetivel,
} from "@/presentation/components/molecules/lista-repetivel.component";

export type ContatoDaFicha = { nome: string; telefone: string; email: string };
type ValoresDoPassoContatos = { contatos: ContatoDaFicha[] };

type PassoContatosProps = {
  valores: ValoresDoPassoContatos;
  aoMudar: (contatos: ContatoDaFicha[]) => void;
};

const CONTATO_NOVO: ContatoDaFicha = { nome: "", telefone: "", email: "" };

export function PassoContatos({ valores, aoMudar }: PassoContatosProps) {
  const lista = {
    itens: valores.contatos,
    aoMudar,
    novo: CONTATO_NOVO,
    idBase: "ficha-contato",
    campoInicial: "nome",
    nomeDoItem: "contato",
  };
  return (
    <CartaoDoPasso
      titulo="Contatos"
      apoio="Em cada contato, informe ao menos o telefone ou o e-mail."
      colunas={false}
      acao={<BotaoAdicionarItem {...lista} />}
    >
      <ListaRepetivel
        {...lista}
        vazio="Nenhum contato informado."
        linha={({ item, idDoCampo, mudar, remover }) => (
          <>
            <CampoDeTexto
              id={idDoCampo("nome")}
              rotulo="Nome"
              maxLength={120}
              className={CAMPO_DA_LINHA}
              value={item.nome}
              onChange={(evento) => mudar({ nome: evento.target.value })}
            />
            <CampoDeTexto
              id={idDoCampo("telefone")}
              rotulo="Telefone"
              type="tel"
              inputMode="tel"
              maxLength={20}
              className={CAMPO_DA_LINHA}
              value={item.telefone}
              onChange={(evento) => mudar({ telefone: evento.target.value })}
            />
            <CampoDeTexto
              id={idDoCampo("email")}
              rotulo="E-mail"
              type="email"
              maxLength={254}
              className={CAMPO_DA_LINHA}
              value={item.email}
              onChange={(evento) => mudar({ email: evento.target.value })}
            />
            <CelulaDeAcoes>{remover}</CelulaDeAcoes>
          </>
        )}
      />
    </CartaoDoPasso>
  );
}

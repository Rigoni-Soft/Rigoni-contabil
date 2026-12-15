import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";

type ValoresDoPassoIdentificacao = { nome: string; contato: string };

type CampoDaIdentificacao = keyof ValoresDoPassoIdentificacao;

type PassoIdentificacaoProps = {
  erros?: Partial<ValoresDoPassoIdentificacao>;
  aoSair?: (campo: CampoDaIdentificacao) => void;
  valores: ValoresDoPassoIdentificacao;
  aoMudar: (parcial: Partial<ValoresDoPassoIdentificacao>) => void;
};

export function PassoIdentificacao({
  valores,
  aoMudar,
  erros = {},
  aoSair,
}: PassoIdentificacaoProps) {
  return (
    <CartaoDoPasso titulo="Quem está preenchendo" apoio="É por este contato que falamos com você.">
      <CampoDeTexto
        id="prospect-nome"
        rotulo="Seu nome"
        erro={erros.nome}
        onBlur={() => aoSair?.("nome")}
        obrigatorio
        autoComplete="name"
        maxLength={120}
        value={valores.nome}
        onChange={(evento) => aoMudar({ nome: evento.target.value })}
        className="sm:col-span-2"
      />
      <CampoDeTexto
        id="prospect-contato"
        rotulo="Telefone ou e-mail"
        erro={erros.contato}
        onBlur={() => aoSair?.("contato")}
        obrigatorio
        autoComplete="email"
        inputMode="email"
        maxLength={120}
        value={valores.contato}
        onChange={(evento) => aoMudar({ contato: evento.target.value })}
        className="sm:col-span-2"
      />
    </CartaoDoPasso>
  );
}

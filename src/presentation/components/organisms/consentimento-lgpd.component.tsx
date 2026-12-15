import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { BotaoSalvar } from "@/presentation/components/atoms/botoes-de-acao.component";
import { CaixaDeMarcacao } from "@/presentation/components/atoms/caixa-de-marcacao.component";
import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";

const ITENS = [
  {
    titulo: "Para que usamos",
    texto: "Somente para abrir a sua empresa e cumprir as obrigações que vêm com ela.",
  },
  {
    titulo: "Quais dados pedimos",
    texto:
      "Seu nome e contato, os dados da empresa, o endereço, as atividades, os contatos, os sócios e os documentos que você anexar.",
  },
  {
    titulo: "Por quanto tempo guardamos",
    texto:
      "Enquanto for preciso para a abertura e para as obrigações legais. Um formulário não enviado é cancelado 7 dias depois de o link vencer.",
  },
  {
    titulo: "Quem vê",
    texto: "Só a equipe do escritório que cuida da abertura.",
  },
  {
    titulo: "Seus direitos",
    texto:
      "Você pode pedir para ver, corrigir ou apagar os seus dados, falando com o escritório pelo mesmo canal em que recebeu este link.",
  },
];

export type ConsentimentoLgpdProps = {
  declarou: boolean;
  aoDeclarar: (declarou: boolean) => void;
  aceitando: boolean;
  aoAceitar: () => void;
  erro?: string;
};

export function ConsentimentoLgpd({
  declarou,
  aoDeclarar,
  aceitando,
  aoAceitar,
  erro,
}: ConsentimentoLgpdProps) {
  return (
    <Pilha
      espaco="formulario"
      como="section"
      aria-labelledby="aviso-lgpd"
      className={MOLDURA_DO_CARTAO}
    >
      <Texto como="h2" variante="subtela" id="aviso-lgpd">
        Antes de começar: como cuidamos dos seus dados
      </Texto>
      <Pilha espaco={3} como="dl">
        {ITENS.map(({ titulo, texto }) => (
          <Pilha key={titulo} espaco={1}>
            <Texto como="dt" variante="destaque">
              {titulo}
            </Texto>
            <Texto como="dd" variante="apoio">
              {texto}
            </Texto>
          </Pilha>
        ))}
      </Pilha>
      <CaixaDeMarcacao
        rotulo="Li o aviso e declaro ter autorização dos sócios para informar os dados deles."
        className="items-start gap-3 py-2"
        checked={declarou}
        onChange={(evento) => aoDeclarar(evento.target.checked)}
      />
      {erro && <AvisoDeStatus tipo="erro" legivel texto={erro} />}
      <BotaoSalvar
        rotulo="Concordo e quero preencher"
        rotuloOcupado="Registrando…"
        ocupado={aceitando}
        bloqueado={!declarou}
        aria-describedby={declarou ? undefined : "consentimento-dica"}
        className="w-full sm:w-auto sm:self-start"
        onClick={aoAceitar}
      />
      {!declarou && (
        <Texto variante="nota" id="consentimento-dica">
          Marque a declaração para continuar.
        </Texto>
      )}
    </Pilha>
  );
}

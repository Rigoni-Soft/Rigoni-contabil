import { BotaoNeutro } from "@/presentation/components/atoms/botoes-de-acao.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import {
  LinhaDeLista,
  SELO_DE_LINHA,
} from "@/presentation/components/molecules/linha-de-lista.component";
import { cn } from "@/presentation/lib/utils";

export type LinhaDeFichaProps = {
  id: string;
  href: string;
  nome: string;
  tipo: string;
  estado: string;
  atualizadaEm?: string;
  acoes?: { hrefDeVerificar: string; hrefDeProvidenciar?: string };
};

type AcoesDaFicha = { id: string; nome: string; verificada: boolean } & NonNullable<
  LinhaDeFichaProps["acoes"]
>;

function SeloDaLinha({ texto }: { texto: string }) {
  return (
    <Texto
      variante="nota"
      como="span"
      className={cn(SELO_DE_LINHA, "border-border text-foreground")}
    >
      {texto}
    </Texto>
  );
}

function AcoesDaLinhaDeFicha({
  id,
  nome,
  verificada,
  hrefDeVerificar,
  hrefDeProvidenciar,
}: AcoesDaFicha) {
  return (
    <>
      <LinkDeAcao
        href={hrefDeVerificar}
        variant={verificada ? "outline" : "default"}
        aria-label={`Verificar ${nome}`}
      >
        Verificar
      </LinkDeAcao>
      {hrefDeProvidenciar ? (
        <LinkDeAcao
          href={hrefDeProvidenciar}
          variant="default"
          aria-label={`Providenciar ${nome}`}
        >
          Providenciar
        </LinkDeAcao>
      ) : (
        <BotaoNeutro
          rotulo="Providenciar"
          bloqueado
          className="opacity-50"
          aria-label={`Providenciar ${nome}`}
          aria-describedby={`motivo-de-${id}`}
        />
      )}
    </>
  );
}

export function LinhaDeFicha({
  id,
  href,
  nome,
  tipo,
  estado,
  atualizadaEm,
  acoes,
}: LinhaDeFichaProps) {
  const apoio = atualizadaEm ? `${tipo} · atualizada em ${atualizadaEm}` : tipo;
  if (!acoes) {
    return (
      <LinhaDeLista
        href={href}
        nome={nome}
        apoio={apoio}
        acao="Abrir"
        selos={<SeloDaLinha texto={estado} />}
      />
    );
  }
  const verificada = !!acoes.hrefDeProvidenciar;
  return (
    <LinhaDeLista
      nome={nome}
      apoio={apoio}
      nota={
        !verificada && (
          <Texto variante="nota" id={`motivo-de-${id}`}>
            Verifique o formulário primeiro.
          </Texto>
        )
      }
      selos={<SeloDaLinha texto={verificada ? "Verificada" : "A verificar"} />}
      acoes={<AcoesDaLinhaDeFicha id={id} nome={nome} verificada={verificada} {...acoes} />}
    />
  );
}

import { BotaoNeutro } from "@/presentation/components/atoms/botoes-de-acao.component";
import { Caixa, Linha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import {
  LinhaDeLista,
  SELO_DE_LINHA,
} from "@/presentation/components/molecules/linha-de-lista.component";
import { cn } from "@/presentation/lib/utils";

export type LinhaDeFichaProps = {
  href: string;
  nome: string;
  tipo: string;
  estado: string;
  atualizadaEm?: string;
  acoes?: { hrefDeVerificar: string; hrefDeProvidenciar?: string };
};

export function LinhaDeFicha({ href, nome, tipo, estado, atualizadaEm, acoes }: LinhaDeFichaProps) {
  const idDoMotivo = `motivo-de-${href.split("/").at(-1)}`;
  if (acoes) {
    const verificada = !!acoes.hrefDeProvidenciar;
    return (
      <Caixa como="li">
        <Linha alinhar="centro" justificar="entre" espaco={3} quebra className="px-4 py-3">
          <Caixa className="min-w-0 flex-1 basis-56">
            <Texto variante="destaque" className="break-words">
              {nome}
            </Texto>
            <Texto variante="apoio" className="[overflow-wrap:anywhere]">
              {atualizadaEm ? `${tipo} · atualizada em ${atualizadaEm}` : tipo}
            </Texto>
            {!verificada && (
              <Texto variante="nota" id={idDoMotivo}>
                Verifique o formulário primeiro.
              </Texto>
            )}
          </Caixa>
          <Linha espaco={2} alinhar="centro" quebra>
            <Texto
              variante="nota"
              como="span"
              className={cn(SELO_DE_LINHA, "border-border text-foreground")}
            >
              {verificada ? "Verificada" : "A verificar"}
            </Texto>
            <LinkDeAcao
              href={acoes.hrefDeVerificar}
              variant={verificada ? "outline" : "default"}
              aria-label={`Verificar ${nome}`}
            >
              Verificar
            </LinkDeAcao>
            {acoes.hrefDeProvidenciar ? (
              <LinkDeAcao
                href={acoes.hrefDeProvidenciar}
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
                aria-describedby={idDoMotivo}
              />
            )}
          </Linha>
        </Linha>
      </Caixa>
    );
  }
  return (
    <LinhaDeLista
      href={href}
      nome={nome}
      apoio={atualizadaEm ? `${tipo} · atualizada em ${atualizadaEm}` : tipo}
      acao="Abrir"
      selos={
        <Texto
          variante="nota"
          como="span"
          className={cn(SELO_DE_LINHA, "border-border text-foreground")}
        >
          {estado}
        </Texto>
      }
    />
  );
}

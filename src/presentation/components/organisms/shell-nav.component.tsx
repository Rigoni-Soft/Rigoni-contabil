import Link from "next/link";
import { Settings } from "lucide-react";

import { Caixa, Linha } from "@/presentation/components/atoms/caixa.component";
import { Opcao } from "@/presentation/components/atoms/opcao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { MenuSuspenso } from "@/presentation/components/ui/menu-suspenso";
import { Select } from "@/presentation/components/ui/select";
import { cn } from "@/presentation/lib/utils";
import { ROTA_ATENDIMENTO } from "@/shared/kernel/rotas";
import { ROTA_POR_SETOR } from "@/shared/kernel/setores";

const MAXIMO_DE_SETORES_COMO_CHIPS = 2;

type SetorNav = { slug: string; nome: string };
type ItemDeConfiguracao = { rotulo: string; href: string };

export type ShellNavProps = {
  setores: SetorNav[];
  rotaAtual?: string;
  pendentesDeAtendimento?: number;
  anuncio?: string;
  onIrParaSetor?: (rota: string) => void;
  configuracoes?: ItemDeConfiguracao[];
};

const CHIP =
  "inline-flex items-center rounded-md border border-border px-3 py-1.5 text-sm pointer-coarse:min-h-11";

export function ShellNav({
  setores: todosOsSetores,
  rotaAtual,
  pendentesDeAtendimento = 0,
  anuncio = "",
  onIrParaSetor,
  configuracoes,
}: ShellNavProps) {
  const setores = todosOsSetores.filter(({ slug }) => ROTA_POR_SETOR[slug]);
  const ativa = rotaAtual === ROTA_ATENDIMENTO;
  const comSeletor = onIrParaSetor !== undefined && setores.length > MAXIMO_DE_SETORES_COMO_CHIPS;
  const setorAtual =
    (rotaAtual && setores.find((s) => ROTA_POR_SETOR[s.slug] === rotaAtual)?.slug) || "";
  return (
    <Linha
      espaco={2}
      quebra
      como="nav"
      aria-label="Setores"
      className="border-b border-border bg-card px-4 py-3 sm:px-6"
    >
      {comSeletor && (
        <Select
          aria-label="Ir para o Setor"
          value={setorAtual}
          onChange={(e) => {
            const rota = ROTA_POR_SETOR[e.target.value];
            if (rota) onIrParaSetor(rota);
          }}
          className="min-w-0 flex-1 sm:hidden"
        >
          <Opcao value="">Setor</Opcao>
          {setores.map(({ slug, nome }) => (
            <Opcao key={slug} value={slug}>
              {nome}
            </Opcao>
          ))}
        </Select>
      )}
      {setores.map(({ slug, nome }) => {
        const rota = ROTA_POR_SETOR[slug];
        return (
          <Link
            key={slug}
            href={rota}
            aria-current={rota === rotaAtual ? "page" : undefined}
            title={nome}
            className={cn(
              CHIP,
              "max-w-[16rem]",
              comSeletor && "max-sm:hidden",
              rota === rotaAtual
                ? "border-primary bg-primary font-medium text-primary-foreground"
                : "text-foreground hover:bg-accent",
            )}
          >
            <Texto variante="corpo" como="span" className="truncate text-inherit">
              {nome}
            </Texto>
          </Link>
        );
      })}
      <Link
        href={ROTA_ATENDIMENTO}
        aria-current={ativa ? "page" : undefined}
        aria-label={
          pendentesDeAtendimento > 0
            ? `Atendimento, ${pendentesDeAtendimento} ${pendentesDeAtendimento === 1 ? "pendente" : "pendentes"}`
            : undefined
        }
        className={cn(
          CHIP,
          "font-medium",
          ativa
            ? "border-primary bg-primary text-primary-foreground"
            : "text-foreground hover:bg-accent",
        )}
      >
        Atendimento
        {pendentesDeAtendimento > 0 && (
          <Caixa
            como="span"
            aria-hidden="true"
            className={cn(
              "ml-2 rounded-full border-2 bg-destructive px-1.5 text-xs text-destructive-foreground",
              ativa ? "border-card" : "border-destructive",
            )}
          >
            {pendentesDeAtendimento > 99 ? "99+" : pendentesDeAtendimento}
          </Caixa>
        )}
      </Link>
      {configuracoes && configuracoes.length > 0 && (
        <MenuSuspenso
          rotulo="Configurações do Setor"
          icone={<Settings aria-hidden="true" className="size-4" />}
          className="ml-auto"
        >
          <Caixa como="ul">
            {configuracoes.map((item) => (
              <Caixa como="li" key={item.href}>
                <Link
                  href={item.href}
                  className="block rounded-md px-3 py-2 text-sm text-foreground hover:bg-accent pointer-coarse:py-3"
                >
                  {item.rotulo}
                </Link>
              </Caixa>
            ))}
          </Caixa>
        </MenuSuspenso>
      )}
      <Texto como="span" variante="somenteLeitor" role="status">
        {anuncio}
      </Texto>
    </Linha>
  );
}

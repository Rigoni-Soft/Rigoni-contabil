import Link from "next/link";
import { Building2, CalendarOff, CircleUser, ClipboardList, UserPlus, Users } from "lucide-react";

import { Caixa, Linha } from "@/presentation/components/atoms/caixa.component";
import { Miniatura } from "@/presentation/components/atoms/miniatura.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { BotaoDoMenu } from "@/presentation/components/ui/botao-do-menu";
import { buttonVariants } from "@/presentation/components/ui/button";
import { ThemeToggle } from "@/presentation/components/ui/theme-toggle";
import { cn } from "@/presentation/lib/utils";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { srcDoAvatar } from "@/shared/kernel/avatar";
import { escopoDoUsuario } from "@/shared/kernel/escopo-do-usuario";
import { PAPEL_LABEL } from "@/shared/kernel/papeis";

type ShellHeaderProps = {
  nome: string;
  papel: string;
  setor: string;
  setorRotulo: string;
  comAvatar?: boolean;
  avatarAtualizadoEm?: string | null;
  avisos: React.ReactNode;
  sair: React.ReactNode;
};

const CADASTRAR_LABEL: Record<string, string> = {
  admin: "Cadastrar Líder",
  lider_setor: "Cadastrar Funcionário",
};

const ID_DO_MENU = "menu-do-shell";

const MENU =
  "max-sm:fixed max-sm:inset-auto max-sm:top-[4.5rem] max-sm:right-4 max-sm:m-0 max-sm:w-[min(18rem,calc(100vw-2rem))] max-sm:flex-col max-sm:items-stretch max-sm:gap-1 max-sm:rounded-lg max-sm:border max-sm:border-border max-sm:bg-card max-sm:p-2 max-sm:text-foreground max-sm:shadow-md max-sm:[&:popover-open]:flex " +
  "sm:static sm:m-0 sm:flex sm:flex-wrap sm:items-center sm:gap-1 sm:overflow-visible sm:border-0 sm:bg-transparent sm:p-0";
const ITEM = "max-sm:w-full max-sm:justify-start max-sm:gap-2 max-sm:px-4";
const ROTULO = "max-sm:inline";

export function ShellHeader({
  nome,
  papel,
  setor,
  setorRotulo,
  comAvatar = true,
  avatarAtualizadoEm = null,
  avisos,
  sair,
}: ShellHeaderProps) {
  const { descricao: escopo, logo } = escopoDoUsuario({ papel, setor, setorRotulo });
  const rotuloCadastrar = CADASTRAR_LABEL[papel];
  const item = cn(buttonVariants({ variant: "ghost" }), ITEM);
  const veFichas = pode({ papel, setor }, "ver_ficha");

  return (
    <Linha
      espaco={3}
      como="header"
      className="flex-nowrap items-center justify-between gap-y-2 border-b border-border bg-card px-4 py-3 sm:flex-wrap sm:px-6 lg:flex-nowrap lg:gap-4"
    >
      <Linha alinhar="centro" espaco={3} className="min-w-0 flex-1 basis-40">
        {comAvatar && (
          <Link
            href="/"
            aria-label="Ir para o início"
            title="Ir para o início"
            className="size-9 shrink-0 overflow-hidden rounded-full border border-input outline-hidden transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:opacity-80 pointer-coarse:size-11"
          >
            <Miniatura
              src={srcDoAvatar({ avatarAtualizadoEm, logo })}
              className="size-full rounded-none"
            />
          </Link>
        )}
        <Caixa className="min-w-0">
          <Texto variante="destaque" className="truncate" title={nome}>
            {nome}
          </Texto>
          <Texto variante="apoio" className="truncate">
            {PAPEL_LABEL[papel] ?? papel} · {escopo}
          </Texto>
        </Caixa>
      </Linha>

      <Linha alinhar="centro" espaco={1} className="shrink-0 sm:max-w-full lg:shrink-0">
        {papel !== "admin" && avisos}
        <BotaoDoMenu alvoId={ID_DO_MENU} className="sm:hidden" />
        <Caixa id={ID_DO_MENU} popover="auto" className={MENU}>
          {rotuloCadastrar && (
            <Link href="/admin/usuarios/novo" aria-label={rotuloCadastrar} className={item}>
              <UserPlus aria-hidden="true" />
              <Texto variante="soDesktop" como="span" className={ROTULO}>
                {rotuloCadastrar}
              </Texto>
            </Link>
          )}
          {veFichas && (
            <Link href="/fichas" aria-label="Fichas" className={item}>
              <ClipboardList aria-hidden="true" />
              <Texto variante="soDesktop" como="span" className={ROTULO}>
                Fichas
              </Texto>
            </Link>
          )}
          {papel === "admin" && (
            <Link href="/admin/clientes/novo" aria-label="Cadastrar Cliente" className={item}>
              <Building2 aria-hidden="true" />
              <Texto variante="soDesktop" como="span" className={ROTULO}>
                Cadastrar Cliente
              </Texto>
            </Link>
          )}
          {papel === "admin" && (
            <Link href="/admin/usuarios" aria-label="Usuários" className={item}>
              <Users aria-hidden="true" />
              <Texto variante="soDesktop" como="span" className={ROTULO}>
                Usuários
              </Texto>
            </Link>
          )}
          {papel === "admin" && (
            <Link href="/admin/feriados" aria-label="Feriados" className={item}>
              <CalendarOff aria-hidden="true" />
              <Texto variante="soDesktop" como="span" className={ROTULO}>
                Feriados
              </Texto>
            </Link>
          )}
          <Link href="/perfil" aria-label="Meu perfil" className={item}>
            <CircleUser aria-hidden="true" />
            <Texto variante="soDesktop" como="span" className={ROTULO}>
              Meu perfil
            </Texto>
          </Link>
          <ThemeToggle className={ITEM} />
          {sair}
        </Caixa>
      </Linha>
    </Linha>
  );
}

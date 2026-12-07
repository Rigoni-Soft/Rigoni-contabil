import type { FieldErrors, UseFormRegisterReturn } from "react-hook-form";

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import {
  BotaoCancelar,
  BotaoSalvar,
} from "@/presentation/components/atoms/botoes-de-acao.component";
import { Grade, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { FieldError } from "@/presentation/components/atoms/field-error.component";
import { NotaDeObrigatorio } from "@/presentation/components/atoms/nota-de-obrigatorio.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";
import { cn } from "@/presentation/lib/utils";

type Campo = "empresa" | "cnpj" | "email";

type DadosDoClienteFormProps = {
  campos: Record<Campo, UseFormRegisterReturn>;
  errors: FieldErrors<Record<Campo, string>>;
  regime: string;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  onCancelar: () => void;
  pendente: boolean;
  oculto?: boolean;
  erroServidor?: string;
  sucesso?: boolean;
};

export function DadosDoClienteForm({
  campos,
  errors,
  regime,
  onSubmit,
  onCancelar,
  pendente,
  oculto,
  erroServidor,
  sucesso,
}: DadosDoClienteFormProps) {
  return (
    <Pilha
      espaco="formulario"
      como="form"
      aria-labelledby="dados-do-cliente"
      onSubmit={onSubmit}
      noValidate
      className={cn(MOLDURA_DO_CARTAO, oculto && "rc-oculto-ate-hidratar")}
    >
      <NotaDeObrigatorio />
      <Texto variante="subtitulo" como="h2" id="dados-do-cliente">
        Dados do Cliente
      </Texto>
      <Grade colunas="1>2>4" className="gap-4">
        <CampoDeTexto
          id="dados-empresa"
          rotulo="Nome da empresa"
          obrigatorio
          erro={errors.empresa?.message}
          className="sm:col-span-2"
          {...campos.empresa}
        />
        <CampoDeTexto
          id="dados-cnpj"
          rotulo="CNPJ do Cliente"
          obrigatorio
          inputMode="text"
          erro={errors.cnpj?.message}
          {...campos.cnpj}
        />
        <CampoDeTexto id="dados-regime" rotulo="Regime do Cliente" value={regime} readOnly />
        <CampoDeTexto
          id="dados-email"
          rotulo="E-mail do Cliente"
          type="email"
          erro={errors.email?.message}
          className="sm:col-span-2"
          {...campos.email}
        />
      </Grade>
      <Linha espaco={2} quebra>
        <BotaoSalvar
          type="submit"
          ocupado={pendente}
          rotulo="Salvar dados"
          rotuloOcupado="Salvando…"
        />
        <BotaoCancelar onClick={onCancelar} bloqueado={pendente} />
      </Linha>
      {erroServidor && <FieldError>{erroServidor}</FieldError>}
      {sucesso && <AvisoDeStatus tipo="sucesso" legivel texto="Dados do Cliente atualizados." />}
    </Pilha>
  );
}

import "server-only";

import { createSupabaseAdmin } from "@/main/supabase-admin.factory";

/**
 * Acesso restrito do servidor para a ação por token (ADR 0027): o prospect não tem sessão, então
 * as portas de entrada públicas do módulo fichas são montadas aqui, depois de validar o token.
 */
export const criarAcessoRestritoDaFicha = () => createSupabaseAdmin();

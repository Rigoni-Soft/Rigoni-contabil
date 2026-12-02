import "server-only";

import { createSupabaseAdmin } from "@/main/supabase-admin.factory";

export const criarAcessoRestritoDaFicha = () => createSupabaseAdmin();

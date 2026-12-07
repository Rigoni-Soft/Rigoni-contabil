import { redirect } from "next/navigation";

import { exigirSessao } from "@/presentation/view-models/shell/shell.server";
import { ROTA_ADM_SETORES } from "@/shared/kernel/setores";

export default async function Page() {
  await exigirSessao();
  redirect(ROTA_ADM_SETORES);
}

import { redirect } from "next/navigation";

import { ROTA_ADM_SETORES } from "@/shared/kernel/setores";

export default function Page() {
  redirect(ROTA_ADM_SETORES);
}

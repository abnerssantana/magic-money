import { hasSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { today } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await hasSession())) return new Response("não autorizado", { status: 401 });
  const body = JSON.stringify(await readDb(), null, 2);
  return new Response(body, {
    headers: {
      "content-type": "application/json",
      "content-disposition": `attachment; filename="magic-money-${today()}.json"`,
      "cache-control": "no-store",
    },
  });
}

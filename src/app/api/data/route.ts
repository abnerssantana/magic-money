import { guard, json } from "@/lib/api";
import { readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await guard(request);
  if (denied) return denied;
  return json({ data: await readDb() });
}

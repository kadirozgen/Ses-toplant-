import { JOIN_ERROR_MESSAGES, type JoinErrorResponse, type JoinResponse } from "@kobi/shared";
import { API_URL } from "./config";

export async function requestJoin(code: string, name: string): Promise<{ ok: true; data: JoinResponse } | { ok: false; message: string }> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/rooms/${code}/join`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name }),
    });
  } catch {
    return { ok: false, message: "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin." };
  }
  const data = (await res.json().catch(() => null)) as JoinResponse | JoinErrorResponse | null;
  if (!res.ok || !data || "error" in data) {
    const code = (data as JoinErrorResponse | null)?.code;
    return { ok: false, message: (code && JOIN_ERROR_MESSAGES[code]) || "Katılım başarısız." };
  }
  return { ok: true, data };
}

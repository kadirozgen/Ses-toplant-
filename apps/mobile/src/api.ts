import { JOIN_ERROR_MESSAGES, type JoinErrorResponse, type JoinResponse, type LobbyStatusResponse } from "@kobi/shared";
import { API_URL } from "./config";

// Bu oturumda kabul edildiğimiz odaların geçişleri (bekleme odasında tekrar beklememek için)
const passes: string[] = [];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function requestJoin(
  code: string,
  name: string,
  onWaiting?: () => void,
): Promise<{ ok: true; data: JoinResponse } | { ok: false; message: string }> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/rooms/${code}/join`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, passes }),
    });
  } catch {
    return { ok: false, message: "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin." };
  }
  const data = (await res.json().catch(() => null)) as JoinResponse | JoinErrorResponse | null;
  if (data && "code" in data && data.code === "lobby" && data.requestId && data.secret) {
    onWaiting?.();
    return waitInLobby(data.requestId, data.secret);
  }
  if (!res.ok || !data || "error" in data) {
    const code = (data as JoinErrorResponse | null)?.code;
    return { ok: false, message: (code && JOIN_ERROR_MESSAGES[code]) || "Katılım başarısız." };
  }
  return { ok: true, data };
}

async function waitInLobby(id: string, secret: string): Promise<{ ok: true; data: JoinResponse } | { ok: false; message: string }> {
  for (let i = 0; i < 900; i++) {
    await sleep(2000);
    const res = await fetch(`${API_URL}/api/lobby/${id}?s=${encodeURIComponent(secret)}`).catch(() => null);
    const d = res ? ((await res.json().catch(() => null)) as LobbyStatusResponse | JoinErrorResponse | null) : null;
    if (!d) continue;
    if ("status" in d) {
      if (d.status === "admitted") {
        if (d.pass) passes.push(d.pass);
        return { ok: true, data: d.join };
      }
      if (d.status === "denied") return { ok: false, message: JOIN_ERROR_MESSAGES.denied };
      if (d.status === "expired") return { ok: false, message: "Bekleme süresi doldu. Tekrar deneyin." };
    } else if ("code" in d) {
      return { ok: false, message: JOIN_ERROR_MESSAGES[d.code] ?? "Katılım başarısız." };
    }
  }
  return { ok: false, message: "Bekleme süresi doldu. Tekrar deneyin." };
}

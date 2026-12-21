"use client";
import { useEffect, useState } from "react";
import { useModerationContext } from "./ModerationContext";

/**
 * Paylaşılacak misafir linki. Moderatör, moderatör linkiyle girmiş olabilir:
 * o linki yanlışlıkla paylaşmasın diye misafir linki sunucudan alınır.
 */
export function useGuestLink(isHost: boolean) {
  const { code, token } = useModerationContext();
  const [guestCode, setGuestCode] = useState<string | null>(isHost ? null : code);

  useEffect(() => {
    if (!isHost) return setGuestCode(code);
    let stop = false;
    fetch(`/api/rooms/${code}/links`, { headers: { authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { guest: string } | null) => !stop && d?.guest && setGuestCode(d.guest))
      .catch(() => undefined);
    return () => {
      stop = true;
    };
  }, [isHost, code, token]);

  if (!guestCode || typeof window === "undefined") return null;
  return `${window.location.origin}/t/${guestCode}`;
}

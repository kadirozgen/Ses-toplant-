"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { parseRoomInput } from "@kobi/shared";

export function JoinByCode() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  return (
    <form
      className="mt-4"
      onSubmit={(e) => {
        e.preventDefault();
        const code = parseRoomInput(value);
        if (!code) return setError("Geçerli bir link ya da kod girin (ör. abc-defg-hjk).");
        router.push(`/t/${code}`);
      }}
    >
      <div className="flex flex-col gap-2 sm:flex-row">
      <input
        className="input border-white/10 bg-surface-0 py-3.5 text-lg text-white placeholder:text-slate-500"
        placeholder="abc-defg-hjk ya da link"
        value={value}
        onChange={(e) => { setValue(e.target.value); setError(""); }}
        aria-label="Toplantı kodu ya da linki"
      />
      <button className="btn-primary shrink-0 px-8 py-3.5 text-lg" type="submit">Katıl</button>
      </div>
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
    </form>
  );
}

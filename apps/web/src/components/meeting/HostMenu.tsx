"use client";
import { Circle, Settings2, Square } from "lucide-react";
import type { RoomSettings } from "@kobi/shared";
import { useIsRecording, useModerate, useRecordingAction, useRoomSettings } from "./ModerationContext";
import { Menu, MenuItem, MenuSeparator } from "./Menu";
import { useToast } from "./Toasts";
import { useLobby } from "./Lobby";

const TOGGLES: { key: keyof RoomSettings; label: string; hint: string; on: string; off: string }[] = [
  { key: "locked", label: "Kapıyı kilitle", hint: "Yeni kimse giremez", on: "Toplantı kilitlendi", off: "Kilit açıldı" },
  { key: "audioLock", label: "Sadece söz verdiğim konuşsun", hint: "Misafirler söz isteyip bekler", on: "Söz verilene kadar misafirler sessiz", off: "Herkes konuşabilir" },
  { key: "muteOnEntry", label: "Gelenler sessiz girsin", hint: "Yeni gelenin sesi kapalı başlar", on: "Gelenler sessiz girecek", off: "Gelenler sesli girecek" },
  { key: "guestChat", label: "Misafirler yazışabilsin", hint: "Kapalıysa sadece moderatör yazar", on: "Herkes yazabilir", off: "Sadece moderatörler yazabilir" },
  { key: "guestCamera", label: "Misafirler kamera açabilsin", hint: "Kapalıysa misafir kameraları kapanır", on: "Misafirler kamera açabilir", off: "Misafir kameraları kapalı" },
  { key: "guestScreenShare", label: "Misafirler ekran paylaşabilsin", hint: "Kapalıysa sadece moderatör paylaşır", on: "Misafirler paylaşabilir", off: "Sadece moderatörler paylaşır" },
];

export function HostMenu() {
  const settings = useRoomSettings();
  const moderate = useModerate();
  const toast = useToast();
  const recording = useIsRecording();
  const recAction = useRecordingAction();
  const lobby = useLobby();

  const run = async (a: Parameters<typeof moderate>[0], done: string) => {
    const err = await moderate(a);
    toast(err ? { text: err, tone: "warn" } : { text: done });
  };

  return (
    <Menu
      label="Moderatör ayarları"
      testId="host-menu"
      trigger={
        <span className="flex items-center gap-1.5 rounded-full bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white ring-1 ring-white/10 hover:bg-brand-500">
          <Settings2 size={16} /> Yönetim
        </span>
      }
    >
      {(close) => (
        <div className="w-full text-base sm:w-80">
          {recording ? (
            <MenuItem testId="record-stop" onClick={async () => { close(); const e = await recAction("stop"); toast(e ? { text: e, tone: "warn" } : { text: "Kayıt durduruluyor. Panelde Kayıtlar bölümünde olacak." }); }}>
              <Square size={16} className="text-red-400" /> Kaydı durdur
            </MenuItem>
          ) : (
            <MenuItem testId="record-start" onClick={async () => { close(); const e = await recAction("start"); toast(e ? { text: e, tone: "warn" } : { text: "Kayıt başlıyor. Herkese bildirildi." }); }}>
              <Circle size={16} className="fill-red-500 text-red-500" /> Kaydı başlat
            </MenuItem>
          )}
          <MenuSeparator />
          <MenuItem testId="mute-all" onClick={() => { close(); run({ action: "mute_all" }, "Herkesin sesi kapatıldı"); }}>Herkesin sesini kapat</MenuItem>
          {!settings.voiceOnly && <MenuItem testId="camera-off-all" onClick={() => { close(); run({ action: "camera_off_all" }, "Herkesin kamerası kapatıldı"); }}>Herkesin kamerasını kapat</MenuItem>}
          <MenuItem onClick={() => { close(); run({ action: "lower_all_hands" }, "Tüm eller indirildi"); }}>Tüm elleri indir</MenuItem>
          <MenuSeparator />
          {lobby && (
            <label className="flex cursor-pointer items-start gap-3 px-3.5 py-2 hover:bg-white/5">
              <input
                type="checkbox"
                className="mt-1 h-5 w-5 accent-[#12a37f]"
                checked={lobby.lobby}
                data-testid="setting-lobby"
                onChange={async () => {
                  await lobby.setLobby(!lobby.lobby);
                  toast({ text: !lobby.lobby ? "Misafirler kapıda bekleyecek" : "Misafirler doğrudan girecek" });
                }}
              />
              <span>
                <span className="block text-slate-200">Misafirler kapıda beklesin</span>
                <span className="block text-sm text-slate-400">Siz kabul edince girerler. Bir kez kabul edilen bir daha beklemez.</span>
              </span>
            </label>
          )}
          {TOGGLES.filter((t) => !settings.voiceOnly || t.key === "locked" || t.key === "guestChat").map((t) => {
            const value = settings[t.key];
            return (
              <label key={t.key} className="flex cursor-pointer items-start gap-3 px-3.5 py-2 hover:bg-white/5">
                <input
                  type="checkbox"
                  className="mt-1 h-5 w-5 accent-[#12a37f]"
                  checked={value}
                  data-testid={`setting-${t.key}`}
                  onChange={() => run({ action: "settings", settings: { [t.key]: !value } }, !value ? t.on : t.off)}
                />
                <span>
                  <span className="block text-slate-200">{t.label}</span>
                  {t.hint && <span className="block text-sm text-slate-400">{t.hint}</span>}
                </span>
              </label>
            );
          })}
          <MenuSeparator />
          <MenuItem
            danger
            testId="end-for-all"
            onClick={() => {
              close();
              if (window.confirm("Toplantı herkes için bitirilsin mi?")) run({ action: "end" }, "Toplantı bitirildi");
            }}
          >
            Toplantıyı herkes için bitir
          </MenuItem>
        </div>
      )}
    </Menu>
  );
}

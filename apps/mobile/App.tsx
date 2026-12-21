import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Linking } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { JoinResponse } from "@kobi/shared";
import { parseRoomInput } from "@kobi/shared";
import { JoinScreen } from "./src/JoinScreen";
import { RoomScreen, type LeaveReason } from "./src/RoomScreen";

type Screen = { kind: "join"; notice?: string } | { kind: "room"; join: JoinResponse; code: string; name: string };

export default function App() {
  const [screen, setScreen] = useState<Screen>({ kind: "join" });
  const [initialCode, setInitialCode] = useState("");

  // toplanti://t/abc-defg-hjk ya da https://.../t/abc-defg-hjk linkiyle açılırsa kodu doldur
  useEffect(() => {
    const apply = (url: string | null | undefined) => {
      const code = url ? parseRoomInput(url.replace(/^toplanti:\/\//, "https://x/")) : null;
      if (code) setInitialCode(code);
    };
    Linking.getInitialURL().then(apply);
    const sub = Linking.addEventListener("url", (e) => apply(e.url));
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {screen.kind === "join" ? (
        <JoinScreen
          initialCode={initialCode}
          notice={screen.notice}
          onJoined={(join, code, name) => setScreen({ kind: "room", join, code, name })}
        />
      ) : (
        <RoomScreen join={screen.join} onLeave={(reason: LeaveReason) => setScreen({ kind: "join", notice: leaveMessage(reason) })} />
      )}
    </SafeAreaProvider>
  );
}

function leaveMessage(reason: LeaveReason) {
  switch (reason) {
    case "removed":
      return "Moderatör sizi toplantıdan çıkardı.";
    case "ended":
      return "Toplantı sona erdi.";
    case "time_up":
      return "Toplantı süresi doldu. Ücretsiz planda toplantılar 60 dakika sürer.";
    default:
      return "Toplantıdan ayrıldınız.";
  }
}

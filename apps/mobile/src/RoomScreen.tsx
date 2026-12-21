import { AudioSession, LiveKitRoom, VideoTrack, isTrackReference } from "@livekit/react-native";
import {
  useChat,
  useConnectionState,
  useIsMuted,
  useIsSpeaking,
  useLocalParticipant,
  useParticipantAttributes,
  useParticipants,
  useRoomContext,
  useTracks,
} from "@livekit/components-react";
import { ConnectionState, DisconnectReason, RoomEvent, Track, type Participant } from "livekit-client";
import { useEffect, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { JoinResponse } from "@kobi/shared";
import { colors } from "./theme";

export type LeaveReason = "left" | "removed" | "ended" | "time_up";

export function RoomScreen({ join, onLeave }: { join: JoinResponse; onLeave: (r: LeaveReason) => void }) {
  const [audioReady, setAudioReady] = useState(false);
  const left = useRef(false);

  useEffect(() => {
    AudioSession.startAudioSession().finally(() => setAudioReady(true));
    return () => {
      AudioSession.stopAudioSession();
    };
  }, []);

  const leave = (r: LeaveReason) => {
    if (left.current) return;
    left.current = true;
    onLeave(r);
  };

  if (!audioReady) return <View style={styles.safe} />;

  return (
    <LiveKitRoom
      serverUrl={join.serverUrl}
      token={join.token}
      connect
      audio={!join.muteOnEntry}
      video={false}
      options={{ adaptiveStream: { pixelDensity: "screen" }, dynacast: true }}
    >
      <RoomView join={join} onTimeUp={() => leave("time_up")} onDisconnected={leave} />
    </LiveKitRoom>
  );
}

function RoomView({ join, onTimeUp, onDisconnected }: { join: JoinResponse; onTimeUp: () => void; onDisconnected: (r: LeaveReason) => void }) {
  const room = useRoomContext();
  useEffect(() => {
    const handler = (reason?: DisconnectReason) =>
      onDisconnected(reason === DisconnectReason.PARTICIPANT_REMOVED ? "removed" : reason === DisconnectReason.ROOM_DELETED ? "ended" : "left");
    room.on(RoomEvent.Disconnected, handler);
    return () => {
      room.off(RoomEvent.Disconnected, handler);
    };
  }, [room, onDisconnected]);
  const state = useConnectionState();
  const participants = useParticipants();
  const screen = useTracks([Track.Source.ScreenShare]).find(isTrackReference);
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant();
  const { attributes } = useParticipantAttributes({ participant: localParticipant });
  const handUp = attributes?.hand === "1";
  const { chatMessages, send } = useChat();
  const [tab, setTab] = useState<"people" | "chat">("people");
  const [seen, setSeen] = useState(0);
  useEffect(() => {
    if (tab === "chat") setSeen(chatMessages.length);
  }, [tab, chatMessages.length]);
  const unread = chatMessages.filter((m, i) => i >= seen && !m.from?.isLocal).length;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>{join.roomTitle}</Text>
          <Text style={styles.muted}>
            {state === ConnectionState.Connected
              ? `${participants.length} kişi`
              : state === ConnectionState.Reconnecting
                ? "Bağlantı yeniden kuruluyor…"
                : "Bağlanıyor…"}
          </Text>
        </View>
        {join.endsAt ? <Countdown endsAt={join.endsAt} onTimeUp={onTimeUp} /> : null}
      </View>

      {screen ? (
        <View style={styles.screenBox}>
          <Text style={styles.muted}>{screen.participant.name || screen.participant.identity} ekranını paylaşıyor</Text>
          <VideoTrack trackRef={screen} style={styles.video} objectFit="contain" />
        </View>
      ) : null}

      <View style={styles.tabs}>
        {(["people", "chat"] as const).map((t) => (
          <Pressable key={t} style={[styles.tab, tab === t && styles.tabActive]} onPress={() => setTab(t)}>
            <Text style={[styles.tabText, tab === t && { color: colors.text }]}>
              {t === "people" ? `Katılımcılar (${participants.length})` : `Sohbet${unread ? ` (${unread})` : ""}`}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={{ flex: 1 }}>
        {tab === "people" ? (
          <FlatList data={participants} keyExtractor={(p) => p.identity} renderItem={({ item }) => <ParticipantRow participant={item} />} />
        ) : (
          <Chat messages={chatMessages} send={send} />
        )}
      </View>

      <View style={styles.controls}>
        <Control
          label={isMicrophoneEnabled ? "Sessize al" : "Sesi aç"}
          active={!isMicrophoneEnabled}
          activeColor={colors.danger}
          onPress={() => localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled).catch(() => undefined)}
        />
        <Control
          label={handUp ? "Eli indir" : "El kaldır"}
          active={handUp}
          activeColor={colors.warn}
          onPress={() => localParticipant.setAttributes({ hand: handUp ? "" : "1" }).catch(() => undefined)}
        />
        <Control label="Ayrıl" active activeColor={colors.danger} onPress={() => room.disconnect()} />
      </View>
    </SafeAreaView>
  );
}

function ParticipantRow({ participant }: { participant: Participant }) {
  const speaking = useIsSpeaking(participant);
  const muted = useIsMuted({ participant, source: Track.Source.Microphone });
  const { attributes } = useParticipantAttributes({ participant });
  const name = participant.name || participant.identity;
  let role = "Misafir";
  try {
    if (JSON.parse(participant.metadata || "{}").role === "host") role = "Moderatör";
  } catch {}
  return (
    <View style={styles.row}>
      <View style={[styles.avatar, speaking && { borderColor: colors.brandLight }]}>
        <Text style={styles.avatarText}>{initials(name)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.text}>
          {attributes?.hand === "1" ? "✋ " : ""}
          {name}
          {participant.isLocal ? " (siz)" : ""}
        </Text>
        <Text style={styles.muted}>
          {role}
          {muted ? " · sessizde" : ""}
        </Text>
      </View>
    </View>
  );
}

function Chat({ messages, send }: { messages: ReturnType<typeof useChat>["chatMessages"]; send: (t: string) => Promise<unknown> }) {
  const [text, setText] = useState("");
  const list = useRef<FlatList>(null);
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={120}>
      <FlatList
        ref={list}
        data={messages}
        keyExtractor={(m, i) => m.id ?? String(i)}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListEmptyComponent={<Text style={styles.muted}>Henüz mesaj yok. Mesajlar kaydedilmez.</Text>}
        renderItem={({ item }) => (
          <View>
            <Text style={styles.muted}>{item.from?.isLocal ? "Siz" : item.from?.name || item.from?.identity}</Text>
            <Text style={styles.text}>{item.message}</Text>
          </View>
        )}
      />
      <View style={styles.chatInputRow}>
        <TextInput
          style={styles.chatInput}
          value={text}
          onChangeText={setText}
          placeholder="Mesaj yazın"
          placeholderTextColor={colors.muted}
          maxLength={1000}
          onSubmitEditing={() => {
            const t = text.trim();
            if (t) send(t).catch(() => undefined);
            setText("");
          }}
          returnKeyType="send"
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function Countdown({ endsAt, onTimeUp }: { endsAt: number; onTimeUp: () => void }) {
  const [now, setNow] = useState(Date.now());
  const fired = useRef(false);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const leftMs = Math.max(0, endsAt - now);
  useEffect(() => {
    if (leftMs === 0 && !fired.current) {
      fired.current = true;
      onTimeUp();
    }
  }, [leftMs, onTimeUp]);
  const m = String(Math.floor(leftMs / 60000)).padStart(2, "0");
  const s = String(Math.floor((leftMs % 60000) / 1000)).padStart(2, "0");
  return <Text style={[styles.countdown, leftMs < 300000 && { color: colors.warn }]}>{m}:{s} kaldı</Text>;
}

function Control({ label, active, activeColor, onPress }: { label: string; active: boolean; activeColor: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.control, active && { backgroundColor: activeColor }, pressed && { opacity: 0.8 }]}>
      <Text style={styles.controlText}>{label}</Text>
    </Pressable>
  );
}

function initials(name: string) {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toLocaleUpperCase("tr");
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: "row", alignItems: "center", padding: 16, borderBottomColor: colors.line, borderBottomWidth: 1, gap: 12 },
  title: { color: colors.text, fontWeight: "600", fontSize: 16 },
  text: { color: colors.text, fontSize: 15 },
  muted: { color: colors.muted, fontSize: 12 },
  countdown: { color: colors.muted, fontVariant: ["tabular-nums"], backgroundColor: colors.panel, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  screenBox: { padding: 12, gap: 6 },
  video: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#000", borderRadius: 10 },
  tabs: { flexDirection: "row", borderBottomColor: colors.line, borderBottomWidth: 1 },
  tab: { flex: 1, padding: 12, alignItems: "center" },
  tabActive: { borderBottomColor: colors.brandLight, borderBottomWidth: 2 },
  tabText: { color: colors.muted },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.line, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "transparent" },
  avatarText: { color: colors.text, fontWeight: "600" },
  chatInputRow: { padding: 12, borderTopColor: colors.line, borderTopWidth: 1 },
  chatInput: { backgroundColor: colors.panel, color: colors.text, borderRadius: 10, padding: 12 },
  controls: { flexDirection: "row", justifyContent: "center", gap: 10, padding: 12, borderTopColor: colors.line, borderTopWidth: 1 },
  control: { backgroundColor: colors.line, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 12 },
  controlText: { color: colors.text, fontWeight: "500" },
});

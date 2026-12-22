import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { parseRoomInput, type JoinResponse } from "@kobi/shared";
import { requestJoin } from "./api";
import { colors } from "./theme";

export function JoinScreen({
  initialCode,
  notice,
  onJoined,
}: {
  initialCode: string;
  notice?: string;
  onJoined: (join: JoinResponse, code: string, name: string) => void;
}) {
  const [link, setLink] = useState(initialCode);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    if (initialCode) setLink(initialCode);
  }, [initialCode]);

  async function submit() {
    setError("");
    const code = parseRoomInput(link);
    if (!code) return setError("Geçerli bir link ya da kod girin (ör. abc-defg-hjk).");
    if (!name.trim()) return setError("Lütfen adınızı girin.");
    setLoading(true);
    const res = await requestJoin(code, name.trim(), () => setWaiting(true));
    setLoading(false);
    setWaiting(false);
    if (!res.ok) return setError(res.message);
    onJoined(res.data, code, name.trim());
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.container}>
        <Text style={styles.logo}>Online Sohbet Toplantı</Text>
        <Text style={styles.title}>Toplantıya katıl</Text>
        <Text style={styles.sub}>Size gönderilen linki ya da kodu yapıştırın. Hesap gerekmez.</Text>

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        <Text style={styles.label}>Toplantı linki ya da kodu</Text>
        <TextInput
          style={styles.input}
          value={link}
          onChangeText={setLink}
          placeholder="abc-defg-hjk"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Text style={styles.label}>Adınız</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Diğer katılımcılar bu adı görür"
          placeholderTextColor={colors.muted}
          maxLength={50}
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {waiting ? <Text style={styles.waiting}>Moderatör sizi birazdan içeri alacak. Lütfen bekleyin.</Text> : null}
        <Pressable style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]} onPress={submit} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Katıl</Text>}
        </Pressable>
        <Text style={styles.hint}>Mobilde ekran paylaşımı izlenebilir; paylaşmak için bilgisayardan katılın.</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, padding: 24, justifyContent: "center" },
  logo: { color: colors.brandLight, fontWeight: "700", fontSize: 18, marginBottom: 24 },
  title: { color: colors.text, fontSize: 26, fontWeight: "700" },
  sub: { color: colors.muted, marginTop: 6, marginBottom: 20 },
  notice: { color: "#fde68a", backgroundColor: "#78350f55", padding: 10, borderRadius: 8, marginBottom: 16 },
  label: { color: colors.text, marginBottom: 6, marginTop: 12, fontWeight: "500" },
  input: { backgroundColor: colors.panel, color: colors.text, borderColor: colors.line, borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 16 },
  error: { color: "#fca5a5", marginTop: 12 },
  waiting: { color: "#6ee7b7", marginTop: 12, fontSize: 16 },
  button: { backgroundColor: colors.brand, borderRadius: 10, padding: 14, alignItems: "center", marginTop: 20 },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  hint: { color: colors.muted, fontSize: 12, marginTop: 16, textAlign: "center" },
});

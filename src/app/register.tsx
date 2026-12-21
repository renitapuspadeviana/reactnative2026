import { Link, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";

function pesanError(e: any) {
  if (e?.message === "KODE_UNIT_TIDAK_VALID")
    return "Kode unit tidak ditemukan. Tanyakan ke admin atau DPL.";
  switch (e?.code) {
    case "auth/email-already-in-use":
      return "Email sudah terdaftar. Silakan masuk.";
    case "auth/invalid-email":
      return "Format email tidak valid.";
    case "auth/weak-password":
      return "Kata sandi minimal 6 karakter.";
    case "auth/network-request-failed":
      return "Tidak ada koneksi internet.";
    default:
      return "Gagal mendaftar. Coba lagi.";
  }
}

export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [kodeUnit, setKodeUnit] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async () => {
    if (!nama || !email || !password || !kodeUnit) {
      setError("Lengkapi semua isian.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await register(nama, email, password, kodeUnit);
            console.log("REGISTER BERHASIL");
      router.replace("/(tabs)");
    } catch (e: any) {
      console.log("REGISTER ERROR:", e?.code, e?.message);
      setError(pesanError(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: "#FAFBFA" }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Daftar akun</Text>
      <Text style={styles.subtitle}>
        Kode unit didapat dari admin atau DPL kelompokmu.
      </Text>

      <Text style={styles.label}>Nama lengkap</Text>
      <TextInput style={styles.input} value={nama} onChangeText={setNama} />

      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <Text style={styles.label}>Kata sandi</Text>
      <TextInput
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <Text style={styles.label}>Kode unit</Text>
      <TextInput
        style={styles.input}
        value={kodeUnit}
        onChangeText={setKodeUnit}
        autoCapitalize="characters"
        placeholder="Contoh: UNIT-ABC"
        placeholderTextColor="#9AA5A1"
      />

      {!!error && <Text style={styles.error}>{error}</Text>}

      <TouchableOpacity
        style={[styles.button, loading && { opacity: 0.7 }]}
        onPress={onSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Daftar</Text>
        )}
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Sudah punya akun? </Text>
        <Link href="/login" style={styles.link}>
          Masuk
        </Link>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: "center", padding: 24 },
  title: { fontSize: 26, fontWeight: "700", color: "#12332B" },
  subtitle: { fontSize: 15, color: "#4F625C", marginTop: 6, marginBottom: 28 },
  label: { fontSize: 14, fontWeight: "600", color: "#12332B", marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: "#C9D3CF",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: "#fff",
    marginBottom: 16,
    color: "#12332B",
  },
  error: { color: "#B3261E", marginBottom: 12, fontSize: 14 },
  button: {
    backgroundColor: "#0F5C4D",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 24 },
  footerText: { color: "#4F625C" },
  link: { color: "#0F5C4D", fontWeight: "600" },
});
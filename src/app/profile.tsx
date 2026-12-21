import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { get, onValue, ref } from 'firebase/database';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BAYANGAN, JARAK, RADIUS, WARNA } from '@/constants/tema';
import { useAuth } from '@/context/AuthContext';
import { rtdb } from '@/lib/firebase';

type InfoUnit = { nama?: string; desa?: string; tahunKKN?: number };

const LABEL_ROLE: Record<string, string> = {
  mahasiswa: 'Mahasiswa',
  dpl: 'DPL',
  admin: 'Admin',
};

export default function ProfileScreen() {
  const { profile, user, logout } = useAuth();
  const insets = useSafeAreaInsets();
  const [loggingOut, setLoggingOut] = useState(false);

  const [unit, setUnit] = useState<InfoUnit | null>(null);
  const [dibuat, setDibuat] = useState(0);
  const [selesai, setSelesai] = useState(0);
  const [loadingStat, setLoadingStat] = useState(true);

  const nama = profile?.nama || 'Pengguna';
  const initial = nama.charAt(0).toUpperCase();
  const roleLabel = LABEL_ROLE[profile?.role || ''] || 'Pengguna';

  // Teks status bar terang hanya saat layar ini aktif
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, [])
  );

  // Nama unit, desa, dan tahun KKN
  useEffect(() => {
    if (!profile?.unitId) return;
    get(ref(rtdb, `unit/${profile.unitId}`))
      .then((snap) => setUnit(snap.exists() ? (snap.val() as InfoUnit) : null))
      .catch(() => setUnit(null));
  }, [profile?.unitId]);

  // Jumlah laporan yang dibuat pengguna ini
  useEffect(() => {
    if (!user) return;
    const unsubscribe = onValue(
      ref(rtdb, 'points'),
      (snapshot) => {
        const data = snapshot.val() || {};
        const milikku = Object.values<any>(data).filter(
          (p) => p?.dibuatOleh === user.uid
        );
        setDibuat(milikku.length);
        setSelesai(milikku.filter((p) => p?.status === 'selesai').length);
        setLoadingStat(false);
      },
      () => setLoadingStat(false)
    );
    return unsubscribe;
  }, [user]);

  const konfirmasiLogout = () => {
    Alert.alert(
      'Keluar dari Akun?',
      'Apakah kamu yakin ingin keluar dari akun ini?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Keluar',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoggingOut(true);
              await logout();
              router.replace('/login');
            } catch (error) {
              console.log('Gagal logout:', error);
              setLoggingOut(false);
              Alert.alert('Gagal', 'Tidak dapat keluar. Silakan coba lagi.');
            }
          },
        },
      ]
    );
  };

  const namaUnit = unit?.nama || profile?.unitId || 'Belum tersedia';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Header hijau */}
      <View style={[styles.hero, { paddingTop: insets.top + 12 }]}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backIcon}>‹</Text>
          </Pressable>
          <Text style={styles.topTitle}>Profil Saya</Text>
          <View style={{ width: 42 }} />
        </View>

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>

        <Text style={styles.name}>{nama}</Text>
        <Text style={styles.email}>{profile?.email || user?.email || '-'}</Text>

        <View style={styles.roleBadge}>
          <View style={styles.roleDot} />
          <Text style={styles.roleText}>{roleLabel.toUpperCase()}</Text>
        </View>
      </View>

      {/* Kartu angka mengambang */}
      <View style={styles.statsCard}>
        {loadingStat ? (
          <ActivityIndicator color={WARNA.utama} style={styles.loading} />
        ) : (
          <>
            <View style={styles.stat}>
              <Text style={styles.statAngka}>{dibuat}</Text>
              <Text style={styles.statLabel}>Laporan saya</Text>
            </View>
            <View style={styles.statGaris} />
            <View style={styles.stat}>
              <Text style={[styles.statAngka, { color: '#25875B' }]}>
                {selesai}
              </Text>
              <Text style={styles.statLabel}>Sudah selesai</Text>
            </View>
          </>
        )}
      </View>

      <View style={styles.body}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Informasi Akun</Text>

          <InfoRow label="Nama Lengkap" value={profile?.nama || '-'} icon="●" />
          <View style={styles.separator} />
          <InfoRow
            label="Email"
            value={profile?.email || user?.email || '-'}
            icon="✉"
          />
          <View style={styles.separator} />
          <InfoRow label="Peran Pengguna" value={roleLabel} icon="◆" />
          <View style={styles.separator} />
          <InfoRow
            label="Unit KKN"
            value={unit?.desa ? `${namaUnit} · ${unit.desa}` : namaUnit}
            icon="⌖"
          />
          {unit?.tahunKKN ? (
            <>
              <View style={styles.separator} />
              <InfoRow
                label="Tahun KKN"
                value={String(unit.tahunKKN)}
                icon="◷"
              />
            </>
          ) : null}
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>Tentang Aplikasi</Text>
          <Text style={styles.infoDescription}>
            Sistem Monitoring dan Evaluasi KKN merupakan aplikasi untuk
            membantu pencatatan, pemantauan, dan pengelolaan laporan
            permasalahan selama kegiatan KKN.
          </Text>
          <Text style={styles.version}>KKN Monitoring App · Versi 1.0</Text>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && { opacity: 0.75 },
            loggingOut && { opacity: 0.6 },
          ]}
          onPress={konfirmasiLogout}
          disabled={loggingOut}
        >
          {loggingOut ? (
            <ActivityIndicator color={WARNA.bahaya} />
          ) : (
            <>
              <Text style={styles.logoutIcon}>↪</Text>
              <Text style={styles.logoutText}>Keluar dari Akun</Text>
            </>
          )}
        </Pressable>

        <Text style={styles.footer}>
          Terima kasih telah menggunakan aplikasi KKN.
        </Text>
      </View>
    </ScrollView>
  );
}

function InfoRow({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Text style={styles.infoIconText}>{icon}</Text>
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: WARNA.latar },
  scrollContent: { paddingBottom: 35 },

  hero: {
    alignItems: 'center',
    backgroundColor: WARNA.utamaGelap,
    paddingHorizontal: 20,
    paddingBottom: 70,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    marginBottom: 20,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: { color: '#FFFFFF', fontSize: 32, lineHeight: 36 },
  topTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  avatar: {
    width: 86,
    height: 86,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#2C7566',
    marginBottom: 14,
  },
  avatarText: { fontSize: 34, fontWeight: 'bold', color: WARNA.utamaGelap },
  name: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  email: { fontSize: 13, color: '#BFE3D4', marginTop: 6 },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 15,
    gap: 7,
  },
  roleDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: '#25875B',
  },
  roleText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: WARNA.utama,
    letterSpacing: 0.7,
  },

  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WARNA.kartu,
    borderRadius: RADIUS.l,
    marginHorizontal: 20,
    marginTop: -44,
    paddingVertical: 18,
    ...BAYANGAN,
  },
  stat: { flex: 1, alignItems: 'center' },
  statAngka: { fontSize: 28, fontWeight: '700', color: WARNA.utama },
  statLabel: { fontSize: 12, color: WARNA.teksSedang, marginTop: 4 },
  statGaris: { width: 1, height: 36, backgroundColor: WARNA.garis },
  loading: { alignSelf: 'center', marginVertical: 14 },

  body: { paddingHorizontal: 20, marginTop: 18 },
  card: {
    backgroundColor: WARNA.kartu,
    padding: 19,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: WARNA.garis,
    marginBottom: 18,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: WARNA.utamaGelap,
    marginBottom: JARAK.m,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    gap: 13,
  },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: WARNA.utamaMuda,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoIconText: { color: WARNA.utama, fontSize: 16, fontWeight: 'bold' },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 11, color: WARNA.teksRedup, marginBottom: 4 },
  infoValue: { fontSize: 14, color: WARNA.teks, fontWeight: '600' },
  separator: { height: 1, backgroundColor: WARNA.garis },

  infoBox: {
    backgroundColor: WARNA.utamaMuda,
    padding: 18,
    borderRadius: 17,
    marginBottom: 22,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: WARNA.utamaGelap,
    marginBottom: 8,
  },
  infoDescription: { fontSize: 12, lineHeight: 19, color: WARNA.teksSedang },
  version: { fontSize: 10, color: WARNA.teksRedup, marginTop: 12 },

  logoutButton: {
    height: 53,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: '#F1CECE',
    backgroundColor: '#FFF6F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  logoutIcon: { color: WARNA.bahaya, fontSize: 21, fontWeight: 'bold' },
  logoutText: { color: WARNA.bahaya, fontSize: 14, fontWeight: 'bold' },
  footer: {
    textAlign: 'center',
    color: WARNA.teksRedup,
    fontSize: 11,
    marginTop: 20,
  },
});
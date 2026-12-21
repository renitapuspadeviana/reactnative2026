import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { onValue, ref } from 'firebase/database';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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

type Laporan = {
  id: string;
  name?: string;
  description?: string;
  kategori?: string;
  tingkat?: string;
  status?: string;
  unitId?: string;
  coordinates?: string;
};

const MERAH = '#D94141';
const KUNING = '#D99A18';
const HIJAU = '#25875B';

function labelStatus(status?: string) {
  if (status === 'selesai') return 'Selesai';
  if (status === 'proses') return 'Dalam proses';
  return 'Belum ditangani';
}

export default function HomeScreen() {
  const { profile } = useAuth();
  const insets = useSafeAreaInsets();
  const [laporan, setLaporan] = useState<Laporan[]>([]);
  const [loading, setLoading] = useState(true);

  // Header gelap: teks status bar dibuat terang hanya saat layar ini aktif
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, [])
  );

  useEffect(() => {
    const laporanRef = ref(rtdb, 'points');

    const unsubscribe = onValue(
      laporanRef,
      (snapshot) => {
        const data = snapshot.val();

        if (data) {
          setLaporan(
            Object.entries(data).map(([id, item]) => ({
              id,
              ...(item as Omit<Laporan, 'id'>),
            }))
          );
        } else {
          setLaporan([]);
        }

        setLoading(false);
      },
      (error) => {
        console.log('Gagal mengambil data laporan:', error);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  const total = laporan.length;
  const selesai = laporan.filter((i) => i.status === 'selesai').length;
  const belumSelesai = laporan.filter((i) => i.status !== 'selesai');
  const merah = belumSelesai.filter((i) => i.tingkat === 'merah').length;
  const kuning = belumSelesai.filter((i) => i.tingkat === 'kuning').length;
  const persen = total > 0 ? Math.round((selesai / total) * 100) : 0;

  const laporanPerhatian = laporan
    .filter((i) => i.tingkat === 'merah' || i.tingkat === 'kuning')
    .filter((i) => i.status !== 'selesai')
    .slice(0, 5);

  const bukaDiPeta = (item: Laporan) => {
    if (!item.coordinates) return;
    const [lat, lng] = item.coordinates.split(',').map((v) => v.trim());
    if (!lat || !lng) return;

    router.navigate({
      pathname: '/gmap',
      params: { pointId: item.id, latitude: lat, longitude: lng },
    });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Header hijau */}
      <View style={[styles.hero, { paddingTop: insets.top + 16 }]}>
        <View style={styles.heroTop}>
          <View style={styles.heroText}>
            <Text style={styles.greeting}>Selamat datang,</Text>
            <Text style={styles.nama} numberOfLines={1}>
              {profile?.nama || 'Pengguna'}
            </Text>
          </View>

          <Pressable
            style={styles.profileButton}
            onPress={() => router.push('/profile')}
          >
            <Text style={styles.profileInitial}>
              {(profile?.nama || 'P').charAt(0).toUpperCase()}
            </Text>
          </Pressable>
        </View>

        <Text style={styles.heroLabel}>Penanganan masalah desa</Text>
        <View style={styles.progressRow}>
          <Text style={styles.progressBesar}>{persen}%</Text>
          <Text style={styles.progressKet}>
            {selesai} dari {total} laporan selesai ditangani
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${persen}%` }]} />
        </View>
      </View>

      {/* Kartu ringkasan mengambang */}
      <View style={styles.statsCard}>
        {loading ? (
          <ActivityIndicator color={WARNA.utama} style={styles.loading} />
        ) : (
          <>
            <Stat angka={merah} label="Prioritas tinggi" warna={MERAH} />
            <View style={styles.statGaris} />
            <Stat angka={kuning} label="Perlu ditinjau" warna={KUNING} />
            <View style={styles.statGaris} />
            <Stat angka={selesai} label="Selesai" warna={HIJAU} />
          </>
        )}
      </View>

      {/* Tombol cepat */}
      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [
            styles.actionUtama,
            pressed && { opacity: 0.85 },
          ]}
          onPress={() => router.push('/forminputlocation')}
        >
          <Text style={styles.actionUtamaText}>+  Tambah laporan</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.actionKedua,
            pressed && { backgroundColor: WARNA.utamaMuda },
          ]}
          onPress={() => router.navigate('/gmap')}
        >
          <Text style={styles.actionKeduaText}>Lihat peta</Text>
        </Pressable>
      </View>

      {/* Daftar perhatian */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Perlu perhatian</Text>
        <Text style={styles.sectionSubtitle}>
          Masalah merah dan kuning yang belum selesai. Ketuk untuk melihat di peta.
        </Text>

        {loading ? (
          <ActivityIndicator color={WARNA.utama} style={styles.loading} />
        ) : laporanPerhatian.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyLingkaran}>
              <Text style={styles.emptyIcon}>✓</Text>
            </View>
            <Text style={styles.emptyTitle}>Semua terlihat aman</Text>
            <Text style={styles.emptyText}>
              Belum ada laporan merah atau kuning yang menunggu penanganan.
            </Text>
          </View>
        ) : (
          laporanPerhatian.map((item) => {
            const adalahMerah = item.tingkat === 'merah';
            const warna = adalahMerah ? MERAH : KUNING;

            return (
              <Pressable
                key={item.id}
                onPress={() => bukaDiPeta(item)}
                style={({ pressed }) => [
                  styles.reportCard,
                  pressed && styles.reportCardDitekan,
                ]}
              >
                <View style={[styles.levelBar, { backgroundColor: warna }]} />

                <View style={styles.reportContent}>
                  <View style={styles.reportAtas}>
                    <View style={styles.kategoriChip}>
                      <Text style={styles.kategoriText}>
                        {item.kategori || 'Tanpa kategori'}
                      </Text>
                    </View>
                    <View style={styles.levelWrap}>
                      <View style={[styles.levelDot, { backgroundColor: warna }]} />
                      <Text style={styles.levelText}>
                        {adalahMerah ? 'Tinggi' : 'Sedang'}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.reportName} numberOfLines={1}>
                    {item.name || 'Laporan tanpa nama'}
                  </Text>
                  <Text style={styles.reportDescription} numberOfLines={2}>
                    {item.description || 'Tidak ada deskripsi laporan.'}
                  </Text>

                  <View style={styles.reportFooter}>
                    <Text style={styles.statusText}>
                      {labelStatus(item.status)}
                    </Text>
                    <Text style={styles.lihatPeta}>Lihat di peta ›</Text>
                  </View>
                </View>
              </Pressable>
            );
          })
        )}
      </View>

      <Text style={styles.footerText}>Sistem Monitoring dan Evaluasi KKN</Text>
    </ScrollView>
  );
}

function Stat({
  angka,
  label,
  warna,
}: {
  angka: number;
  label: string;
  warna: string;
}) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statAngka, { color: warna }]}>{angka}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: WARNA.latar },
  scrollContent: { paddingBottom: 35 },

  hero: {
    backgroundColor: WARNA.utamaGelap,
    paddingHorizontal: 20,
    paddingBottom: 72,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 26,
  },
  heroText: { flex: 1, marginRight: JARAK.m },
  greeting: { fontSize: 14, color: '#BFE3D4' },
  nama: { fontSize: 24, fontWeight: '700', color: '#FFFFFF', marginTop: 2 },
  profileButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInitial: { color: WARNA.utamaGelap, fontSize: 20, fontWeight: '700' },
  heroLabel: { fontSize: 13, color: '#BFE3D4' },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    marginTop: 4,
    marginBottom: 12,
  },
  progressBesar: { fontSize: 40, fontWeight: '700', color: '#FFFFFF' },
  progressKet: { flex: 1, fontSize: 13, color: '#E4F2EB' },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2C7566',
    overflow: 'hidden',
  },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: '#4CC47E' },

  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: WARNA.kartu,
    borderRadius: RADIUS.l,
    marginHorizontal: 20,
    marginTop: -48,
    paddingVertical: 18,
    ...BAYANGAN,
  },
  stat: { flex: 1, alignItems: 'center' },
  statAngka: { fontSize: 28, fontWeight: '700' },
  statLabel: { fontSize: 11, color: WARNA.teksSedang, marginTop: 4 },
  statGaris: { width: 1, height: 36, backgroundColor: WARNA.garis },
  loading: { marginVertical: 20, alignSelf: 'center' },

  actions: {
    flexDirection: 'row',
    gap: JARAK.m,
    marginHorizontal: 20,
    marginTop: 18,
  },
  actionUtama: {
    flex: 1.3,
    backgroundColor: WARNA.utama,
    borderRadius: RADIUS.m,
    paddingVertical: 14,
    alignItems: 'center',
  },
  actionUtamaText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  actionKedua: {
    flex: 1,
    backgroundColor: WARNA.kartu,
    borderRadius: RADIUS.m,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: WARNA.utama,
  },
  actionKeduaText: { color: WARNA.utama, fontSize: 15, fontWeight: '600' },

  section: { marginTop: 28, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 19, fontWeight: '700', color: WARNA.utamaGelap },
  sectionSubtitle: {
    fontSize: 12,
    color: WARNA.teksSedang,
    marginTop: 4,
    marginBottom: 14,
  },

  reportCard: {
    flexDirection: 'row',
    backgroundColor: WARNA.kartu,
    borderRadius: RADIUS.m,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: WARNA.garis,
  },
  reportCardDitekan: { backgroundColor: WARNA.utamaMuda },
  levelBar: { width: 6 },
  reportContent: { flex: 1, padding: 14 },
  reportAtas: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  kategoriChip: {
    backgroundColor: WARNA.utamaMuda,
    borderRadius: RADIUS.bulat,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  kategoriText: { fontSize: 11, fontWeight: '600', color: WARNA.utama },
  levelWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  levelDot: { width: 9, height: 9, borderRadius: 5 },
  levelText: { fontSize: 11, fontWeight: '600', color: WARNA.teksSedang },
  reportName: { fontSize: 16, fontWeight: '700', color: WARNA.teks },
  reportDescription: {
    fontSize: 13,
    color: WARNA.teksSedang,
    marginTop: 4,
    lineHeight: 19,
  },
  reportFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: WARNA.garis,
  },
  statusText: { fontSize: 12, color: WARNA.teksSedang, fontWeight: '600' },
  lihatPeta: { fontSize: 12, color: WARNA.utama, fontWeight: '700' },

  emptyCard: {
    backgroundColor: WARNA.kartu,
    padding: 26,
    borderRadius: RADIUS.l,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: WARNA.garis,
  },
  emptyLingkaran: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: WARNA.utamaMuda,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIcon: { fontSize: 26, color: HIJAU, fontWeight: '700' },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: WARNA.teks,
    marginTop: 10,
  },
  emptyText: {
    fontSize: 12,
    color: WARNA.teksSedang,
    textAlign: 'center',
    marginTop: 5,
  },
  footerText: {
    textAlign: 'center',
    color: WARNA.teksRedup,
    fontSize: 11,
    marginTop: 28,
  },
});
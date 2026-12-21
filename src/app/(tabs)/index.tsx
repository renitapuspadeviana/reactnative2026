
import { router } from 'expo-router';
import { onValue, ref } from 'firebase/database';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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
};

export default function HomeScreen() {
  const { profile } = useAuth();
  const [laporan, setLaporan] = useState<Laporan[]>([]);
  const [loading, setLoading] = useState(true);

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

  const totalLaporan = laporan.length;
  const prioritasTinggi = laporan.filter(
    (item) => item.tingkat === 'merah'
  ).length;
  const perluDitinjau = laporan.filter(
    (item) => item.tingkat === 'kuning'
  ).length;
  const selesaiDitangani = laporan.filter(
    (item) => item.status === 'selesai'
  ).length;

  const laporanPerhatian = laporan
    .filter(
      (item) =>
        item.tingkat === 'merah' || item.tingkat === 'kuning'
    )
    .slice(0, 5);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.greeting}>Selamat datang,</Text>
            <Text style={styles.nama}>
              {profile?.nama || 'Pengguna'}
            </Text>
            <Text style={styles.subtitle}>
              Dashboard Monitoring KKN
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

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ringkasan Laporan</Text>
          <Text style={styles.sectionSubtitle}>
            Kondisi laporan dari seluruh unit KKN
          </Text>

          {loading ? (
            <ActivityIndicator
              size="large"
              color="#176B57"
              style={styles.loading}
            />
          ) : (
            <View style={styles.statsContainer}>
              <StatCard number={totalLaporan} label="Total Laporan" />
              <StatCard
                number={prioritasTinggi}
                label="Prioritas Tinggi"
                color="#D94141"
              />
              <StatCard
                number={perluDitinjau}
                label="Perlu Ditinjau"
                color="#D99A18"
              />
              <StatCard
                number={selesaiDitangani}
                label="Selesai Ditangani"
                color="#25875B"
              />
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Laporan Perlu Perhatian
          </Text>
          <Text style={styles.sectionSubtitle}>
            Permasalahan dengan tingkat merah dan kuning
          </Text>

          {loading ? (
            <ActivityIndicator color="#176B57" style={styles.loading} />
          ) : laporanPerhatian.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>✓</Text>
              <Text style={styles.emptyTitle}>Semua terlihat aman</Text>
              <Text style={styles.emptyText}>
                Belum ada laporan yang memerlukan perhatian.
              </Text>
            </View>
          ) : (
            laporanPerhatian.map((item) => {
              const merah = item.tingkat === 'merah';

              return (
                <View key={item.id} style={styles.reportCard}>
                  <View
                    style={[
                      styles.levelIndicator,
                      { backgroundColor: merah ? '#D94141' : '#D99A18' },
                    ]}
                  />

                  <View style={styles.reportContent}>
                    <Text style={styles.reportName}>
                      {item.name || 'Laporan tanpa nama'}
                    </Text>
                    <Text style={styles.reportCategory}>
                      {item.kategori || 'Kategori belum tersedia'}
                    </Text>
                    <Text style={styles.reportDescription}>
                      {item.description || 'Tidak ada deskripsi laporan.'}
                    </Text>

                    <View style={styles.reportFooter}>
                      <Text
                        style={[
                          styles.levelText,
                          { color: merah ? '#D94141' : '#B27B0C' },
                        ]}
                      >
                        {merah ? 'Prioritas tinggi' : 'Perlu ditinjau'}
                      </Text>

                      <Text style={styles.statusText}>
                        {item.status === 'selesai'
                          ? 'Selesai'
                          : item.status === 'proses'
                            ? 'Dalam proses'
                            : 'Belum ditangani'}
                      </Text>
                    </View>

                    {item.unitId ? (
                      <Text style={styles.unitText}>
                        Unit: {item.unitId}
                      </Text>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}
        </View>

        <Text style={styles.footerText}>
          Sistem Monitoring dan Evaluasi KKN
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({
  number,
  label,
  color = '#176B57',
}: {
  number: number;
  label: string;
  color?: string;
}) {
  return (
    <View style={styles.statCard}>
      <Text style={[styles.statNumber, { color }]}>{number}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7F6' },
  scrollContent: { padding: 20, paddingBottom: 35 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 30,
  },
  headerText: { flex: 1 },
  greeting: { fontSize: 14, color: '#78847E' },
  nama: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#174D40',
    marginTop: 4,
  },
  subtitle: { fontSize: 13, color: '#84908A', marginTop: 5 },
  profileButton: {
    width: 50,
    height: 50,
    borderRadius: 18,
    backgroundColor: '#176B57',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#DCECE5',
  },
  profileInitial: { color: '#FFFFFF', fontSize: 21, fontWeight: 'bold' },
  section: { marginBottom: 28 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#243B34' },
  sectionSubtitle: {
    fontSize: 12,
    color: '#84908A',
    marginTop: 5,
    marginBottom: 15,
  },
  statsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#E9EEEB',
  },
  statNumber: { fontSize: 28, fontWeight: 'bold' },
  statLabel: { fontSize: 12, color: '#78847E', marginTop: 6 },
  loading: { marginVertical: 25 },
  reportCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    marginBottom: 11,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E9EEEB',
  },
  levelIndicator: { width: 5 },
  reportContent: { flex: 1, padding: 15 },
  reportName: { fontSize: 15, fontWeight: 'bold', color: '#263B33' },
  reportCategory: { fontSize: 12, color: '#176B57', marginTop: 4 },
  reportDescription: {
    fontSize: 12,
    color: '#78847E',
    marginTop: 8,
    lineHeight: 18,
  },
  reportFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    marginTop: 12,
    gap: 8,
  },
  levelText: { fontSize: 11, fontWeight: 'bold' },
  statusText: { fontSize: 11, color: '#78847E' },
  unitText: { fontSize: 11, color: '#929B96', marginTop: 8 },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E9EEEB',
  },
  emptyIcon: { fontSize: 30, color: '#25875B' },
  emptyTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#263B33',
    marginTop: 8,
  },
  emptyText: {
    fontSize: 12,
    color: '#78847E',
    textAlign: 'center',
    marginTop: 5,
  },
  footerText: {
    textAlign: 'center',
    color: '#A0AAA4',
    fontSize: 11,
    marginTop: 5,
  },
});

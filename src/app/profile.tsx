
import { router } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/AuthContext';

export default function ProfileScreen() {
  const { profile, user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const nama = profile?.nama || 'Pengguna';
  const initial = nama.charAt(0).toUpperCase();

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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Text style={styles.backIcon}>‹</Text>
          </Pressable>
          <Text style={styles.topTitle}>Profil Saya</Text>
          <View style={{ width: 42 }} />
        </View>

        <View style={styles.hero}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          <Text style={styles.name}>{nama}</Text>
          <Text style={styles.email}>
            {profile?.email || user?.email || '-'}
          </Text>

          <View style={styles.roleBadge}>
            <View style={styles.roleDot} />
            <Text style={styles.roleText}>
              {profile?.role?.toUpperCase() || 'PENGGUNA'}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Informasi Akun</Text>

          <InfoRow
            label="Nama Lengkap"
            value={profile?.nama || '-'}
            icon="●"
          />

          <View style={styles.separator} />

          <InfoRow
            label="Email"
            value={profile?.email || user?.email || '-'}
            icon="✉"
          />

          <View style={styles.separator} />

          <InfoRow
            label="Peran Pengguna"
            value={profile?.role?.toUpperCase() || '-'}
            icon="◆"
          />

          <View style={styles.separator} />

          <InfoRow
            label="Unit KKN"
            value={profile?.unitId || 'Belum tersedia'}
            icon="⌖"
          />
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>Tentang Aplikasi</Text>
          <Text style={styles.infoDescription}>
            Sistem Monitoring dan Evaluasi KKN merupakan aplikasi
            untuk membantu pencatatan, pemantauan, dan pengelolaan
            laporan permasalahan selama kegiatan KKN.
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
            <ActivityIndicator color="#D94141" />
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
      </ScrollView>
    </SafeAreaView>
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
  container: {
    flex: 1,
    backgroundColor: '#F5F7F6',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 35,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 25,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E9EEEB',
  },
  backIcon: {
    color: '#174D40',
    fontSize: 32,
    lineHeight: 36,
  },
  topTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#174D40',
  },
  hero: {
    alignItems: 'center',
    backgroundColor: '#176B57',
    borderRadius: 22,
    paddingVertical: 28,
    paddingHorizontal: 18,
    marginBottom: 22,
  },
  avatar: {
    width: 86,
    height: 86,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#B8D9CC',
    marginBottom: 14,
  },
  avatarText: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#176B57',
  },
  name: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  email: {
    fontSize: 13,
    color: '#D5E9E1',
    marginTop: 6,
  },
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
    color: '#176B57',
    letterSpacing: 0.7,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 19,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E9EEEB',
    marginBottom: 18,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#243B34',
    marginBottom: 15,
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
    backgroundColor: '#EAF3EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoIconText: {
    color: '#176B57',
    fontSize: 16,
    fontWeight: 'bold',
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    color: '#84908A',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 13,
    color: '#263B33',
    fontWeight: '600',
  },
  separator: {
    height: 1,
    backgroundColor: '#F0F2F0',
  },
  infoBox: {
    backgroundColor: '#EAF3EF',
    padding: 18,
    borderRadius: 17,
    marginBottom: 22,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#174D40',
    marginBottom: 8,
  },
  infoDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: '#64766E',
  },
  version: {
    fontSize: 10,
    color: '#84958C',
    marginTop: 12,
  },
  logoutButton: {
    height: 53,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#F1CECE',
    backgroundColor: '#FFF6F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  logoutIcon: {
    color: '#D94141',
    fontSize: 21,
    fontWeight: 'bold',
  },
  logoutText: {
    color: '#D94141',
    fontSize: 14,
    fontWeight: 'bold',
  },
  footer: {
    textAlign: 'center',
    color: '#A0AAA4',
    fontSize: 11,
    marginTop: 20,
  },
});

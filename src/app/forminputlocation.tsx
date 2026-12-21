import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Stack } from 'expo-router';
import { push, ref, set } from 'firebase/database';
import { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { KATEGORI, STATUS, TINGKAT } from '@/constants/opsi';
import { JARAK, RADIUS, WARNA } from '@/constants/tema';
import { useAuth } from '@/context/AuthContext';
import { rtdb } from '@/lib/firebase';

// Batas ukuran foto (jumlah karakter base64), supaya database tidak berat
const BATAS_FOTO = 1500000;

const App = () => {
    const { user, profile } = useAuth();

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [location, setLocation] = useState('');
    const [accuration, setAccuration] = useState('');
    const [kategori, setKategori] = useState('');
    const [tingkat, setTingkat] = useState('');
    const [status, setStatus] = useState('belum');
    const [foto, setFoto] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const createOneButtonAlert = () =>
        Alert.alert('Success', 'Berhasil menambahkan data', [
            { text: 'OK', onPress: () => console.log('OK Pressed') },
        ]);

    // Get current location
    const getCoordinates = async () => {
        try {
            setLoading(true);

            // 1. Cek apakah layanan GPS / lokasi aktif di perangkat
            const isServicesEnabled = await Location.hasServicesEnabledAsync();
            if (!isServicesEnabled) {
                if (Platform.OS === 'android') {
                    try {
                        await Location.enableNetworkProviderAsync();
                    } catch {
                        Alert.alert(
                            'Layanan Lokasi Nonaktif',
                            'Silakan aktifkan GPS / layanan lokasi di pengaturan perangkat Anda untuk melanjutkan.'
                        );
                        return;
                    }
                } else {
                    Alert.alert(
                        'Layanan Lokasi Nonaktif',
                        'Silakan aktifkan GPS / layanan lokasi di pengaturan perangkat Anda untuk melanjutkan.'
                    );
                    return;
                }
            }

            // 2. Minta izin akses lokasi foreground
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert(
                    'Izin Ditolak',
                    'Aplikasi memerlukan izin untuk mengakses lokasi perangkat.'
                );
                return;
            }

            // 3. Ambil posisi saat ini
            let currentLocation: Location.LocationObject | null = null;
            try {
                currentLocation = await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.Balanced,
                });
            } catch (posError) {
                console.warn('Gagal mendapatkan posisi realtime, mencoba posisi terakhir:', posError);
                currentLocation = await Location.getLastKnownPositionAsync({});
            }

            if (!currentLocation) {
                Alert.alert(
                    'Gagal Mendapatkan Lokasi',
                    'Tidak dapat menentukan lokasi saat ini. Pastikan GPS aktif dan coba beberapa saat lagi.'
                );
                return;
            }

            const coords = `${currentLocation.coords.latitude},${currentLocation.coords.longitude}`;
            setLocation(coords);

            const accuracy = currentLocation.coords.accuracy;
            setAccuration(accuracy != null ? `${accuracy.toFixed(1)} m` : '-');
        } catch (error: any) {
            console.error('Error saat mengambil koordinat:', error);
            Alert.alert(
                'Error Lokasi',
                error?.message || 'Terjadi kesalahan saat mengambil koordinat lokasi.'
            );
        } finally {
            setLoading(false);
        }
    };

    // Ambil foto dari kamera atau galeri
    const pilihFoto = async (sumber: 'kamera' | 'galeri') => {
        try {
            let hasil: ImagePicker.ImagePickerResult;

            if (sumber === 'kamera') {
                const izin = await ImagePicker.requestCameraPermissionsAsync();
                if (!izin.granted) {
                    Alert.alert('Izin Ditolak', 'Aplikasi memerlukan izin kamera untuk mengambil foto.');
                    return;
                }
                hasil = await ImagePicker.launchCameraAsync({
                    quality: 0.3,
                    base64: true,
                });
            } else {
                hasil = await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ['images'],
                    quality: 0.3,
                    base64: true,
                });
            }

            if (hasil.canceled) return;

            const aset = hasil.assets[0];
            if (!aset.base64) {
                Alert.alert('Gagal', 'Foto tidak bisa dibaca. Coba pilih foto lain.');
                return;
            }
            if (aset.base64.length > BATAS_FOTO) {
                Alert.alert('Foto terlalu besar', 'Pilih foto lain atau ambil ulang dengan kamera.');
                return;
            }

            const tipe = aset.mimeType ?? 'image/jpeg';
            setFoto(`data:${tipe};base64,${aset.base64}`);
        } catch (e) {
            console.error('Error memilih foto:', e);
            Alert.alert('Error', 'Gagal mengambil foto.');
        }
    };

    // Simpan titik ke database
    const simpan = async () => {
        if (!name.trim() || !location.trim()) {
            Alert.alert('Belum lengkap', 'Nama dan koordinat wajib diisi.');
            return;
        }
        if (!kategori || !tingkat) {
            Alert.alert('Belum lengkap', 'Pilih kategori dan tingkat keseriusan.');
            return;
        }

        try {
            setSaving(true);
            const sekarang = Date.now();

            // 1. Simpan data titik (tanpa isi foto, supaya peta tetap ringan)
            const titikBaru = push(ref(rtdb, 'points/'), {
                // field lama (tetap ada supaya layar lain tidak rusak)
                name: name.trim(),
                description: description.trim(),
                coordinates: location.trim(),
                accuration: accuration,
                // field baru
                kategori: kategori,
                tingkat: tingkat,
                status: status,
                adaFoto: foto !== null,
                unitId: profile?.unitId ?? null,
                dibuatOleh: user?.uid ?? null,
                namaPembuat: profile?.nama ?? null,
                tanggalDibuat: sekarang,
                riwayat: [
                    {
                        status: status,
                        catatan: 'Titik dibuat',
                        tanggal: sekarang,
                    },
                ],
            });
            await titikBaru;

            // 2. Simpan foto di node terpisah: fotos/{idTitik}
            if (foto && titikBaru.key) {
                await set(ref(rtdb, `fotos/${titikBaru.key}`), { data: foto });
            }

            createOneButtonAlert();
            // kosongkan form
            setName('');
            setDescription('');
            setLocation('');
            setAccuration('');
            setKategori('');
            setTingkat('');
            setStatus('belum');
            setFoto(null);
        } catch (e) {
            console.error('Error adding document: ', e);
            Alert.alert('Error', 'Gagal menyimpan data');
        } finally {
            setSaving(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <Stack.Screen
                options={{
                    title: 'Tambah Laporan',
                    headerStyle: { backgroundColor: WARNA.utamaGelap },
                    headerTintColor: '#FFFFFF',
                    headerTitleStyle: { fontWeight: '700' },
                    headerShadowVisible: false,
                }}
            />

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                {/* Informasi masalah */}
                <View style={styles.kartu}>
                    <Text style={styles.kartuJudul}>Informasi masalah</Text>

                    <Text style={styles.label}>Nama masalah / objek</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Contoh: TPS liar di dekat balai desa"
                        placeholderTextColor="#A0AAA4"
                        value={name}
                        onChangeText={setName}
                    />

                    <Text style={styles.label}>Deskripsi</Text>
                    <TextInput
                        editable
                        multiline
                        numberOfLines={4}
                        style={[styles.input, styles.inputBesar]}
                        placeholder="Jelaskan masalah atau kondisi yang ditemukan"
                        placeholderTextColor="#A0AAA4"
                        value={description}
                        onChangeText={setDescription}
                    />
                </View>

                {/* Klasifikasi */}
                <View style={styles.kartu}>
                    <Text style={styles.kartuJudul}>Klasifikasi</Text>

                    <Text style={styles.label}>Kategori</Text>
                    <View style={styles.chipRow}>
                        {KATEGORI.map((k) => {
                            const aktif = kategori === k;
                            return (
                                <TouchableOpacity
                                    key={k}
                                    onPress={() => setKategori(k)}
                                    style={[styles.chip, aktif && styles.chipAktif]}
                                    activeOpacity={0.7}
                                >
                                    <Text style={[styles.chipText, aktif && styles.chipTextAktif]}>{k}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <Text style={styles.label}>Tingkat keseriusan</Text>
                    <View style={styles.chipRow}>
                        {TINGKAT.map((t) => {
                            const aktif = tingkat === t.value;
                            return (
                                <TouchableOpacity
                                    key={t.value}
                                    onPress={() => setTingkat(t.value)}
                                    style={[
                                        styles.chip,
                                        { borderColor: t.warna },
                                        aktif && { backgroundColor: t.warna },
                                    ]}
                                    activeOpacity={0.7}
                                >
                                    {!aktif && <View style={[styles.titik, { backgroundColor: t.warna }]} />}
                                    <Text
                                        style={[
                                            styles.chipText,
                                            aktif && { color: t.teks, fontWeight: '700' },
                                        ]}
                                    >
                                        {t.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <Text style={styles.label}>Status penanganan</Text>
                    <View style={styles.chipRow}>
                        {STATUS.map((s) => {
                            const aktif = status === s.value;
                            return (
                                <TouchableOpacity
                                    key={s.value}
                                    onPress={() => setStatus(s.value)}
                                    style={[styles.chip, aktif && styles.chipAktif]}
                                    activeOpacity={0.7}
                                >
                                    <Text style={[styles.chipText, aktif && styles.chipTextAktif]}>{s.label}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>

                {/* Lokasi */}
                <View style={styles.kartu}>
                    <Text style={styles.kartuJudul}>Lokasi</Text>

                    <TouchableOpacity
                        style={[styles.tombolGps, loading && { opacity: 0.7 }]}
                        onPress={getCoordinates}
                        disabled={loading}
                        activeOpacity={0.8}
                    >
                        {loading ? (
                            <ActivityIndicator size="small" color={WARNA.utama} />
                        ) : (
                            <FontAwesome6
                                name="location-crosshairs"
                                size={16}
                                color={WARNA.utama}
                                iconStyle="solid"
                            />
                        )}
                        <Text style={styles.tombolGpsText}>
                            {loading ? 'Mencari lokasi...' : 'Gunakan lokasi saya'}
                        </Text>
                    </TouchableOpacity>

                    <Text style={styles.label}>Koordinat</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Contoh: -6.200000,106.816666"
                        placeholderTextColor="#A0AAA4"
                        value={location}
                        onChangeText={setLocation}
                    />

                    <Text style={styles.label}>Akurasi</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Contoh: 5 m"
                        placeholderTextColor="#A0AAA4"
                        value={accuration}
                        onChangeText={setAccuration}
                    />
                </View>

                {/* Foto */}
                <View style={styles.kartu}>
                    <Text style={styles.kartuJudul}>Foto</Text>

                    {foto ? (
                        <Image source={{ uri: foto }} style={styles.preview} />
                    ) : (
                        <View style={styles.previewKosong}>
                            <FontAwesome6 name="image" size={28} color="#B5C0BA" iconStyle="regular" />
                            <Text style={styles.previewKosongText}>Belum ada foto</Text>
                        </View>
                    )}

                    <View style={styles.fotoRow}>
                        <TouchableOpacity
                            style={[styles.fotoTombol, styles.fotoTombolUtama]}
                            onPress={() => pilihFoto('kamera')}
                            activeOpacity={0.8}
                        >
                            <FontAwesome6 name="camera" size={14} color={WARNA.utama} iconStyle="solid" />
                            <Text style={styles.fotoTombolText}>Kamera</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.fotoTombol, styles.fotoTombolUtama]}
                            onPress={() => pilihFoto('galeri')}
                            activeOpacity={0.8}
                        >
                            <FontAwesome6 name="image" size={14} color={WARNA.utama} iconStyle="solid" />
                            <Text style={styles.fotoTombolText}>Galeri</Text>
                        </TouchableOpacity>

                        {foto && (
                            <TouchableOpacity
                                style={[styles.fotoTombol, styles.fotoTombolHapus]}
                                onPress={() => setFoto(null)}
                                activeOpacity={0.8}
                            >
                                <FontAwesome6 name="trash" size={14} color={WARNA.bahaya} iconStyle="solid" />
                                <Text style={[styles.fotoTombolText, { color: WARNA.bahaya }]}>Hapus</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </ScrollView>

            {/* Tombol simpan selalu terlihat di bawah */}
            <View style={styles.bawah}>
                <TouchableOpacity
                    style={[styles.tombolSimpan, saving && { opacity: 0.7 }]}
                    onPress={simpan}
                    disabled={saving}
                    activeOpacity={0.85}
                >
                    {saving ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                        <>
                            <FontAwesome6 name="floppy-disk" size={16} color="#FFFFFF" iconStyle="solid" />
                            <Text style={styles.tombolSimpanText}>Simpan laporan</Text>
                        </>
                    )}
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: WARNA.latar },
    scrollContent: { padding: 16, paddingBottom: 24 },

    kartu: {
        backgroundColor: WARNA.kartu,
        borderRadius: RADIUS.m,
        borderWidth: 1,
        borderColor: WARNA.garis,
        padding: 16,
        marginBottom: 14,
    },
    kartuJudul: {
        fontSize: 16,
        fontWeight: '700',
        color: WARNA.utamaGelap,
        marginBottom: 4,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
        color: WARNA.teksSedang,
        marginTop: 14,
        marginBottom: 6,
    },

    input: {
        borderWidth: 1,
        borderColor: WARNA.garis,
        borderRadius: RADIUS.s,
        paddingHorizontal: 12,
        paddingVertical: 11,
        fontSize: 14,
        color: WARNA.teks,
        backgroundColor: '#FFFFFF',
    },
    inputBesar: {
        height: 100,
        textAlignVertical: 'top',
    },

    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderWidth: 1,
        borderColor: WARNA.garis,
        borderRadius: RADIUS.bulat,
        paddingHorizontal: 13,
        paddingVertical: 8,
        backgroundColor: '#FFFFFF',
    },
    chipAktif: {
        backgroundColor: WARNA.utama,
        borderColor: WARNA.utama,
    },
    chipText: { fontSize: 13, color: WARNA.teksSedang, fontWeight: '600' },
    chipTextAktif: { color: '#FFFFFF', fontWeight: '700' },
    titik: { width: 9, height: 9, borderRadius: 5 },

    tombolGps: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: WARNA.utamaMuda,
        borderRadius: RADIUS.s,
        paddingVertical: 12,
        marginTop: 10,
    },
    tombolGpsText: { color: WARNA.utama, fontSize: 14, fontWeight: '700' },

    preview: {
        height: 200,
        borderRadius: RADIUS.s,
        backgroundColor: '#EEEEEE',
        marginTop: 10,
    },
    previewKosong: {
        height: 120,
        borderRadius: RADIUS.s,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: WARNA.garis,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        marginTop: 10,
    },
    previewKosongText: { fontSize: 12, color: WARNA.teksRedup },
    fotoRow: { flexDirection: 'row', gap: JARAK.m / 2, marginTop: 12 },
    fotoTombol: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 10,
        borderRadius: RADIUS.s,
    },
    fotoTombolUtama: { backgroundColor: WARNA.utamaMuda },
    fotoTombolHapus: { backgroundColor: '#FBECEA' },
    fotoTombolText: { color: WARNA.utama, fontSize: 13, fontWeight: '700' },

    bawah: {
        padding: 16,
        paddingTop: 10,
        backgroundColor: WARNA.kartu,
        borderTopWidth: 1,
        borderTopColor: WARNA.garis,
    },
    tombolSimpan: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: WARNA.utama,
        borderRadius: RADIUS.m,
        paddingVertical: 14,
    },
    tombolSimpanText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});

export default App;
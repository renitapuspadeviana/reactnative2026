import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { get, ref, set, update } from 'firebase/database';
import { useEffect, useState } from 'react';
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
import { rtdb } from '@/lib/firebase';

const App = () => {
    const router = useRouter();
    const params = useLocalSearchParams();

    const getParam = (value: string | string[] | undefined) =>
        Array.isArray(value) ? value[0] ?? '' : value ?? '';

    const id = getParam(params.id);

    const [name, setName] = useState(getParam(params.name));
    const [description, setDescription] = useState(getParam(params.description));
    const [location, setLocation] = useState(getParam(params.coordinates));
    const [accuration, setAccuration] = useState(getParam(params.accuration));

    const [kategori, setKategori] = useState(getParam(params.kategori));
    const [tingkat, setTingkat] = useState(getParam(params.tingkat));
    const [status, setStatus] = useState(getParam(params.status));

    const [fotoLama, setFotoLama] = useState<string | null>(null);
    const [fotoBaru, setFotoBaru] = useState<string | null>(null);

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [loadingFoto, setLoadingFoto] = useState(true);

    // Mengambil foto lama
    useEffect(() => {
        const ambilFotoLama = async () => {
            if (!id) {
                setLoadingFoto(false);
                return;
            }

            try {
                const snapshot = await get(ref(rtdb, `fotos/${id}/data`));

                if (snapshot.exists()) {
                    setFotoLama(snapshot.val());
                }
            } catch (error) {
                console.error('Gagal mengambil foto:', error);
            } finally {
                setLoadingFoto(false);
            }
        };

        ambilFotoLama();
    }, [id]);

    // Kamera
    const ambilFoto = async () => {
        try {
            const permission = await ImagePicker.requestCameraPermissionsAsync();

            if (!permission.granted) {
                Alert.alert('Izin Ditolak', 'Aplikasi memerlukan izin kamera.');
                return;
            }

            const result = await ImagePicker.launchCameraAsync({
                allowsEditing: true,
                aspect: [4, 3],
                quality: 0.7,
                base64: true,
            });

            if (!result.canceled && result.assets[0]?.base64) {
                const asset = result.assets[0];

                setFotoBaru(
                    `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
                );
            }
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'Gagal mengambil foto.');
        }
    };

    // Galeri
    const pilihGaleri = async () => {
        try {
            const permission =
                await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (!permission.granted) {
                Alert.alert('Izin Ditolak', 'Aplikasi memerlukan izin galeri.');
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [4, 3],
                quality: 0.7,
                base64: true,
            });

            if (!result.canceled && result.assets[0]?.base64) {
                const asset = result.assets[0];

                setFotoBaru(
                    `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
                );
            }
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'Gagal memilih foto.');
        }
    };

    // GPS
    const getCoordinates = async () => {
        try {
            setLoading(true);

            const aktif = await Location.hasServicesEnabledAsync();

            if (!aktif) {
                if (Platform.OS === 'android') {
                    try {
                        await Location.enableNetworkProviderAsync();
                    } catch {
                        Alert.alert(
                            'GPS Nonaktif',
                            'Silakan aktifkan layanan lokasi perangkat.'
                        );
                        return;
                    }
                } else {
                    Alert.alert(
                        'GPS Nonaktif',
                        'Silakan aktifkan layanan lokasi perangkat.'
                    );
                    return;
                }
            }

            const { status: izin } =
                await Location.requestForegroundPermissionsAsync();

            if (izin !== 'granted') {
                Alert.alert('Izin Ditolak', 'Izin lokasi diperlukan.');
                return;
            }

            let posisi: Location.LocationObject | null = null;

            try {
                posisi = await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.Balanced,
                });
            } catch {
                posisi = await Location.getLastKnownPositionAsync({});
            }

            if (!posisi) {
                Alert.alert('Gagal', 'Lokasi saat ini tidak ditemukan.');
                return;
            }

            setLocation(`${posisi.coords.latitude},${posisi.coords.longitude}`);

            setAccuration(
                posisi.coords.accuracy != null
                    ? `${posisi.coords.accuracy.toFixed(1)} m`
                    : '-'
            );
        } catch (error: any) {
            Alert.alert(
                'Error Lokasi',
                error?.message || 'Gagal mengambil koordinat.'
            );
        } finally {
            setLoading(false);
        }
    };

    // Simpan perubahan
    const handleUpdate = async () => {
        if (!id) {
            Alert.alert('Error', 'ID lokasi tidak ditemukan.');
            return;
        }

        if (!name.trim() || !location.trim()) {
            Alert.alert('Data Belum Lengkap', 'Nama dan koordinat wajib diisi.');
            return;
        }

        if (!kategori || !tingkat || !status) {
            Alert.alert(
                'Data Belum Lengkap',
                'Kategori, tingkat keseriusan, dan status penanganan wajib dipilih.'
            );
            return;
        }

        const koordinat = location
            .split(',')
            .map((value) => Number(value.trim()));

        if (
            koordinat.length !== 2 ||
            !Number.isFinite(koordinat[0]) ||
            !Number.isFinite(koordinat[1]) ||
            koordinat[0] < -90 ||
            koordinat[0] > 90 ||
            koordinat[1] < -180 ||
            koordinat[1] > 180
        ) {
            Alert.alert(
                'Koordinat Tidak Valid',
                'Gunakan format latitude, longitude.'
            );
            return;
        }

        try {
            setSaving(true);

            await update(ref(rtdb, `points/${id}`), {
                name: name.trim(),
                description: description.trim(),
                coordinates: location.trim(),
                accuration: accuration.trim(),
                kategori,
                tingkat,
                status,
                adaFoto: fotoBaru ? true : !!fotoLama,
            });

            if (fotoBaru) {
                await set(ref(rtdb, `fotos/${id}/data`), fotoBaru);
            }

            Alert.alert('Berhasil', 'Data lokasi berhasil diperbarui.', [
                { text: 'OK', onPress: () => router.back() },
            ]);
        } catch (error) {
            console.error('Gagal memperbarui data:', error);
            Alert.alert('Error', 'Gagal memperbarui data lokasi.');
        } finally {
            setSaving(false);
        }
    };

    const fotoTampil = fotoBaru || fotoLama;

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <Stack.Screen
                options={{
                    title: 'Edit Laporan',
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
                        placeholder="Isikan nama objek"
                        placeholderTextColor="#A0AAA4"
                        value={name}
                        onChangeText={setName}
                    />

                    <Text style={styles.label}>Deskripsi</Text>
                    <TextInput
                        style={[styles.input, styles.inputBesar]}
                        placeholder="Isikan deskripsi objek"
                        placeholderTextColor="#A0AAA4"
                        multiline
                        numberOfLines={4}
                        value={description}
                        onChangeText={setDescription}
                    />
                </View>

                {/* Klasifikasi */}
                <View style={styles.kartu}>
                    <Text style={styles.kartuJudul}>Klasifikasi</Text>

                    <Text style={styles.label}>Kategori</Text>
                    <View style={styles.chipRow}>
                        {KATEGORI.map((item) => {
                            const aktif = kategori === item;
                            return (
                                <TouchableOpacity
                                    key={item}
                                    style={[styles.chip, aktif && styles.chipAktif]}
                                    onPress={() => setKategori(item)}
                                    activeOpacity={0.7}
                                >
                                    <Text style={[styles.chipText, aktif && styles.chipTextAktif]}>
                                        {item}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <Text style={styles.label}>Tingkat keseriusan</Text>
                    <View style={styles.chipRow}>
                        {TINGKAT.map((item) => {
                            const aktif = tingkat === item.value;
                            return (
                                <TouchableOpacity
                                    key={item.value}
                                    style={[
                                        styles.chip,
                                        { borderColor: item.warna },
                                        aktif && { backgroundColor: item.warna },
                                    ]}
                                    onPress={() => setTingkat(item.value)}
                                    activeOpacity={0.7}
                                >
                                    {!aktif && (
                                        <View style={[styles.titik, { backgroundColor: item.warna }]} />
                                    )}
                                    <Text
                                        style={[
                                            styles.chipText,
                                            aktif && { color: item.teks, fontWeight: '700' },
                                        ]}
                                    >
                                        {item.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <Text style={styles.label}>Status penanganan</Text>
                    <View style={styles.chipRow}>
                        {STATUS.map((item) => {
                            const aktif = status === item.value;
                            return (
                                <TouchableOpacity
                                    key={item.value}
                                    style={[styles.chip, aktif && styles.chipAktif]}
                                    onPress={() => setStatus(item.value)}
                                    activeOpacity={0.7}
                                >
                                    <Text style={[styles.chipText, aktif && styles.chipTextAktif]}>
                                        {item.label}
                                    </Text>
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
                            {loading ? 'Mencari lokasi...' : 'Ambil lokasi saat ini'}
                        </Text>
                    </TouchableOpacity>

                    <Text style={styles.label}>Koordinat</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Latitude, longitude"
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
                    <Text style={styles.kartuJudul}>Foto lokasi</Text>

                    {loadingFoto ? (
                        <ActivityIndicator color={WARNA.utama} style={{ marginVertical: 30 }} />
                    ) : fotoTampil ? (
                        <View style={styles.previewContainer}>
                            <Image
                                source={{ uri: fotoTampil }}
                                style={styles.previewImage}
                                resizeMode="cover"
                            />

                            {fotoBaru && (
                                <View style={styles.badgeFotoBaru}>
                                    <Text style={styles.badgeFotoBaruText}>Foto baru dipilih</Text>
                                </View>
                            )}
                        </View>
                    ) : (
                        <View style={styles.previewKosong}>
                            <FontAwesome6 name="image" size={28} color="#B5C0BA" iconStyle="regular" />
                            <Text style={styles.previewKosongText}>Belum ada foto lokasi</Text>
                        </View>
                    )}

                    <View style={styles.fotoRow}>
                        <TouchableOpacity
                            style={styles.fotoTombol}
                            onPress={ambilFoto}
                            activeOpacity={0.8}
                        >
                            <FontAwesome6 name="camera" size={14} color={WARNA.utama} iconStyle="solid" />
                            <Text style={styles.fotoTombolText}>Kamera</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.fotoTombol}
                            onPress={pilihGaleri}
                            activeOpacity={0.8}
                        >
                            <FontAwesome6 name="image" size={14} color={WARNA.utama} iconStyle="solid" />
                            <Text style={styles.fotoTombolText}>Galeri</Text>
                        </TouchableOpacity>
                    </View>

                    {fotoBaru && (
                        <TouchableOpacity
                            style={styles.batalFoto}
                            onPress={() => setFotoBaru(null)}
                        >
                            <Text style={styles.batalFotoText}>Batalkan foto baru</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </ScrollView>

            {/* Tombol simpan selalu terlihat di bawah */}
            <View style={styles.bawah}>
                <TouchableOpacity
                    style={[styles.tombolSimpan, (saving || loadingFoto) && { opacity: 0.6 }]}
                    onPress={handleUpdate}
                    disabled={saving || loadingFoto}
                    activeOpacity={0.85}
                >
                    {saving ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                        <>
                            <FontAwesome6 name="floppy-disk" size={16} color="#FFFFFF" iconStyle="solid" />
                            <Text style={styles.tombolSimpanText}>Simpan perubahan</Text>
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

    previewContainer: { position: 'relative', marginTop: 10 },
    previewImage: {
        width: '100%',
        height: 210,
        borderRadius: RADIUS.s,
        backgroundColor: '#EEEEEE',
    },
    badgeFotoBaru: {
        position: 'absolute',
        top: 10,
        left: 10,
        backgroundColor: WARNA.utama,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
    },
    badgeFotoBaruText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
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
        backgroundColor: WARNA.utamaMuda,
    },
    fotoTombolText: { color: WARNA.utama, fontSize: 13, fontWeight: '700' },
    batalFoto: { alignSelf: 'center', padding: 10, marginTop: 4 },
    batalFotoText: { color: WARNA.bahaya, fontSize: 13, fontWeight: '600' },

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
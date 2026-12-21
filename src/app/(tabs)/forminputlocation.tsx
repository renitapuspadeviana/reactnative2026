import { KATEGORI, STATUS, TINGKAT } from "@/constants/opsi";
import { useAuth } from "@/context/AuthContext";
import { rtdb } from "@/lib/firebase";
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Stack } from 'expo-router';
import { push, ref, set } from "firebase/database";
import { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Button,
    Image,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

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
            console.error("Error adding document: ", e);
            Alert.alert("Error", "Gagal menyimpan data");
        } finally {
            setSaving(false);
        }
    };


    return (
        <SafeAreaProvider style={{ flex: 1, backgroundColor: 'white' }}>
            <SafeAreaView style={{ flex: 1 }}>
                <Stack.Screen options={{ title: 'Form Input Location' }} />
                <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
                    <Text style={styles.inputTitle}>Nama</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Isikan nama masalah / objek"
                        value={name}
                        onChangeText={setName}
                    />

                    <Text style={styles.inputTitle}>Kategori</Text>
                    <View style={styles.chipRow}>
                        {KATEGORI.map((k) => {
                            const aktif = kategori === k;
                            return (
                                <TouchableOpacity
                                    key={k}
                                    onPress={() => setKategori(k)}
                                    style={[styles.chip, aktif && styles.chipAktif]}
                                >
                                    <Text style={[styles.chipText, aktif && styles.chipTextAktif]}>{k}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <Text style={styles.inputTitle}>Tingkat keseriusan</Text>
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
                                >
                                    <Text style={[styles.chipText, aktif && { color: t.teks, fontWeight: '700' }]}>
                                        {t.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <Text style={styles.inputTitle}>Status penanganan</Text>
                    <View style={styles.chipRow}>
                        {STATUS.map((s) => {
                            const aktif = status === s.value;
                            return (
                                <TouchableOpacity
                                    key={s.value}
                                    onPress={() => setStatus(s.value)}
                                    style={[styles.chip, aktif && styles.chipAktif]}
                                >
                                    <Text style={[styles.chipText, aktif && styles.chipTextAktif]}>{s.label}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <Text style={styles.inputTitle}>Deskripsi</Text>
                    <TextInput
                        editable
                        multiline
                        numberOfLines={4}
                        style={styles.textInput}
                        placeholder="Jelaskan masalah atau kondisi yang ditemukan"
                        value={description}
                        onChangeText={setDescription}
                    />

                    <Text style={styles.inputTitle}>Foto</Text>
                    {foto && <Image source={{ uri: foto }} style={styles.preview} />}
                    <View style={styles.fotoRow}>
                        <View style={styles.fotoTombol}>
                            <Button title="Kamera" onPress={() => pilihFoto('kamera')} />
                        </View>
                        <View style={styles.fotoTombol}>
                            <Button title="Galeri" onPress={() => pilihFoto('galeri')} />
                        </View>
                        {foto && (
                            <View style={styles.fotoTombol}>
                                <Button title="Hapus" color="#B3261E" onPress={() => setFoto(null)} />
                            </View>
                        )}
                    </View>

                    <Text style={styles.inputTitle}>Koordinat</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Isikan koordinat (contoh: -6.200000,106.816666)"
                        value={location}
                        onChangeText={setLocation}
                    />
                    <Text style={styles.inputTitle}>Accuration</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Isikan accuration (contoh: 5 meter)"
                        value={accuration}
                        onChangeText={setAccuration}
                    />
                    <View style={styles.button}>
                        {loading ? (
                            <ActivityIndicator size="small" color="#007AFF" style={styles.loader} />
                        ) : (
                            <Button
                                title="Get Current Location"
                                onPress={getCoordinates}
                                disabled={loading}
                            />
                        )}
                    </View>
                    <View style={styles.button}>
                        {saving ? (
                            <ActivityIndicator size="small" color="#007AFF" style={styles.loader} />
                        ) : (
                            <Button title="Save" onPress={simpan} />
                        )}
                    </View>
                </ScrollView>
            </SafeAreaView>
        </SafeAreaProvider>
    );
};


const styles = StyleSheet.create({
    scrollContent: {
        paddingBottom: 24,
    },
    input: {
        height: 40,
        margin: 12,
        borderWidth: 1,
        padding: 10,
        borderRadius: 5,
    },
    textInput: {
        padding: 10,
        borderWidth: 1,
        margin: 12,
        borderRadius: 5,
        height: 100,
        textAlignVertical: "top",
    },
    inputTitle: {
        marginLeft: 12,
        marginTop: 12,
        fontSize: 16,
        fontWeight: '600',
    },
    button: {
        margin: 12,
    },
    loader: {
        paddingVertical: 8,
    },
    chipRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginHorizontal: 8,
        marginTop: 8,
    },
    chip: {
        borderWidth: 1,
        borderColor: '#999',
        borderRadius: 16,
        paddingHorizontal: 12,
        paddingVertical: 6,
        margin: 4,
        backgroundColor: '#fff',
    },
    chipAktif: {
        backgroundColor: '#0F5C4D',
        borderColor: '#0F5C4D',
    },
    chipText: {
        fontSize: 14,
        color: '#222',
    },
    chipTextAktif: {
        color: '#fff',
        fontWeight: '700',
    },
    preview: {
        height: 200,
        marginHorizontal: 12,
        marginTop: 8,
        borderRadius: 8,
        backgroundColor: '#eee',
    },
    fotoRow: {
        flexDirection: 'row',
        marginHorizontal: 8,
        marginTop: 8,
    },
    fotoTombol: {
        marginHorizontal: 4,
    },
});


export default App;
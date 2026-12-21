
import { rtdb } from '@/lib/firebase';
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

import {
    SafeAreaProvider,
    SafeAreaView,
} from 'react-native-safe-area-context';

import { KATEGORI, STATUS, TINGKAT } from '@/constants/opsi';

const App = () => {
    const router = useRouter();
    const params = useLocalSearchParams();

    const getParam = (value: string | string[] | undefined) =>
        Array.isArray(value) ? value[0] ?? '' : value ?? '';

    const id = getParam(params.id);

    const [name, setName] = useState(getParam(params.name));
    const [description, setDescription] = useState(
        getParam(params.description)
    );
    const [location, setLocation] = useState(
        getParam(params.coordinates)
    );
    const [accuration, setAccuration] = useState(
        getParam(params.accuration)
    );

    const [kategori, setKategori] = useState(
        getParam(params.kategori)
    );
    const [tingkat, setTingkat] = useState(
        getParam(params.tingkat)
    );
    const [status, setStatus] = useState(
        getParam(params.status)
    );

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
            const permission =
                await ImagePicker.requestCameraPermissionsAsync();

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

            setLocation(
                `${posisi.coords.latitude},${posisi.coords.longitude}`
            );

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
            Alert.alert(
                'Data Belum Lengkap',
                'Nama dan koordinat wajib diisi.'
            );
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

            Alert.alert(
                'Berhasil',
                'Data lokasi berhasil diperbarui.',
                [{ text: 'OK', onPress: () => router.back() }]
            );
        } catch (error) {
            console.error('Gagal memperbarui data:', error);
            Alert.alert('Error', 'Gagal memperbarui data lokasi.');
        } finally {
            setSaving(false);
        }
    };

    const fotoTampil = fotoBaru || fotoLama;

    return (
        <SafeAreaProvider style={styles.container}>
            <SafeAreaView style={styles.safeArea}>
                <Stack.Screen options={{ title: 'Edit Data Lokasi' }} />

                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <Text style={styles.heading}>Edit Informasi Lokasi</Text>

                    <Text style={styles.inputTitle}>Nama Lokasi</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Isikan nama objek"
                        value={name}
                        onChangeText={setName}
                    />

                    <Text style={styles.inputTitle}>Deskripsi</Text>
                    <TextInput
                        style={styles.textInput}
                        placeholder="Isikan deskripsi objek"
                        multiline
                        numberOfLines={4}
                        value={description}
                        onChangeText={setDescription}
                    />

                    <Text style={styles.inputTitle}>Kategori</Text>
                    <View style={styles.optionContainer}>
                        {KATEGORI.map((item) => (
                            <TouchableOpacity
                                key={item}
                                style={[
                                    styles.categoryOption,
                                    kategori === item && styles.categorySelected,
                                ]}
                                onPress={() => setKategori(item)}
                            >
                                <Text
                                    style={[
                                        styles.categoryText,
                                        kategori === item && styles.selectedText,
                                    ]}
                                >
                                    {item}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Text style={styles.inputTitle}>
                        Tingkat Keseriusan
                    </Text>
                    <View style={styles.optionContainer}>
                        {TINGKAT.map((item) => (
                            <TouchableOpacity
                                key={item.value}
                                style={[
                                    styles.levelOption,
                                    { borderColor: item.warna },
                                    tingkat === item.value && {
                                        backgroundColor: item.warna,
                                    },
                                ]}
                                onPress={() => setTingkat(item.value)}
                            >
                                <View
                                    style={[
                                        styles.colorDot,
                                        { backgroundColor: item.warna },
                                    ]}
                                />
                                <Text
                                    style={[
                                        styles.optionText,
                                        tingkat === item.value && {
                                            color: item.teks,
                                            fontWeight: 'bold',
                                        },
                                    ]}
                                >
                                    {item.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Text style={styles.inputTitle}>
                        Status Penanganan
                    </Text>
                    <View style={styles.optionContainer}>
                        {STATUS.map((item) => (
                            <TouchableOpacity
                                key={item.value}
                                style={[
                                    styles.statusOption,
                                    status === item.value && styles.statusSelected,
                                ]}
                                onPress={() => setStatus(item.value)}
                            >
                                <Text
                                    style={[
                                        styles.statusText,
                                        status === item.value && styles.selectedText,
                                    ]}
                                >
                                    {item.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Text style={styles.inputTitle}>Koordinat</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Latitude, longitude"
                        value={location}
                        onChangeText={setLocation}
                    />

                    <Text style={styles.inputTitle}>Akurasi</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Contoh: 5 meter"
                        value={accuration}
                        onChangeText={setAccuration}
                    />

                    <TouchableOpacity
                        style={styles.locationButton}
                        onPress={getCoordinates}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Text style={styles.buttonText}>
                                Ambil Lokasi Saat Ini
                            </Text>
                        )}
                    </TouchableOpacity>

                    <View style={styles.divider} />

                    <Text style={styles.inputTitle}>Foto Lokasi</Text>

                    {loadingFoto ? (
                        <ActivityIndicator
                            color="#0275D8"
                            style={{ margin: 25 }}
                        />
                    ) : fotoTampil ? (
                        <View style={styles.previewContainer}>
                            <Image
                                source={{ uri: fotoTampil }}
                                style={styles.previewImage}
                                resizeMode="cover"
                            />

                            {fotoBaru && (
                                <View style={styles.newPhotoBadge}>
                                    <Text style={styles.newPhotoText}>
                                        Foto baru dipilih
                                    </Text>
                                </View>
                            )}
                        </View>
                    ) : (
                        <View style={styles.emptyPhoto}>
                            <Text style={styles.emptyPhotoIcon}>▧</Text>
                            <Text style={styles.emptyPhotoText}>
                                Belum ada foto lokasi
                            </Text>
                        </View>
                    )}

                    <View style={styles.photoButtons}>
                        <TouchableOpacity
                            style={styles.photoButton}
                            onPress={ambilFoto}
                        >
                            <Text style={styles.photoButtonText}>
                                📷 Kamera
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.photoButton}
                            onPress={pilihGaleri}
                        >
                            <Text style={styles.photoButtonText}>
                                ▧ Galeri
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {fotoBaru && (
                        <TouchableOpacity
                            style={styles.cancelPhotoButton}
                            onPress={() => setFotoBaru(null)}
                        >
                            <Text style={styles.cancelPhotoText}>
                                Batalkan foto baru
                            </Text>
                        </TouchableOpacity>
                    )}

                    <TouchableOpacity
                        style={[
                            styles.saveButton,
                            saving && styles.disabledButton,
                        ]}
                        onPress={handleUpdate}
                        disabled={saving || loadingFoto}
                    >
                        {saving ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Text style={styles.buttonText}>
                                Simpan Perubahan
                            </Text>
                        )}
                    </TouchableOpacity>
                </ScrollView>
            </SafeAreaView>
        </SafeAreaProvider>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    safeArea: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 35,
    },
    heading: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#222222',
        marginBottom: 12,
    },
    inputTitle: {
        marginTop: 16,
        marginBottom: 7,
        fontSize: 15,
        fontWeight: '600',
        color: '#333333',
    },
    input: {
        minHeight: 46,
        borderWidth: 1,
        borderColor: '#D5D5D5',
        paddingHorizontal: 12,
        borderRadius: 8,
        color: '#222222',
        backgroundColor: '#FFFFFF',
    },
    textInput: {
        padding: 12,
        borderWidth: 1,
        borderColor: '#D5D5D5',
        borderRadius: 8,
        minHeight: 100,
        textAlignVertical: 'top',
        color: '#222222',
    },
    optionContainer: {
        gap: 9,
        marginTop: 4,
    },
    categoryOption: {
        borderWidth: 1,
        borderColor: '#D5D5D5',
        padding: 12,
        borderRadius: 8,
    },
    categorySelected: {
        backgroundColor: '#0275D8',
        borderColor: '#0275D8',
    },
    categoryText: {
        color: '#444444',
        fontSize: 14,
    },
    selectedText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
    },
    levelOption: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        padding: 12,
        borderRadius: 8,
        gap: 10,
    },
    colorDot: {
        width: 15,
        height: 15,
        borderRadius: 8,
    },
    optionText: {
        color: '#333333',
        fontSize: 14,
    },
    statusOption: {
        borderWidth: 1,
        borderColor: '#D5D5D5',
        padding: 12,
        borderRadius: 8,
    },
    statusSelected: {
        backgroundColor: '#0275D8',
        borderColor: '#0275D8',
    },
    statusText: {
        color: '#444444',
        fontSize: 14,
    },
    locationButton: {
        backgroundColor: '#0275D8',
        padding: 13,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 14,
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: 'bold',
    },
    divider: {
        height: 1,
        backgroundColor: '#EEEEEE',
        marginVertical: 22,
    },
    previewContainer: {
        position: 'relative',
        marginTop: 10,
    },
    previewImage: {
        width: '100%',
        height: 210,
        borderRadius: 10,
        backgroundColor: '#EEEEEE',
    },
    newPhotoBadge: {
        position: 'absolute',
        top: 10,
        left: 10,
        backgroundColor: '#0275D8',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
    },
    newPhotoText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: 'bold',
    },
    emptyPhoto: {
        height: 140,
        marginTop: 10,
        borderRadius: 10,
        backgroundColor: '#F3F3F3',
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyPhotoIcon: {
        fontSize: 35,
        color: '#AAAAAA',
    },
    emptyPhotoText: {
        marginTop: 8,
        color: '#888888',
        fontSize: 13,
    },
    photoButtons: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 12,
    },
    photoButton: {
        flex: 1,
        backgroundColor: '#E8F3FF',
        padding: 13,
        borderRadius: 8,
        alignItems: 'center',
    },
    photoButtonText: {
        color: '#0275D8',
        fontSize: 14,
        fontWeight: 'bold',
    },
    cancelPhotoButton: {
        alignSelf: 'center',
        padding: 10,
        marginTop: 5,
    },
    cancelPhotoText: {
        color: '#D9534F',
        fontSize: 13,
        fontWeight: '600',
    },
    saveButton: {
        backgroundColor: '#0275D8',
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 25,
    },
    disabledButton: {
        opacity: 0.6,
    },
});

export default App;

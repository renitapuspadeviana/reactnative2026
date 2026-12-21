import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import { router, useLocalSearchParams } from 'expo-router';
import { onValue, ref } from 'firebase/database';
import { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { STATUS, TINGKAT } from '@/constants/opsi';
import { BAYANGAN, JARAK, RADIUS, WARNA } from '@/constants/tema';
import { rtdb } from '@/lib/firebase';

interface MarkerData {
    id: string;
    name: string;
    description: string;
    latitude: number;
    longitude: number;
    kategori: string;
    tingkat: string;
    status: string;
    accuration: string;
    unitId: string;
    namaPembuat: string;
    tanggalDibuat: number | null;
}

const WARNA_CADANGAN = '#9E9E9E';

const CHIP_STATUS: Record<string, { bg: string; teks: string }> = {
    belum: { bg: '#EEF1EF', teks: '#526159' },
    proses: { bg: '#FBF1D9', teks: '#8A5F08' },
    selesai: { bg: '#DDF1E7', teks: '#1B6B47' },
};

const NAMA_BULAN = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function formatTanggal(waktu: number | null) {
    if (!waktu) return '-';
    const d = new Date(waktu);
    return `${d.getDate()} ${NAMA_BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

function infoTingkat(tingkat: string) {
    const t = TINGKAT.find((x) => x.value === tingkat);

    return {
        warna: t ? t.warna : WARNA_CADANGAN,
        teks: t ? t.teks : '#FFFFFF',
        label: t ? t.label : 'Belum dinilai',
    };
}

function labelStatus(status: string) {
    const s = STATUS.find((x) => x.value === status);
    return s ? s.label : 'Tidak diketahui';
}

export default function MapScreen() {
    const mapRef = useRef<MapView>(null);

    const params = useLocalSearchParams<{
        pointId?: string;
        latitude?: string;
        longitude?: string;
    }>();

    const [markers, setMarkers] = useState<MarkerData[]>([]);
    const [fotos, setFotos] = useState<Record<string, string>>({});
    const [selectedMarker, setSelectedMarker] =
        useState<MarkerData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const pointsRef = ref(rtdb, 'points/');

        const unsubscribe = onValue(
            pointsRef,
            (snapshot) => {
                const data = snapshot.val();

                if (!data) {
                    setMarkers([]);
                    setSelectedMarker(null);
                    setLoading(false);
                    return;
                }

                const parsedMarkers: MarkerData[] = Object.keys(data)
                    .map((key): MarkerData | null => {
                        const point = data[key];

                        if (
                            typeof point.coordinates !== 'string' ||
                            !point.coordinates.trim()
                        ) {
                            return null;
                        }

                        const koordinat = point.coordinates
                            .split(',')
                            .map((value: string) => Number(value.trim()));

                        if (koordinat.length !== 2) return null;

                        const [latitude, longitude] = koordinat;

                        if (
                            !Number.isFinite(latitude) ||
                            !Number.isFinite(longitude) ||
                            latitude < -90 ||
                            latitude > 90 ||
                            longitude < -180 ||
                            longitude > 180
                        ) {
                            return null;
                        }

                        return {
                            id: key,
                            name: point.name || 'Lokasi tanpa nama',
                            description: point.description || 'Tidak ada deskripsi',
                            latitude,
                            longitude,
                            kategori: point.kategori || '-',
                            tingkat: point.tingkat || '',
                            status: point.status || '',
                            accuration: point.accuration || '-',
                            unitId: point.unitId || '',
                            namaPembuat: point.namaPembuat || '',
                            tanggalDibuat:
                                typeof point.tanggalDibuat === 'number'
                                    ? point.tanggalDibuat
                                    : null,
                        };
                    })
                    .filter((marker): marker is MarkerData => marker !== null);

                setMarkers(parsedMarkers);
                setLoading(false);
            },
            (error) => {
                console.error('Gagal mengambil data lokasi:', error);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, []);

    useEffect(() => {
        const fotosRef = ref(rtdb, 'fotos/');

        const unsubscribe = onValue(
            fotosRef,
            (snapshot) => {
                const data = snapshot.val();

                if (!data) {
                    setFotos({});
                    return;
                }

                const hasilFoto: Record<string, string> = {};

                Object.keys(data).forEach((key) => {
                    if (data[key]?.data) {
                        hasilFoto[key] = data[key].data;
                    }
                });

                setFotos(hasilFoto);
            },
            (error) => {
                console.error('Gagal mengambil foto:', error);
            }
        );

        return () => unsubscribe();
    }, []);

    useEffect(() => {
        const latitude = Number(params.latitude);
        const longitude = Number(params.longitude);

        if (
            !params.pointId ||
            !params.latitude ||
            !params.longitude ||
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude)
        ) {
            return;
        }

        mapRef.current?.animateToRegion(
            {
                latitude,
                longitude,
                latitudeDelta: 0.002,
                longitudeDelta: 0.002,
            },
            1000
        );

        const marker = markers.find(
            (item) => item.id === params.pointId
        );

        setSelectedMarker(marker || null);
    }, [
        params.pointId,
        params.latitude,
        params.longitude,
        markers,
    ]);

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={WARNA.utama} />
                <Text style={styles.loadingText}>Memuat data peta...</Text>
            </View>
        );
    }

    const fotoTerpilih = selectedMarker
        ? fotos[selectedMarker.id]
        : null;

    const infoTerpilih = selectedMarker
        ? infoTingkat(selectedMarker.tingkat)
        : null;

    const chipStatus = selectedMarker
        ? CHIP_STATUS[selectedMarker.status] || CHIP_STATUS.belum
        : CHIP_STATUS.belum;

    const bukaEdit = () => {
        if (!selectedMarker) return;
        router.push({
            pathname: '/formeditlocation',
            params: {
                id: selectedMarker.id,
                name: selectedMarker.name,
                description: selectedMarker.description,
                coordinates: `${selectedMarker.latitude},${selectedMarker.longitude}`,
                accuration: selectedMarker.accuration,
                kategori: selectedMarker.kategori,
                tingkat: selectedMarker.tingkat,
                status: selectedMarker.status,
            },
        });
    };

    return (
        <View style={styles.container}>
            <MapView
                ref={mapRef}
                style={styles.map}
                initialRegion={{
                    latitude: -7.779083172,
                    longitude: 110.404367670,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                }}
                zoomControlEnabled
            >
                {markers.map((marker) => {
                    const info = infoTingkat(marker.tingkat);
                    const selesai = marker.status === 'selesai';
                    const terpilih = selectedMarker?.id === marker.id;

                    return (
                        <Marker
                            key={marker.id}
                            coordinate={{
                                latitude: marker.latitude,
                                longitude: marker.longitude,
                            }}
                            onPress={() => setSelectedMarker(marker)}
                        >
                            <View
                                style={[
                                    styles.pin,
                                    { backgroundColor: info.warna },
                                    selesai && styles.pinSelesai,
                                    terpilih && styles.pinTerpilih,
                                ]}
                            >
                                {selesai && (
                                    <Text style={styles.pinCentang}>✓</Text>
                                )}
                            </View>
                        </Marker>
                    );
                })}
            </MapView>

            {markers.length === 0 && (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>
                        Belum ada lokasi yang ditambahkan.
                    </Text>
                </View>
            )}

            {selectedMarker && infoTerpilih && (
                <View style={styles.panelContainer}>
                    {/* Garis warna tingkat keseriusan di tepi atas */}
                    <View
                        style={[
                            styles.panelStrip,
                            { backgroundColor: infoTerpilih.warna },
                        ]}
                    />

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        style={styles.panelScroll}
                        contentContainerStyle={styles.panelIsi}
                    >
                        {/* Judul + tombol tutup */}
                        <View style={styles.panelHeader}>
                            <Text style={styles.calloutTitle}>
                                {selectedMarker.name}
                            </Text>

                            <TouchableOpacity
                                onPress={() => setSelectedMarker(null)}
                                style={styles.closeButton}
                                activeOpacity={0.7}
                            >
                                <FontAwesome6
                                    name="xmark"
                                    size={15}
                                    color={WARNA.teksSedang}
                                    iconStyle="solid"
                                />
                            </TouchableOpacity>
                        </View>

                        {/* Chip: tingkat, status, kategori */}
                        <View style={styles.badgeRow}>
                            <View
                                style={[
                                    styles.badge,
                                    { backgroundColor: infoTerpilih.warna },
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.badgeText,
                                        { color: infoTerpilih.teks },
                                    ]}
                                >
                                    {infoTerpilih.label}
                                </Text>
                            </View>

                            <View
                                style={[
                                    styles.badge,
                                    { backgroundColor: chipStatus.bg },
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.badgeText,
                                        { color: chipStatus.teks },
                                    ]}
                                >
                                    {labelStatus(selectedMarker.status)}
                                </Text>
                            </View>

                            <View
                                style={[
                                    styles.badge,
                                    { backgroundColor: WARNA.utamaMuda },
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.badgeText,
                                        { color: WARNA.utama },
                                    ]}
                                >
                                    {selectedMarker.kategori}
                                </Text>
                            </View>
                        </View>

                        {/* Foto */}
                        {fotoTerpilih ? (
                            <Image
                                source={{ uri: fotoTerpilih }}
                                style={styles.foto}
                                resizeMode="cover"
                            />
                        ) : (
                            <View style={styles.fotoKosong}>
                                <FontAwesome6
                                    name="image"
                                    size={26}
                                    color="#B5C0BA"
                                    iconStyle="regular"
                                />
                                <Text style={styles.fotoKosongText}>
                                    Foto belum tersedia
                                </Text>
                            </View>
                        )}

                        {/* Deskripsi */}
                        <Text style={styles.sectionTitle}>Deskripsi</Text>
                        <Text style={styles.calloutDescription}>
                            {selectedMarker.description}
                        </Text>

                        {/* Rincian */}
                        <Text style={styles.sectionTitle}>Rincian</Text>
                        <View style={styles.rincian}>
                            <View style={styles.rincianBaris}>
                                <FontAwesome6
                                    name="user"
                                    size={13}
                                    color={WARNA.teksRedup}
                                    iconStyle="solid"
                                />
                                <Text style={styles.rincianLabel}>Pelapor</Text>
                                <Text style={styles.rincianNilai} numberOfLines={1}>
                                    {selectedMarker.namaPembuat || '-'}
                                    {selectedMarker.unitId
                                        ? ` · ${selectedMarker.unitId}`
                                        : ''}
                                </Text>
                            </View>

                            <View style={styles.rincianBaris}>
                                <FontAwesome6
                                    name="calendar-days"
                                    size={13}
                                    color={WARNA.teksRedup}
                                    iconStyle="solid"
                                />
                                <Text style={styles.rincianLabel}>Dilaporkan</Text>
                                <Text style={styles.rincianNilai}>
                                    {formatTanggal(selectedMarker.tanggalDibuat)}
                                </Text>
                            </View>

                            <View style={styles.rincianBaris}>
                                <FontAwesome6
                                    name="crosshairs"
                                    size={13}
                                    color={WARNA.teksRedup}
                                    iconStyle="solid"
                                />
                                <Text style={styles.rincianLabel}>Akurasi GPS</Text>
                                <Text style={styles.rincianNilai}>
                                    {selectedMarker.accuration}
                                </Text>
                            </View>

                            <View style={[styles.rincianBaris, { borderBottomWidth: 0 }]}>
                                <FontAwesome6
                                    name="location-dot"
                                    size={13}
                                    color={WARNA.teksRedup}
                                    iconStyle="solid"
                                />
                                <Text style={styles.rincianLabel}>Koordinat</Text>
                                <Text style={styles.rincianNilai}>
                                    {selectedMarker.latitude.toFixed(6)},{' '}
                                    {selectedMarker.longitude.toFixed(6)}
                                </Text>
                            </View>
                        </View>
                    </ScrollView>

                    {/* Tombol aksi selalu terlihat di bawah panel */}
                    <View style={styles.panelFooter}>
                        <TouchableOpacity
                            style={styles.tombolEdit}
                            onPress={bukaEdit}
                            activeOpacity={0.85}
                        >
                            <FontAwesome6
                                name="pen"
                                size={14}
                                color="#FFFFFF"
                                iconStyle="solid"
                            />
                            <Text style={styles.tombolEditText}>Edit laporan</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            {/* Tombol + disembunyikan saat panel detail terbuka */}
            {!selectedMarker && (
                <TouchableOpacity
                    style={styles.fab}
                    onPress={() => router.push('/forminputlocation')}
                    activeOpacity={0.8}
                >
                    <Text style={styles.fabText}>+</Text>
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    map: { width: '100%', height: '100%' },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: WARNA.latar,
    },
    loadingText: { marginTop: JARAK.m, fontSize: 14, color: WARNA.teksSedang },

    pin: {
        width: 28,
        height: 28,
        borderRadius: 14,
        borderWidth: 3,
        borderColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 4,
    },
    pinSelesai: { opacity: 0.5 },
    pinTerpilih: { borderColor: WARNA.utamaGelap, borderWidth: 4 },
    pinCentang: { color: '#FFFFFF', fontSize: 14, fontWeight: 'bold' },

    panelContainer: {
        position: 'absolute',
        bottom: 16,
        alignSelf: 'center',
        width: '92%',
        maxHeight: '72%',
        backgroundColor: WARNA.kartu,
        borderRadius: RADIUS.l,
        overflow: 'hidden',
        zIndex: 10,
        ...BAYANGAN,
        elevation: 8,
    },
    panelStrip: { height: 6 },
    panelScroll: { flexGrow: 0 },
    panelIsi: { padding: JARAK.l, paddingBottom: JARAK.m },
    panelHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: JARAK.s,
    },
    calloutTitle: {
        flex: 1,
        fontSize: 19,
        fontWeight: '700',
        color: WARNA.utamaGelap,
        marginRight: JARAK.s,
    },
    closeButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: WARNA.latar,
        justifyContent: 'center',
        alignItems: 'center',
    },

    badgeRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: JARAK.s,
        marginBottom: JARAK.m,
    },
    badge: {
        borderRadius: RADIUS.bulat,
        paddingHorizontal: 12,
        paddingVertical: 5,
    },
    badgeText: { fontSize: 12, fontWeight: '700' },

    foto: {
        width: '100%',
        height: 180,
        borderRadius: RADIUS.m,
        backgroundColor: WARNA.garis,
        marginBottom: JARAK.s,
    },
    fotoKosong: {
        width: '100%',
        height: 96,
        borderRadius: RADIUS.m,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: WARNA.garis,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 6,
        marginBottom: JARAK.s,
    },
    fotoKosongText: { fontSize: 12, color: WARNA.teksRedup },

    sectionTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: WARNA.utamaGelap,
        marginTop: JARAK.m,
        marginBottom: 6,
    },
    calloutDescription: { fontSize: 14, color: WARNA.teks, lineHeight: 21 },

    rincian: {
        backgroundColor: WARNA.latar,
        borderRadius: RADIUS.m,
        paddingHorizontal: 12,
    },
    rincianBaris: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: WARNA.garis,
    },
    rincianLabel: { fontSize: 12, color: WARNA.teksSedang, width: 82 },
    rincianNilai: {
        flex: 1,
        fontSize: 12,
        fontWeight: '600',
        color: WARNA.teks,
        textAlign: 'right',
    },

    panelFooter: {
        padding: JARAK.m,
        paddingTop: JARAK.s,
        borderTopWidth: 1,
        borderTopColor: WARNA.garis,
        backgroundColor: WARNA.kartu,
    },
    tombolEdit: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: WARNA.utama,
        borderRadius: RADIUS.m,
        paddingVertical: 13,
    },
    tombolEditText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },

    emptyContainer: {
        position: 'absolute',
        top: 20,
        alignSelf: 'center',
        backgroundColor: WARNA.kartu,
        paddingHorizontal: JARAK.l,
        paddingVertical: 10,
        borderRadius: RADIUS.m,
        ...BAYANGAN,
    },
    emptyText: { fontSize: 13, color: WARNA.teksSedang },

    fab: {
        position: 'absolute',
        width: 56,
        height: 56,
        left: 20,
        bottom: 30,
        backgroundColor: WARNA.utama,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 999,
        ...BAYANGAN,
        elevation: 15,
    },
    fabText: { color: '#FFFFFF', fontSize: 32, fontWeight: 'bold', lineHeight: 36 },
});
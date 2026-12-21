
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import { STATUS, TINGKAT } from '@/constants/opsi';
import { rtdb } from '@/lib/firebase';
import { router } from 'expo-router';
import { onValue, ref } from 'firebase/database';
import MapView, { Marker } from 'react-native-maps';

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
}

const WARNA_CADANGAN = '#9E9E9E';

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
                            description:
                                point.description || 'Tidak ada deskripsi',
                            latitude,
                            longitude,
                            kategori: point.kategori || '-',
                            tingkat: point.tingkat || '',
                            status: point.status || '',
                            accuration: point.accuration || '-',
                        };
                    })
                    .filter(
                        (marker): marker is MarkerData => marker !== null
                    );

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

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#0275D8" />
                <Text style={styles.loadingText}>
                    Memuat data peta...
                </Text>
            </View>
        );
    }

    const fotoTerpilih = selectedMarker
        ? fotos[selectedMarker.id]
        : null;

    const infoTerpilih = selectedMarker
        ? infoTingkat(selectedMarker.tingkat)
        : null;

    return (
        <View style={styles.container}>
            <MapView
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
                                    <Text style={styles.pinCentang}>
                                        ✓
                                    </Text>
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
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        style={styles.panelScroll}
                    >
                        <View style={styles.panelHeader}>
                            <Text style={styles.calloutTitle}>
                                {selectedMarker.name}
                            </Text>

                            <View style={styles.headerActions}>
                                <TouchableOpacity
                                    style={styles.editButton}
                                    activeOpacity={0.7}
                                    onPress={() => {
                                        router.push({
                                            pathname: '/formeditlocation',
                                            params: {
                                                id: selectedMarker.id,
                                                name: selectedMarker.name,
                                                description:
                                                    selectedMarker.description,
                                                coordinates:
                                                    `${selectedMarker.latitude},${selectedMarker.longitude}`,
                                                accuration:
                                                    selectedMarker.accuration,
                                                kategori:
                                                    selectedMarker.kategori,
                                                tingkat:
                                                    selectedMarker.tingkat,
                                                status:
                                                    selectedMarker.status,
                                            },
                                        });
                                    }}
                                >
                                    <Text style={styles.editButtonText}>
                                        ✎
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={() =>
                                        setSelectedMarker(null)
                                    }
                                    style={styles.closeButton}
                                    activeOpacity={0.7}
                                >
                                    <Text style={styles.closeButtonText}>
                                        ×
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        <View
                            style={[
                                styles.badge,
                                {
                                    backgroundColor:
                                        infoTerpilih.warna,
                                },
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

                        {fotoTerpilih ? (
                            <Image
                                source={{ uri: fotoTerpilih }}
                                style={styles.foto}
                                resizeMode="cover"
                            />
                        ) : (
                            <View style={styles.fotoKosong}>
                                <Text style={styles.fotoIcon}>▧</Text>
                                <Text style={styles.fotoKosongText}>
                                    Foto belum tersedia
                                </Text>
                            </View>
                        )}

                        <View style={styles.divider} />

                        <Text style={styles.calloutBaris}>
                            Kategori: {selectedMarker.kategori}
                        </Text>

                        <Text style={styles.calloutBaris}>
                            Status: {labelStatus(selectedMarker.status)}
                        </Text>

                        <Text style={styles.calloutBaris}>
                            Akurasi: {selectedMarker.accuration}
                        </Text>

                        <Text style={styles.descriptionTitle}>
                            Deskripsi
                        </Text>

                        <Text style={styles.calloutDescription}>
                            {selectedMarker.description}
                        </Text>

                        <View style={styles.divider} />

                        <Text style={styles.calloutCoordinate}>
                            {selectedMarker.latitude},{' '}
                            {selectedMarker.longitude}
                        </Text>
                    </ScrollView>
                </View>
            )}

            <TouchableOpacity
                style={styles.fab}
                onPress={() => router.push('/forminputlocation')}
                activeOpacity={0.8}
            >
                <Text style={styles.fabText}>+</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    map: {
        width: '100%',
        height: '100%',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
    },
    loadingText: {
        marginTop: 10,
        fontSize: 14,
        color: '#555555',
    },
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
    pinSelesai: {
        opacity: 0.5,
    },
    pinTerpilih: {
        borderColor: '#0275D8',
        borderWidth: 4,
    },
    pinCentang: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: 'bold',
    },
    panelContainer: {
        position: 'absolute',
        bottom: 100,
        alignSelf: 'center',
        width: '92%',
        maxHeight: '65%',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        elevation: 8,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
        overflow: 'hidden',
        zIndex: 10,
    },
    panelScroll: {
        padding: 15,
    },
    panelHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    editButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#E8F3FF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    editButtonText: {
        fontSize: 21,
        color: '#0275D8',
        fontWeight: 'bold',
    },
    closeButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#F0F0F0',
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 8,
    },
    closeButtonText: {
        fontSize: 25,
        color: '#555555',
        lineHeight: 29,
    },
    calloutTitle: {
        flex: 1,
        fontSize: 17,
        fontWeight: 'bold',
        color: '#222222',
    },
    badge: {
        alignSelf: 'flex-start',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 4,
        marginBottom: 10,
    },
    badgeText: {
        fontSize: 12,
        fontWeight: '700',
    },
    foto: {
        width: '100%',
        height: 170,
        borderRadius: 8,
        backgroundColor: '#EEEEEE',
    },
    fotoKosong: {
        width: '100%',
        height: 110,
        borderRadius: 8,
        backgroundColor: '#F3F3F3',
        justifyContent: 'center',
        alignItems: 'center',
    },
    fotoIcon: {
        fontSize: 30,
        color: '#AAAAAA',
    },
    fotoKosongText: {
        fontSize: 12,
        color: '#888888',
        marginTop: 6,
    },
    divider: {
        height: 1,
        backgroundColor: '#EEEEEE',
        marginVertical: 9,
    },
    calloutBaris: {
        fontSize: 13,
        color: '#444444',
        marginBottom: 5,
    },
    descriptionTitle: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#333333',
        marginTop: 7,
        marginBottom: 4,
    },
    calloutDescription: {
        fontSize: 13,
        color: '#666666',
        lineHeight: 19,
    },
    calloutCoordinate: {
        fontSize: 11,
        color: '#888888',
    },
    emptyContainer: {
        position: 'absolute',
        top: 20,
        alignSelf: 'center',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 10,
        elevation: 4,
    },
    emptyText: {
        fontSize: 13,
        color: '#555555',
    },
    fab: {
        position: 'absolute',
        width: 56,
        height: 56,
        left: 20,
        bottom: 90,
        backgroundColor: '#0275D8',
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 15,
        zIndex: 999,
    },
    fabText: {
        color: '#FFFFFF',
        fontSize: 32,
        fontWeight: 'bold',
        lineHeight: 36,
    },
});

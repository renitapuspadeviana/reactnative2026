import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import { useFocusEffect, useRouter } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { onValue, ref, remove } from 'firebase/database';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { JARAK, RADIUS, WARNA } from '@/constants/tema';
import { rtdb } from '@/lib/firebase';

type Laporan = {
    id: string;
    name?: string;
    description?: string;
    coordinates?: string;
    accuration?: string;
    kategori?: string;
    tingkat?: string;
    status?: string;
    unitId?: string;
};

const FILTER_TINGKAT = [
    { label: 'Semua', value: 'semua' },
    { label: 'Merah', value: 'merah' },
    { label: 'Kuning', value: 'kuning' },
    { label: 'Hijau', value: 'hijau' },
];

const FILTER_STATUS = [
    { label: 'Semua', value: 'semua' },
    { label: 'Belum', value: 'belum' },
    { label: 'Proses', value: 'proses' },
    { label: 'Selesai', value: 'selesai' },
];

const WARNA_TINGKAT: Record<string, string> = {
    merah: '#D94141',
    kuning: '#D99A18',
    hijau: '#25875B',
};

const LABEL_STATUS: Record<string, string> = {
    belum: 'Belum ditangani',
    proses: 'Sedang ditangani',
    selesai: 'Selesai ditangani',
};

const CHIP_STATUS: Record<string, { bg: string; teks: string }> = {
    belum: { bg: '#EEF1EF', teks: '#526159' },
    proses: { bg: '#FBF1D9', teks: '#8A5F08' },
    selesai: { bg: '#DDF1E7', teks: '#1B6B47' },
};

export default function LokasiScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const [laporan, setLaporan] = useState<Laporan[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('semua');
    const [filterStatus, setFilterStatus] = useState('semua');

    // Header hijau: teks status bar terang hanya saat layar ini aktif
    useFocusEffect(
        useCallback(() => {
            setStatusBarStyle('light');
            return () => setStatusBarStyle('dark');
        }, [])
    );

    useEffect(() => {
        const pointsRef = ref(rtdb, 'points');

        const unsubscribe = onValue(
            pointsRef,
            (snapshot) => {
                const data = snapshot.val();

                if (data) {
                    const hasil: Laporan[] = Object.entries(data).map(
                        ([id, item]) => ({
                            id,
                            ...(item as Omit<Laporan, 'id'>),
                        })
                    );

                    setLaporan(hasil);
                } else {
                    setLaporan([]);
                }

                setLoading(false);
                setRefreshing(false);
            },
            (error) => {
                console.error('Gagal mengambil laporan:', error);
                setLoading(false);
                setRefreshing(false);
            }
        );

        return unsubscribe;
    }, []);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        setTimeout(() => setRefreshing(false), 1000);
    }, []);

    const laporanTampil = useMemo(() => {
        return laporan.filter((item) => {
            const sesuaiFilter =
                filter === 'semua' || item.tingkat === filter;

            const sesuaiStatus =
                filterStatus === 'semua' || item.status === filterStatus;

            const kataKunci = search.toLowerCase();

            const sesuaiPencarian =
                (item.name || '').toLowerCase().includes(kataKunci) ||
                (item.kategori || '').toLowerCase().includes(kataKunci) ||
                (item.description || '').toLowerCase().includes(kataKunci) ||
                (item.unitId || '').toLowerCase().includes(kataKunci);

            return sesuaiFilter && sesuaiStatus && sesuaiPencarian;
        });
    }, [laporan, filter, filterStatus, search]);

    const handleEdit = (item: Laporan) => {
        router.push({
            pathname: '/formeditlocation',
            params: {
                id: item.id,
                name: item.name || '',
                description: item.description || '',
                coordinates: item.coordinates || '',
                accuration: item.accuration || '',
                kategori: item.kategori || '',
                tingkat: item.tingkat || '',
                status: item.status || '',
            },
        });
    };

    const handleViewLocation = (item: Laporan) => {
        const koordinat = (item.coordinates || '')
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
                'Laporan ini belum memiliki koordinat yang valid.'
            );
            return;
        }

        router.push({
            pathname: '/gmap',
            params: {
                pointId: item.id,
                latitude: String(koordinat[0]),
                longitude: String(koordinat[1]),
            },
        });
    };

    const handleDelete = (id: string) => {
        Alert.alert(
            'Hapus Laporan',
            'Apakah kamu yakin ingin menghapus laporan ini?',
            [
                { text: 'Batal', style: 'cancel' },
                {
                    text: 'Hapus',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await remove(ref(rtdb, `points/${id}`));
                        } catch (error) {
                            console.error('Gagal menghapus laporan:', error);
                            Alert.alert(
                                'Gagal',
                                'Laporan tidak berhasil dihapus.'
                            );
                        }
                    },
                },
            ]
        );
    };

    const renderItem = ({ item }: { item: Laporan }) => {
        const warna = WARNA_TINGKAT[item.tingkat || ''] || '#929B96';
        const chip = CHIP_STATUS[item.status || ''] || CHIP_STATUS.belum;

        return (
            <View style={styles.card}>
                <View style={[styles.indicator, { backgroundColor: warna }]} />

                <View style={styles.cardContent}>
                    <View style={styles.cardAtas}>
                        <View style={styles.kategoriChip}>
                            <Text style={styles.kategoriText}>
                                {item.kategori || 'Tanpa kategori'}
                            </Text>
                        </View>

                        <View style={[styles.levelBadge, { backgroundColor: warna }]}>
                            <Text style={styles.levelBadgeText}>
                                {(item.tingkat || 'belum ada').toUpperCase()}
                            </Text>
                        </View>
                    </View>

                    <Text style={styles.itemName}>
                        {item.name || 'Laporan tanpa nama'}
                    </Text>

                    <Text style={styles.description} numberOfLines={3}>
                        {item.description || 'Tidak ada deskripsi laporan.'}
                    </Text>

                    <View style={styles.infoContainer}>
                        <FontAwesome6 name="location-dot" size={13} color={WARNA.teksRedup} iconStyle="solid" />
                        <Text style={styles.infoText} numberOfLines={1}>
                            {item.coordinates || 'Koordinat belum tersedia'}
                        </Text>
                    </View>

                    <View style={styles.infoBaris}>
                        <View style={[styles.statusChip, { backgroundColor: chip.bg }]}>
                            <Text style={[styles.statusChipText, { color: chip.teks }]}>
                                {LABEL_STATUS[item.status || ''] || 'Status belum tersedia'}
                            </Text>
                        </View>

                        {item.unitId ? (
                            <Text style={styles.unitText}>Unit: {item.unitId}</Text>
                        ) : null}
                    </View>

                    <View style={styles.actionContainer}>
                        <TouchableOpacity
                            style={[styles.aksi, styles.aksiPeta]}
                            onPress={() => handleViewLocation(item)}
                            activeOpacity={0.7}
                        >
                            <FontAwesome6 name="map-location-dot" size={13} color={WARNA.utama} iconStyle="solid" />
                            <Text style={styles.aksiPetaText}>Peta</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.aksi, styles.aksiEdit]}
                            onPress={() => handleEdit(item)}
                            activeOpacity={0.7}
                        >
                            <FontAwesome6 name="pen" size={13} color={WARNA.utamaGelap} iconStyle="solid" />
                            <Text style={styles.aksiEditText}>Edit</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.aksi, styles.aksiHapus]}
                            onPress={() => handleDelete(item.id)}
                            activeOpacity={0.7}
                        >
                            <FontAwesome6 name="trash" size={13} color={WARNA.bahaya} iconStyle="solid" />
                            <Text style={styles.aksiHapusText}>Hapus</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        );
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={WARNA.utama} />
                <Text style={styles.loadingText}>Memuat laporan...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Header hijau dengan pencarian */}
            <View style={[styles.hero, { paddingTop: insets.top + 14 }]}>
                <View style={styles.heroBaris}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.headerTitle}>Data Laporan</Text>
                        <Text style={styles.headerSubtitle}>
                            Pemantauan masalah seluruh unit KKN
                        </Text>
                    </View>
                    <View style={styles.totalBox}>
                        <Text style={styles.totalAngka}>{laporan.length}</Text>
                        <Text style={styles.totalLabel}>laporan</Text>
                    </View>
                </View>

                <View style={styles.searchContainer}>
                    <FontAwesome6 name="magnifying-glass" size={15} color={WARNA.teksRedup} iconStyle="solid" />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Cari nama, kategori, atau unit..."
                        placeholderTextColor="#A0AAA4"
                        value={search}
                        onChangeText={setSearch}
                    />
                    {search.length > 0 && (
                        <TouchableOpacity onPress={() => setSearch('')}>
                            <FontAwesome6 name="xmark" size={16} color={WARNA.teksRedup} iconStyle="solid" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <FlatList
                data={laporanTampil}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={[WARNA.utama]}
                    />
                }
                ListHeaderComponent={
                    <View>
                        <Text style={styles.filterTitle}>Tingkat permasalahan</Text>
                        <View style={styles.filterContainer}>
                            {FILTER_TINGKAT.map((item) => {
                                const aktif = filter === item.value;
                                const titik = WARNA_TINGKAT[item.value];

                                return (
                                    <TouchableOpacity
                                        key={item.value}
                                        style={[styles.filterButton, aktif && styles.filterActive]}
                                        onPress={() => setFilter(item.value)}
                                    >
                                        {titik ? (
                                            <View style={[styles.filterDot, { backgroundColor: titik }]} />
                                        ) : null}
                                        <Text style={[styles.filterText, aktif && styles.filterTextActive]}>
                                            {item.label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        <Text style={styles.filterTitle}>Status penanganan</Text>
                        <View style={styles.filterContainer}>
                            {FILTER_STATUS.map((item) => {
                                const aktif = filterStatus === item.value;

                                return (
                                    <TouchableOpacity
                                        key={item.value}
                                        style={[styles.filterButton, aktif && styles.filterActive]}
                                        onPress={() => setFilterStatus(item.value)}
                                    >
                                        <Text style={[styles.filterText, aktif && styles.filterTextActive]}>
                                            {item.label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        <View style={styles.resultHeader}>
                            <Text style={styles.resultTitle}>Daftar laporan</Text>
                            <Text style={styles.resultCount}>{laporanTampil.length} ditampilkan</Text>
                        </View>
                    </View>
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <FontAwesome6 name="folder-open" size={38} color="#B5C0BA" iconStyle="regular" />
                        <Text style={styles.emptyTitle}>Tidak ada laporan</Text>
                        <Text style={styles.emptySubtitle}>
                            {laporan.length === 0
                                ? 'Belum ada laporan yang tersimpan.'
                                : 'Coba ubah kata kunci atau filter pencarian.'}
                        </Text>
                    </View>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: WARNA.latar },
    listContent: { padding: 20, paddingBottom: 30 },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: WARNA.latar,
    },
    loadingText: { marginTop: 12, color: WARNA.teksSedang, fontSize: 13 },

    hero: {
        backgroundColor: WARNA.utamaGelap,
        paddingHorizontal: 20,
        paddingBottom: 20,
        borderBottomLeftRadius: 26,
        borderBottomRightRadius: 26,
    },
    heroBaris: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: JARAK.m,
        marginBottom: 16,
    },
    headerTitle: { fontSize: 24, fontWeight: '700', color: '#FFFFFF' },
    headerSubtitle: { fontSize: 13, color: '#BFE3D4', marginTop: 4 },
    totalBox: {
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.14)',
        borderRadius: RADIUS.m,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    totalAngka: { fontSize: 24, fontWeight: '700', color: '#FFFFFF' },
    totalLabel: { fontSize: 11, color: '#BFE3D4' },

    searchContainer: {
        backgroundColor: '#FFFFFF',
        borderRadius: RADIUS.m,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
    },
    searchInput: {
        flex: 1,
        height: 46,
        marginLeft: 10,
        color: WARNA.teks,
        fontSize: 14,
    },

    filterTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: WARNA.utamaGelap,
        marginBottom: 8,
    },
    filterContainer: { flexDirection: 'row', gap: 8, marginBottom: 16 },
    filterButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        backgroundColor: WARNA.kartu,
        borderRadius: RADIUS.bulat,
        borderWidth: 1,
        borderColor: WARNA.garis,
    },
    filterActive: { backgroundColor: WARNA.utama, borderColor: WARNA.utama },
    filterDot: { width: 9, height: 9, borderRadius: 5 },
    filterText: { fontSize: 12, color: WARNA.teksSedang, fontWeight: '600' },
    filterTextActive: { color: '#FFFFFF' },

    resultHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 4,
        marginBottom: 12,
    },
    resultTitle: { fontSize: 17, fontWeight: '700', color: WARNA.utamaGelap },
    resultCount: { fontSize: 12, color: WARNA.teksSedang },

    card: {
        flexDirection: 'row',
        backgroundColor: WARNA.kartu,
        borderRadius: RADIUS.m,
        marginBottom: 12,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: WARNA.garis,
    },
    indicator: { width: 6 },
    cardContent: { flex: 1, padding: 14 },
    cardAtas: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    kategoriChip: {
        backgroundColor: WARNA.utamaMuda,
        borderRadius: RADIUS.bulat,
        paddingHorizontal: 10,
        paddingVertical: 3,
    },
    kategoriText: { fontSize: 11, fontWeight: '600', color: WARNA.utama },
    levelBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
    levelBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
    itemName: { fontSize: 16, fontWeight: '700', color: WARNA.teks },
    description: {
        fontSize: 13,
        color: WARNA.teksSedang,
        lineHeight: 19,
        marginTop: 4,
        marginBottom: 10,
    },
    infoContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    infoText: { fontSize: 11, color: WARNA.teksRedup, flex: 1 },
    infoBaris: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 10,
    },
    statusChip: {
        borderRadius: RADIUS.bulat,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    statusChipText: { fontSize: 11, fontWeight: '700' },
    unitText: { fontSize: 11, color: WARNA.teksRedup },

    actionContainer: {
        flexDirection: 'row',
        gap: 8,
        borderTopWidth: 1,
        borderTopColor: WARNA.garis,
        marginTop: 13,
        paddingTop: 12,
    },
    aksi: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 9,
        borderRadius: RADIUS.s,
    },
    aksiPeta: { backgroundColor: WARNA.utamaMuda },
    aksiPetaText: { color: WARNA.utama, fontSize: 12, fontWeight: '700' },
    aksiEdit: { backgroundColor: WARNA.latar },
    aksiEditText: { color: WARNA.utamaGelap, fontSize: 12, fontWeight: '700' },
    aksiHapus: { backgroundColor: '#FBECEA' },
    aksiHapusText: { color: WARNA.bahaya, fontSize: 12, fontWeight: '700' },

    emptyContainer: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 20 },
    emptyTitle: { fontSize: 15, fontWeight: '700', color: WARNA.teksSedang, marginTop: 12 },
    emptySubtitle: { fontSize: 12, color: WARNA.teksRedup, textAlign: 'center', marginTop: 5 },
});
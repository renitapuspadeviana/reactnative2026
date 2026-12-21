
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import { useRouter } from 'expo-router';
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

const FILTERS = [
    { label: 'Semua', value: 'semua' },
    { label: 'Merah', value: 'merah' },
    { label: 'Kuning', value: 'kuning' },
    { label: 'Hijau', value: 'hijau' },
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

export default function LokasiScreen() {
    const router = useRouter();

    const [laporan, setLaporan] = useState<Laporan[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('semua');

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
        // Firebase tetap memperbarui data secara real-time.
        // RefreshControl akan berhenti setelah data diterima.
        setTimeout(() => setRefreshing(false), 1000);
    }, []);

    const laporanTampil = useMemo(() => {
        return laporan.filter((item) => {
            const sesuaiFilter =
                filter === 'semua' || item.tingkat === filter;

            const kataKunci = search.toLowerCase();

            const sesuaiPencarian =
                (item.name || '').toLowerCase().includes(kataKunci) ||
                (item.kategori || '').toLowerCase().includes(kataKunci) ||
                (item.description || '').toLowerCase().includes(kataKunci) ||
                (item.unitId || '').toLowerCase().includes(kataKunci);

            return sesuaiFilter && sesuaiPencarian;
        });
    }, [laporan, filter, search]);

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

    const handleDelete = (id: string) => {
        Alert.alert(
            'Hapus Laporan',
            'Apakah kamu yakin ingin menghapus laporan ini?',
            [
                {
                    text: 'Batal',
                    style: 'cancel',
                },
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

        return (
            <View style={styles.card}>
                <View style={[styles.indicator, { backgroundColor: warna }]} />

                <View style={styles.cardContent}>
                    <View style={styles.cardHeader}>
                        <View style={styles.titleContainer}>
                            <Text style={styles.itemName}>
                                {item.name || 'Laporan tanpa nama'}
                            </Text>
                            <Text style={styles.category}>
                                {item.kategori || 'Kategori belum tersedia'}
                            </Text>
                        </View>

                        <View
                            style={[
                                styles.levelBadge,
                                { backgroundColor: warna },
                            ]}
                        >
                            <Text style={styles.levelBadgeText}>
                                {(item.tingkat || 'belum ada').toUpperCase()}
                            </Text>
                        </View>
                    </View>

                    <Text style={styles.description}>
                        {item.description || 'Tidak ada deskripsi laporan.'}
                    </Text>

                    <View style={styles.infoContainer}>
                        <FontAwesome6
                            name="location-dot"
                            size={13}
                            color="#78847E"
                            iconStyle="solid"
                        />
                        <Text style={styles.infoText}>
                            {item.coordinates || 'Koordinat belum tersedia'}
                        </Text>
                    </View>

                    <View style={styles.infoContainer}>
                        <FontAwesome6
                            name="clock"
                            size={13}
                            color="#78847E"
                            iconStyle="solid"
                        />
                        <Text style={styles.infoText}>
                            {LABEL_STATUS[item.status || ''] || 'Status belum tersedia'}
                        </Text>
                    </View>

                    {item.unitId ? (
                        <Text style={styles.unitText}>
                            Unit: {item.unitId}
                        </Text>
                    ) : null}

                    <View style={styles.actionContainer}>
                        <TouchableOpacity
                            style={styles.editButton}
                            onPress={() => handleEdit(item)}
                        >
                            <FontAwesome6
                                name="pen"
                                size={13}
                                color="#176B57"
                                iconStyle="solid"
                            />
                            <Text style={styles.editText}>Edit</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.deleteButton}
                            onPress={() => handleDelete(item.id)}
                        >
                            <FontAwesome6
                                name="trash"
                                size={13}
                                color="#D94141"
                                iconStyle="solid"
                            />
                            <Text style={styles.deleteText}>Hapus</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        );
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#176B57" />
                <Text style={styles.loadingText}>Memuat laporan...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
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
                        colors={['#176B57']}
                    />
                }
                ListHeaderComponent={
                    <View>
                        <View style={styles.header}>
                            <Text style={styles.headerTitle}>
                                Data Laporan
                            </Text>
                            <Text style={styles.headerSubtitle}>
                                Pemantauan permasalahan seluruh unit KKN
                            </Text>
                        </View>

                        <View style={styles.summary}>
                            <Text style={styles.summaryNumber}>
                                {laporan.length}
                            </Text>
                            <Text style={styles.summaryLabel}>
                                Total Laporan Tersimpan
                            </Text>
                        </View>

                        <View style={styles.searchContainer}>
                            <FontAwesome6
                                name="magnifying-glass"
                                size={16}
                                color="#89948E"
                                iconStyle="solid"
                            />
                            <TextInput
                                style={styles.searchInput}
                                placeholder="Cari nama, kategori, atau unit..."
                                placeholderTextColor="#A0AAA4"
                                value={search}
                                onChangeText={setSearch}
                            />
                            {search.length > 0 && (
                                <TouchableOpacity onPress={() => setSearch('')}>
                                    <FontAwesome6
                                        name="xmark"
                                        size={16}
                                        color="#89948E"
                                        iconStyle="solid"
                                    />
                                </TouchableOpacity>
                            )}
                        </View>

                        <Text style={styles.filterTitle}>
                            Tingkat Permasalahan
                        </Text>

                        <View style={styles.filterContainer}>
                            {FILTERS.map((item) => {
                                const aktif = filter === item.value;

                                return (
                                    <TouchableOpacity
                                        key={item.value}
                                        style={[
                                            styles.filterButton,
                                            aktif && styles.filterActive,
                                        ]}
                                        onPress={() => setFilter(item.value)}
                                    >
                                        <Text
                                            style={[
                                                styles.filterText,
                                                aktif && styles.filterTextActive,
                                            ]}
                                        >
                                            {item.label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        <View style={styles.resultHeader}>
                            <Text style={styles.resultTitle}>
                                Daftar Laporan
                            </Text>
                            <Text style={styles.resultCount}>
                                {laporanTampil.length} laporan
                            </Text>
                        </View>
                    </View>
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <FontAwesome6
                            name="folder-open"
                            size={38}
                            color="#B5C0BA"
                            iconStyle="regular"
                        />
                        <Text style={styles.emptyTitle}>
                            Tidak ada laporan
                        </Text>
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
    container: {
        flex: 1,
        backgroundColor: '#F5F7F6',
    },
    listContent: {
        padding: 20,
        paddingBottom: 30,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F5F7F6',
    },
    loadingText: {
        marginTop: 12,
        color: '#78847E',
        fontSize: 13,
    },
    header: {
        marginTop: 12,
        marginBottom: 20,
    },
    headerTitle: {
        fontSize: 25,
        fontWeight: 'bold',
        color: '#174D40',
    },
    headerSubtitle: {
        fontSize: 13,
        color: '#84908A',
        marginTop: 5,
    },
    summary: {
        backgroundColor: '#176B57',
        borderRadius: 15,
        padding: 20,
        marginBottom: 20,
    },
    summaryNumber: {
        color: '#FFFFFF',
        fontSize: 30,
        fontWeight: 'bold',
    },
    summaryLabel: {
        color: '#D8EAE3',
        fontSize: 13,
        marginTop: 4,
    },
    searchContainer: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5EBE7',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        marginBottom: 20,
    },
    searchInput: {
        flex: 1,
        height: 48,
        marginLeft: 10,
        color: '#263B33',
        fontSize: 13,
    },
    filterTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#34483F',
        marginBottom: 10,
    },
    filterContainer: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 23,
    },
    filterButton: {
        paddingHorizontal: 15,
        paddingVertical: 9,
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#E3EAE5',
    },
    filterActive: {
        backgroundColor: '#176B57',
        borderColor: '#176B57',
    },
    filterText: {
        fontSize: 12,
        color: '#66736C',
        fontWeight: '500',
    },
    filterTextActive: {
        color: '#FFFFFF',
    },
    resultHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    resultTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: '#263B33',
    },
    resultCount: {
        fontSize: 12,
        color: '#84908A',
    },
    card: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        borderRadius: 13,
        marginBottom: 12,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#E9EEEB',
    },
    indicator: {
        width: 5,
    },
    cardContent: {
        flex: 1,
        padding: 14,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: 8,
    },
    titleContainer: {
        flex: 1,
    },
    itemName: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#263B33',
    },
    category: {
        fontSize: 12,
        color: '#176B57',
        marginTop: 4,
    },
    levelBadge: {
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 5,
    },
    levelBadgeText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: 'bold',
    },
    description: {
        fontSize: 12,
        color: '#68766E',
        lineHeight: 18,
        marginTop: 12,
        marginBottom: 10,
    },
    infoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 6,
    },
    infoText: {
        fontSize: 11,
        color: '#78847E',
        flex: 1,
    },
    unitText: {
        fontSize: 11,
        color: '#929B96',
        marginTop: 8,
    },
    actionContainer: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 16,
        borderTopWidth: 1,
        borderTopColor: '#EEF1EF',
        marginTop: 13,
        paddingTop: 11,
    },
    editButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        padding: 4,
    },
    editText: {
        color: '#176B57',
        fontSize: 12,
        fontWeight: '600',
    },
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        padding: 4,
    },
    deleteText: {
        color: '#D94141',
        fontSize: 12,
        fontWeight: '600',
    },
    emptyContainer: {
        alignItems: 'center',
        paddingVertical: 40,
        paddingHorizontal: 20,
    },
    emptyTitle: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#526159',
        marginTop: 12,
    },
    emptySubtitle: {
        fontSize: 12,
        color: '#929B96',
        textAlign: 'center',
        marginTop: 5,
    },
});

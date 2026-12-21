import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import { initializeApp } from 'firebase/app';
import { getDatabase, onValue, ref, remove } from 'firebase/database';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, SectionList, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';



// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyB_YZWgi7nj-61Sda3hMTB0ldmZJ8MPv9U",
    authDomain: "pgpbl2026-7928d.firebaseapp.com",
    databaseURL: "https://pgpbl2026-7928d-default-rtdb.firebaseio.com",
    projectId: "pgpbl2026-7928d",
    storageBucket: "pgpbl2026-7928d.firebasestorage.app",
    messagingSenderId: "849223253875",
    appId: "1:849223253875:web:57a109e13cf36d792acf06"
};


// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);


export default function LokasiScreen() {
    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    // get route from useRouter
    const router = useRouter();

    useEffect(() => {
        const pointsRef = ref(db, 'points/');


        // Listen for data changes
        const unsubscribe = onValue(pointsRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                // Transform the Firebase object into an array
                const pointsArray = Object.keys(data).map(key => ({
                    id: key,
                    ...data[key]
                }));


                // Format for SectionList
                const formattedData = [{
                    title: 'Lokasi Tersimpan',
                    data: pointsArray
                }];
                setSections(formattedData);
            } else {
                setSections([]);
            }
            setLoading(false);
        }, (error) => {
            console.error(error);
            setLoading(false);
        });


        // Cleanup listener on component unmount
        return () => unsubscribe();
    }, []);


    const onRefresh = useCallback(() => {
        setRefreshing(true);
        // Since Firebase provides real-time data, we can simulate a refresh
        // for UX purposes. A real data refetch isn't strictly necessary unless
        // you want to force a re-read from the server.
        setTimeout(() => {
            setRefreshing(false);
        }, 1000);
    }, []);


    if (loading) {
        return (
            <ThemedView style={styles.container}>
                <ActivityIndicator size="large" />
            </ThemedView>
        );
    }

    // Delete
    const handleDelete = (id) => {
        Alert.alert(
            "Hapus Lokasi",
            "Apakah Anda yakin ingin menghapus lokasi ini?",
            [
                {
                    text: "Batal",
                    style: "cancel"
                },
                {
                    text: "Hapus",
                    onPress: () => {
                        const pointRef = ref(db, `points/${id}`);
                        remove(pointRef);
                    },
                    style: "destructive"
                }
            ]
        );
    };

    // Navigate to form edit screen
    const handleEdit = (item) => {
        router.push({
            pathname: "/formeditlocation",
            params: {
                id: item.id,
                name: item.name,
                description: item.description,
                coordinates: item.coordinates,
                accuration: item.accuration || ''
            }
        });
    };



    return (
        <View style={styles.container}>
            {sections.length > 0 ? (
                <SectionList
                    sections={sections}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <View style={styles.viewItem}>
                            <View style={styles.item}>
                                <ThemedText style={styles.itemName}>{item.name}</ThemedText>
                                <ThemedText style={styles.itemData}>{item.description}</ThemedText>
                                <ThemedText style={styles.itemData}>{item.coordinates}</ThemedText>
                            </View>

                            <View>
                                <TouchableOpacity 
                                    onPress={() => handleEdit(item)}
                                    style={styles.deleteButton}>

                                    <FontAwesome6
                                        name="pencil"
                                        size={24}
                                        iconStyle="solid"
                                        color="#ffa500ff" />
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={() => handleDelete(item.id)}
                                    style={styles.deleteButton}
                                >
                                    <FontAwesome6
                                        name="trash"
                                        size={24}
                                        iconStyle="solid"
                                        color="#f00"
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                    renderSectionHeader={({ section: { title } }) => (
                        <ThemedText style={styles.header}>{title}</ThemedText>
                    )}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                    }
                />
            ) : (
                <ThemedView style={styles.container}>
                    <ThemedText>Tidak ada data lokasi tersimpan.</ThemedText>
                </ThemedView>
            )}
        </View>
    );
}


const styles = StyleSheet.create({
    container: {
        flex: 1,
        marginTop: 30,
        paddingTop: 22,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff7ecff',
    },
    deleteButton: {
        padding: 5,
        marginRight: 16,
    },

    item: {
        backgroundColor: '#ffc7fbff',
        padding: 10,
        marginVertical: 5,
        marginHorizontal: 50,
        borderRadius: 8,
    },
    itemName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#000000ff',
    },
    itemData: {
        fontSize: 14,
        color: '#000000ff',
    },
    header: {
        fontSize: 24,
        fontWeight: 'bold',
        backgroundColor: '#676767ff',
        color: '#ffffffff',
        padding: 16,
    },
    viewItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    }
});

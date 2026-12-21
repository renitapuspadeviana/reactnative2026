
import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    View,
    ActivityIndicator,
    Text,
    TouchableOpacity
} from 'react-native';

import MapView, { Marker, Callout } from 'react-native-maps';
import { ref, onValue } from 'firebase/database';
import { FontAwesome6 } from '@react-native-vector-icons/fontawesome6';
import { router } from 'expo-router';
import { rtdb } from '@/lib/firebase';

// Tipe data marker
interface MarkerData {
    id: string;
    name: string;
    description: string;
    latitude: number;
    longitude: number;
}

const db = rtdb;

export default function MapScreen() {
    const [markers, setMarkers] = useState<MarkerData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const pointsRef = ref(db, 'points/');

        const unsubscribe = onValue(
            pointsRef,
            (snapshot) => {
                const data = snapshot.val();

                if (data) {
                    const parsedMarkers: MarkerData[] = Object.keys(data)
                        .map((key): MarkerData | null => {
                            const point = data[key];

                            // Memeriksa format koordinat
                            if (
                                typeof point.coordinates !== 'string' ||
                                point.coordinates.trim() === ''
                            ) {
                                return null;
                            }

                            const [latitude, longitude] =
                                point.coordinates.split(',').map(Number);

                            // Validasi koordinat
                            if (
                                !Number.isFinite(latitude) ||
                                !Number.isFinite(longitude) ||
                                latitude < -90 ||
                                latitude > 90 ||
                                longitude < -180 ||
                                longitude > 180
                            ) {
                                console.warn(
                                    `Invalid coordinates for point ${key}:`,
                                    point.coordinates
                                );
                                return null;
                            }

                            return {
                                id: key,
                                name: point.name || 'Lokasi tanpa nama',
                                description: point.description || 'Tidak ada deskripsi',
                                latitude,
                                longitude,
                            };
                        })
                        .filter(
                            (marker): marker is MarkerData => marker !== null
                        );

                    console.log('Jumlah marker:', parsedMarkers.length);
                    console.log('Data marker:', parsedMarkers);

                    setMarkers(parsedMarkers);
                } else {
                    setMarkers([]);
                }

                setLoading(false);
            },
            (error) => {
                console.error('Firebase Error:', error);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, []);

    // Tampilan loading
    if (loading) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" />
                <Text>Loading map data...</Text>
            </View>
        );
    }

    // Tampilan Google Maps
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
                zoomControlEnabled={true}
            >
                {markers.map((marker) => (
                    <Marker
                        key={marker.id}
                        coordinate={{
                            latitude: marker.latitude,
                            longitude: marker.longitude,
                        }}
                    >
                        <Callout tooltip>
                            <View style={styles.calloutContainer}>
                                <Text style={styles.calloutTitle}>
                                    {marker.name}
                                </Text>

                                <Text style={styles.calloutDescription}>
                                    {marker.description}
                                </Text>

                                <Text style={styles.calloutCoordinate}>
                                    {marker.latitude}, {marker.longitude}
                                </Text>
                            </View>
                        </Callout>
                    </Marker>
                ))}
            </MapView>

            {/* Tombol tambah lokasi */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => router.push('/forminputlocation')}
            >
                <FontAwesome6
                    name="plus"
                    size={24}
                    iconStyle="solid"
                    color="#fff"
                />
            </TouchableOpacity>
        </View>
    );
}

// Styling
const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },

    map: {
        width: '100%',
        height: '100%',
    },

    // Styling popup marker
    calloutContainer: {
        width: 280,
        minHeight: 110,
        backgroundColor: '#ffffff',
        padding: 15,
        borderRadius: 12,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },

    calloutTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: '#333333',
        marginBottom: 12,
    },

    calloutDescription: {
        fontSize: 13,
        color: '#666666',
        marginBottom: 8,
    },

    calloutCoordinate: {
        fontSize: 12,
        color: '#777777',
    },

    // Tombol tambah lokasi
    fab: {
        position: 'absolute',
        width: 56,
        height: 56,
        alignItems: 'center',
        justifyContent: 'center',
        left: 20,
        bottom: 20,
        backgroundColor: '#0275d8',
        borderRadius: 30,
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
});

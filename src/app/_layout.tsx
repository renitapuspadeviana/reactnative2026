import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  useRouter,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View, useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider, useAuth } from '../context/AuthContext';

SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  anchor: '(tabs)',
};

// Mengarahkan pengguna: belum login -> /login, sudah login -> /(tabs)
function Guard() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const halaman = segments[0] as string;
    const diHalamanAuth = halaman === 'login' || halaman === 'register';
    if (!user && !diHalamanAuth) router.replace('/login');
    if (user && diHalamanAuth) router.replace('/(tabs)');
  }, [user, loading, segments]);

  return (
    <>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ title: 'Daftar' }} />
        <Stack.Screen name="formeditlocation" options={{ title: 'Form Edit Location' }} />
        <Stack.Screen name="forminputlocation" options={{ title: 'Form Input Location' }} />
        <Stack.Screen name="profile" options={{ headerShown: false }} />
      </Stack>
      {loading && (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#0F5C4D" />
        </View>
      )}
    </>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <AnimatedSplashOverlay />
        <Guard />
      </AuthProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFBFA',
  },
});
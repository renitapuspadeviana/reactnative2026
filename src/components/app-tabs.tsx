
import { Tabs } from 'expo-router';
import { Image } from 'react-native';

export default function AppTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#0F5C4D',
        tabBarInactiveTintColor: '#888888',
        tabBarStyle: {
          height: 65,
          paddingTop: 6,
          paddingBottom: 8,
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#EEEEEE',
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '500',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Beranda',
          tabBarIcon: ({ color }) => (
            <Image
              source={require('@/assets/images/tabIcons/home.png')}
              style={{ width: 22, height: 22, tintColor: color }}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="lokasi"
        options={{
          title: 'Data Laporan',
          tabBarIcon: ({ color }) => (
            <Image
              source={require('@/assets/images/tabIcons/users-solid.png')}
              style={{ width: 22, height: 22, tintColor: color }}
            />
          ),
        }}
      />


      <Tabs.Screen
        name="gmap"
        options={{
          title: 'Peta',
          tabBarIcon: ({ color }) => (
            <Image
              source={require('@/assets/images/tabIcons/map-location-dot-solid.png')}
              style={{ width: 22, height: 22, tintColor: color }}
            />
          ),
        }}
      />
    </Tabs>
  );
}

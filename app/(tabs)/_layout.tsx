import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { AnimatedTabBar } from '@src/navigation/AnimatedTabBar';
import { MiniPlayer } from '@/components/MiniPlayer';

export default function TabLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        tabBar={(props) => (
          <View>
            <MiniPlayer />
            <AnimatedTabBar {...props} />
          </View>
        )}
        screenOptions={{
          headerShown: false,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
          }}
        />
      </Tabs>
    </View>
  );
}

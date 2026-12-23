import { Tabs } from 'expo-router';
import { Gamepad2, Swords, Trophy, User } from 'lucide-react-native';
import { useSession } from '../../src/providers/SessionProvider';
import { getUiDict } from '@qvizora/shared';
import { QV_COLORS } from '../../src/theme/colors';

export default function TabsLayout() {
  const { language } = useSession();
  const dict = getUiDict(language);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: QV_COLORS.cyan,
        tabBarInactiveTintColor: QV_COLORS.textDim,
        tabBarStyle: {
          backgroundColor: QV_COLORS.surface,
          borderTopColor: QV_COLORS.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: dict.nav.lobby,
          tabBarIcon: ({ color, size }) => <Gamepad2 color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="ranked"
        options={{
          title: dict.nav.ranked,
          tabBarIcon: ({ color, size }) => <Swords color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="leaderboard"
        options={{
          title: dict.nav.leaderboard,
          tabBarIcon: ({ color, size }) => <Trophy color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: dict.nav.profile,
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}

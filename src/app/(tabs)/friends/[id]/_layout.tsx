import { Stack } from 'expo-router';

import { useTheme } from '@/hooks/use-theme';

export default function FriendDetailStackLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.text,
        headerShadowVisible: false,
      }}>
      <Stack.Screen name="index" options={{ title: 'Friend' }} />
      <Stack.Screen name="species-sightings" options={{ headerShown: false }} />
    </Stack>
  );
}

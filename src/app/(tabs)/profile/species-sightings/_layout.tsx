import { Stack } from 'expo-router';

import { useTheme } from '@/hooks/use-theme';

export default function SpeciesSightingsStackLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.text,
        headerShadowVisible: false,
      }}>
      <Stack.Screen name="index" options={{ title: 'Species and Sightings' }} />
      <Stack.Screen name="[speciesId]" options={{ headerShown: false }} />
    </Stack>
  );
}

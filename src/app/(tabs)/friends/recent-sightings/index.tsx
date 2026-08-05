import { Link } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useFriendsRecentSightings } from '@/hooks/use-friends-recent-sightings';
import { useTheme } from '@/hooks/use-theme';

export default function RecentSightingsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { sightings, friendsById, isLoading } = useFriendsRecentSightings(50);

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={{
          padding: Spacing.four,
          paddingTop: insets.top + Spacing.four,
          paddingBottom: insets.bottom + BottomTabInset,
        }}>
        {isLoading ? (
          <ActivityIndicator color={theme.text} />
        ) : sightings.length === 0 ? (
          <ThemedText themeColor="textSecondary">No recent sightings from friends yet.</ThemedText>
        ) : (
          sightings.map((sighting) => {
            const friend = friendsById[sighting.user_id];
            if (!sighting.species || !friend) return null;
            const friendName = friend.display_name || friend.username;
            return (
              <Link
                key={sighting.id}
                href={{
                  pathname: '/friends/recent-sightings/[speciesId]',
                  params: {
                    speciesId: String(sighting.species.id),
                    sightedAt: sighting.sighted_at,
                    friendId: friend.id,
                    friendName,
                  },
                }}
                asChild>
                <Pressable style={({ pressed }) => pressed && styles.pressed}>
                  <ThemedView type="backgroundElement" style={styles.row}>
                    <ThemedText>{sighting.species.common_name}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary" style={styles.meta}>
                      {friendName} · {new Date(sighting.sighted_at).toLocaleDateString()}
                    </ThemedText>
                  </ThemedView>
                </Pressable>
              </Link>
            );
          })
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  row: {
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    marginBottom: Spacing.two,
  },
  meta: {
    marginTop: Spacing.half,
  },
  pressed: {
    opacity: 0.7,
  },
});

import { Link, useFocusEffect, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { supabase } from '../../../../../supabaseClient';

type FriendSummary = {
  displayName: string;
  joinedAt: string | null;
  friendsSince: string | null;
  speciesCount: number;
  sightingsCount: number;
  friendsCount: number;
  friendshipId: string | null;
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString();
}

export default function FriendSummaryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const router = useRouter();
  const { session } = useAuth();
  const myId = session?.user.id;

  const [summary, setSummary] = useState<FriendSummary | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isConfirmingRemove, setIsConfirmingRemove] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!myId) return;
      let cancelled = false;

      Promise.all([
        supabase.from('profiles').select('username, display_name, created_at').eq('id', id).single(),
        supabase
          .from('friendships')
          .select('id, responded_at')
          .eq('status', 'accepted')
          .or(
            `and(requester_id.eq.${myId},addressee_id.eq.${id}),and(requester_id.eq.${id},addressee_id.eq.${myId})`
          )
          .maybeSingle(),
        supabase.from('sightings').select('species_id').eq('user_id', id),
        supabase.rpc('friend_count', { target_id: id }),
      ]).then(([{ data: profile }, { data: friendship }, { data: sightings }, { data: friendsCount }]) => {
        if (cancelled) return;

        if (profile) {
          navigation.setOptions({ title: profile.username });
        }

        setSummary({
          displayName: profile?.display_name || profile?.username || 'Friend',
          joinedAt: profile?.created_at ?? null,
          friendsSince: friendship?.responded_at ?? null,
          speciesCount: new Set((sightings ?? []).map((s) => s.species_id)).size,
          sightingsCount: sightings?.length ?? 0,
          friendsCount: friendsCount ?? 0,
          friendshipId: friendship?.id ?? null,
        });
      });

      return () => {
        cancelled = true;
      };
    }, [id, myId, navigation])
  );

  const handleConfirmRemoveFriend = async () => {
    if (!summary?.friendshipId || isRemoving) return;
    setIsRemoving(true);
    const { error } = await supabase.from('friendships').delete().eq('id', summary.friendshipId);
    setIsRemoving(false);
    if (error) {
      Alert.alert('Error removing friend', error.message);
      return;
    }
    router.replace('/friends');
  };

  return (
    <ThemedView style={[styles.container, { paddingTop: Spacing.four }]}>
      {summary ? (
        <>
          <ThemedText type="subtitle" style={styles.name}>
            {summary.displayName}
          </ThemedText>

          <Link
            href={{ pathname: '/friends/[id]/species-sightings', params: { id, panel: 'species' } }}
            asChild>
            <Pressable style={({ pressed }) => pressed && styles.pressed}>
              <ThemedView type="backgroundElement" style={styles.statsCard}>
                <ThemedText themeColor="textSecondary">Species Seen</ThemedText>
                <ThemedText type="subtitle">{summary.speciesCount}</ThemedText>
              </ThemedView>
            </Pressable>
          </Link>

          <Link
            href={{ pathname: '/friends/[id]/species-sightings', params: { id, panel: 'sightings' } }}
            asChild>
            <Pressable style={({ pressed }) => pressed && styles.pressed}>
              <ThemedView type="backgroundElement" style={[styles.statsCard, styles.statsCardSecond]}>
                <ThemedText themeColor="textSecondary">Sightings Logged</ThemedText>
                <ThemedText type="subtitle">{summary.sightingsCount}</ThemedText>
              </ThemedView>
            </Pressable>
          </Link>

          <ThemedView type="backgroundElement" style={[styles.statsCard, styles.statsCardSecond]}>
            <ThemedText themeColor="textSecondary">Friends</ThemedText>
            <ThemedText type="subtitle">{summary.friendsCount}</ThemedText>
          </ThemedView>

          <ThemedView style={styles.detailsSection}>
            {summary.joinedAt && (
              <ThemedText themeColor="textSecondary" style={styles.detailText}>
                Joined {formatDate(summary.joinedAt)}
              </ThemedText>
            )}
            {summary.friendsSince && (
              <ThemedText themeColor="textSecondary" style={styles.detailText}>
                Friends since {formatDate(summary.friendsSince)}
              </ThemedText>
            )}
          </ThemedView>

          {isConfirmingRemove ? (
            <View style={[styles.confirmRow, { marginBottom: insets.bottom + Spacing.six }]}>
              <Pressable
                disabled={isRemoving}
                onPress={() => setIsConfirmingRemove(false)}
                style={({ pressed }) => [styles.confirmButtonWrapper, pressed && styles.pressed]}>
                <ThemedView type="backgroundElement" style={styles.button}>
                  <ThemedText>Cancel</ThemedText>
                </ThemedView>
              </Pressable>

              <Pressable
                disabled={isRemoving}
                onPress={handleConfirmRemoveFriend}
                style={({ pressed }) => [styles.confirmButtonWrapper, pressed && styles.pressed]}>
                <ThemedView type="backgroundElement" style={[styles.button, styles.buttonActive]}>
                  {isRemoving ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <ThemedText style={styles.buttonTextActive}>Remove</ThemedText>
                  )}
                </ThemedView>
              </Pressable>
            </View>
          ) : (
            <Pressable
              style={({ pressed }) => [
                styles.removeButton,
                { marginBottom: insets.bottom + Spacing.six },
                pressed && styles.pressed,
              ]}
              onPress={() => setIsConfirmingRemove(true)}>
              <ThemedView type="backgroundElement" style={styles.button}>
                <ThemedText>Remove Friend</ThemedText>
              </ThemedView>
            </Pressable>
          )}
        </>
      ) : (
        <ThemedText themeColor="textSecondary">Loading...</ThemedText>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
  },
  name: {
    textAlign: 'center',
  },
  statsCard: {
    alignItems: 'center',
    width: 260,
    paddingVertical: Spacing.four,
    borderRadius: Spacing.three,
    marginTop: Spacing.four,
    gap: Spacing.one,
  },
  statsCardSecond: {
    marginTop: Spacing.two,
  },
  detailsSection: {
    alignItems: 'center',
    marginTop: Spacing.five,
  },
  detailText: {
    marginTop: Spacing.two,
  },
  button: {
    alignItems: 'center',
    marginTop: Spacing.five,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: Spacing.three,
  },
  buttonActive: {
    backgroundColor: '#173F2E',
  },
  buttonTextActive: {
    color: '#FFFFFF',
  },
  removeButton: {
    marginTop: 'auto',
  },
  confirmRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: 'auto',
    width: '100%',
  },
  confirmButtonWrapper: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
});

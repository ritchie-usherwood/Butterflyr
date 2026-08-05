import { Link, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { supabase } from '../../../../supabaseClient';

type ProfileSummary = {
  username: string;
  displayName: string;
  joinedAt: string | null;
  speciesCount: number;
  sightingsCount: number;
  friendsCount: number;
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString();
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useAuth();
  const myId = session?.user.id;

  const [summary, setSummary] = useState<ProfileSummary | null>(null);
  const [isConfirmingSignOut, setIsConfirmingSignOut] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!myId) return;
      let cancelled = false;

      Promise.all([
        supabase.from('profiles').select('username, display_name, created_at').eq('id', myId).single(),
        supabase.from('sightings').select('species_id').eq('user_id', myId),
        supabase
          .from('friendships')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'accepted')
          .or(`requester_id.eq.${myId},addressee_id.eq.${myId}`),
      ]).then(([{ data: profile }, { data: sightings }, { count: friendsCount }]) => {
        if (cancelled) return;

        setSummary({
          username: profile?.username ?? '',
          displayName: profile?.display_name || profile?.username || 'Profile',
          joinedAt: profile?.created_at ?? null,
          speciesCount: new Set((sightings ?? []).map((s) => s.species_id)).size,
          sightingsCount: sightings?.length ?? 0,
          friendsCount: friendsCount ?? 0,
        });
      });

      return () => {
        cancelled = true;
      };
    }, [myId])
  );

  const handleSignOut = () => {
    supabase.auth.signOut();
  };

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top + Spacing.four }]}>
      {summary ? (
        <>
          <ThemedText type="subtitle" style={styles.name}>
            {summary.displayName}
          </ThemedText>

          {summary.username && (
            <ThemedText themeColor="textSecondary" style={styles.username}>
              {summary.username}
            </ThemedText>
          )}

          <Link href={{ pathname: '/profile/species-sightings', params: { panel: 'species' } }} asChild>
            <Pressable style={({ pressed }) => pressed && styles.pressed}>
              <ThemedView type="backgroundElement" style={styles.statsCard}>
                <ThemedText themeColor="textSecondary">Species Seen</ThemedText>
                <ThemedText type="subtitle">{summary.speciesCount}</ThemedText>
              </ThemedView>
            </Pressable>
          </Link>

          <Link href={{ pathname: '/profile/species-sightings', params: { panel: 'sightings' } }} asChild>
            <Pressable style={({ pressed }) => pressed && styles.pressed}>
              <ThemedView type="backgroundElement" style={[styles.statsCard, styles.statsCardSecond]}>
                <ThemedText themeColor="textSecondary">Sightings Logged</ThemedText>
                <ThemedText type="subtitle">{summary.sightingsCount}</ThemedText>
              </ThemedView>
            </Pressable>
          </Link>

          <Link href="/profile/friends" asChild>
            <Pressable style={({ pressed }) => pressed && styles.pressed}>
              <ThemedView type="backgroundElement" style={[styles.statsCard, styles.statsCardSecond]}>
                <ThemedText themeColor="textSecondary">Friends</ThemedText>
                <ThemedText type="subtitle">{summary.friendsCount}</ThemedText>
              </ThemedView>
            </Pressable>
          </Link>

          <ThemedView style={styles.detailsSection}>
            {summary.joinedAt && (
              <ThemedText themeColor="textSecondary" style={styles.detailText}>
                Joined {formatDate(summary.joinedAt)}
              </ThemedText>
            )}
          </ThemedView>

          <View style={[styles.bottomSection, { marginBottom: insets.bottom + Spacing.six }]}>
            <Pressable
              style={({ pressed }) => [styles.mainButtonWrapper, pressed && styles.pressed]}
              onPress={() => router.push('/profile/settings')}>
              <ThemedView type="backgroundElement" style={[styles.button, styles.mainButton]}>
                <ThemedText>Settings</ThemedText>
              </ThemedView>
            </Pressable>

            {isConfirmingSignOut ? (
              <View style={[styles.confirmRow, styles.mainButtonSpaced]}>
                <Pressable
                  onPress={() => setIsConfirmingSignOut(false)}
                  style={({ pressed }) => [styles.confirmButtonWrapper, pressed && styles.pressed]}>
                  <ThemedView type="backgroundElement" style={styles.button}>
                    <ThemedText>Cancel</ThemedText>
                  </ThemedView>
                </Pressable>

                <Pressable
                  onPress={handleSignOut}
                  style={({ pressed }) => [styles.confirmButtonWrapper, pressed && styles.pressed]}>
                  <ThemedView type="backgroundElement" style={[styles.button, styles.buttonActive]}>
                    <ThemedText style={styles.buttonTextActive}>Sign Out</ThemedText>
                  </ThemedView>
                </Pressable>
              </View>
            ) : (
              <Pressable
                style={({ pressed }) => [
                  styles.mainButtonWrapper,
                  styles.mainButtonSpaced,
                  pressed && styles.pressed,
                ]}
                onPress={() => setIsConfirmingSignOut(true)}>
                <ThemedView type="backgroundElement" style={[styles.button, styles.mainButton]}>
                  <ThemedText>Sign Out</ThemedText>
                </ThemedView>
              </Pressable>
            )}
          </View>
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
  username: {
    textAlign: 'center',
    marginTop: Spacing.two,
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
  bottomSection: {
    width: '100%',
    marginTop: 'auto',
  },
  mainButtonWrapper: {
    alignSelf: 'center',
    marginTop: Spacing.five,
  },
  mainButtonSpaced: {
    marginTop: Spacing.two,
  },
  mainButton: {
    width: 200,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    width: '100%',
  },
  confirmButtonWrapper: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
});

import { Link, useFocusEffect, useNavigation } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useFriendsRecentSightings } from '@/hooks/use-friends-recent-sightings';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '../../../../supabaseClient';

type Profile = {
  id: string;
  username: string;
  display_name: string | null;
};

type Friendship = {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: string;
  requester: Profile | null;
  addressee: Profile | null;
};

function ProfileNameBlock({ profile }: { profile: Profile | null | undefined }) {
  if (!profile) return null;

  return (
    <View style={styles.nameColumn}>
      <ThemedText style={styles.rowText}>{profile.display_name || profile.username}</ThemedText>
      {profile.display_name && (
        <ThemedText type="small" themeColor="textSecondary" style={styles.username}>
          {profile.username}
        </ThemedText>
      )}
    </View>
  );
}

export default function FriendsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const navigation = useNavigation();
  const { session } = useAuth();
  const myId = session?.user.id;

  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Profile[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const {
    sightings: recentSightings,
    friendsById: recentSightingFriends,
    isLoading: isLoadingRecentSightings,
  } = useFriendsRecentSightings(5);

  const loadFriendships = useCallback(() => {
    if (!myId) return;

    supabase
      .from('friendships')
      .select(
        'id, requester_id, addressee_id, status, requester:requester_id(id, username, display_name), addressee:addressee_id(id, username, display_name)'
      )
      .or(`requester_id.eq.${myId},addressee_id.eq.${myId}`)
      .then(({ data, error }) => {
        if (error || !data) return;
        setFriendships(data as unknown as Friendship[]);
      });
  }, [myId]);

  useFocusEffect(
    useCallback(() => {
      loadFriendships();
    }, [loadFriendships])
  );

  useEffect(() => {
    const parent = navigation.getParent();
    if (!parent) return;

    return parent.addListener('tabPress', () => {
      setQuery('');
    });
  }, [navigation]);

  useEffect(() => {
    let cancelled = false;
    const trimmed = query.trim();

    if (!trimmed) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    supabase
      .from('profiles')
      .select('id, username, display_name')
      .or(`username.ilike.%${trimmed}%,display_name.ilike.%${trimmed}%`)
      .limit(20)
      .then(({ data, error }) => {
        if (cancelled) return;
        setIsSearching(false);
        if (error || !data) return;
        setSearchResults((data as Profile[]).filter((p) => p.id !== myId));
      });

    return () => {
      cancelled = true;
    };
  }, [query, myId]);

  const statusByUserId = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of friendships) {
      const otherId = f.requester_id === myId ? f.addressee_id : f.requester_id;
      map.set(otherId, f.status);
    }
    return map;
  }, [friendships, myId]);

  const incomingRequests = friendships.filter((f) => f.status === 'pending' && f.addressee_id === myId);
  const outgoingRequests = friendships.filter((f) => f.status === 'pending' && f.requester_id === myId);
  const friends = friendships.filter((f) => f.status === 'accepted');

  const handleSendRequest = async (targetId: string) => {
    if (!myId) return;
    setBusyId(targetId);
    const { error } = await supabase
      .from('friendships')
      .insert({ requester_id: myId, addressee_id: targetId, status: 'pending' });
    setBusyId(null);
    if (error) {
      Alert.alert('Error sending request', error.message);
      return;
    }
    loadFriendships();
  };

  const handleRespond = async (friendshipId: string, status: 'accepted' | 'declined') => {
    setBusyId(friendshipId);
    const { error } = await supabase
      .from('friendships')
      .update({ status, responded_at: new Date().toISOString() })
      .eq('id', friendshipId);
    setBusyId(null);
    if (error) {
      Alert.alert('Error updating request', error.message);
      return;
    }
    loadFriendships();
  };

  const requestButtonLabel = (status: string | undefined) => {
    if (status === 'accepted') return 'Friends';
    if (status === 'pending') return 'Requested';
    if (status === 'declined') return 'Declined';
    return 'Add Friend';
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={{
          padding: Spacing.four,
          paddingBottom: insets.bottom + BottomTabInset,
        }}>
        <ThemedView type="backgroundElement" style={styles.searchWrapper}>
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search by username or display name"
            placeholderTextColor={theme.textSecondary}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </ThemedView>

        {query.trim().length > 0 && (
          <View style={styles.section}>
            {isSearching ? (
              <ActivityIndicator color={theme.text} />
            ) : searchResults.length === 0 ? (
              <ThemedText themeColor="textSecondary">No users found.</ThemedText>
            ) : (
              searchResults.map((profile) => {
                const status = statusByUserId.get(profile.id);
                return (
                  <ThemedView key={profile.id} type="backgroundElement" style={styles.row}>
                    <ProfileNameBlock profile={profile} />
                    <Pressable
                      disabled={!!status || busyId === profile.id}
                      onPress={() => handleSendRequest(profile.id)}>
                      <ThemedView type="backgroundSelected" style={styles.actionButton}>
                        {busyId === profile.id ? (
                          <ActivityIndicator color={theme.text} />
                        ) : (
                          <ThemedText type="small">{requestButtonLabel(status)}</ThemedText>
                        )}
                      </ThemedView>
                    </Pressable>
                  </ThemedView>
                );
              })
            )}
          </View>
        )}

        <View style={styles.section}>
          <ThemedText style={styles.sectionHeader}>Recent Sightings</ThemedText>
          {isLoadingRecentSightings ? (
            <ActivityIndicator color={theme.text} />
          ) : recentSightings.length === 0 ? (
            <ThemedText themeColor="textSecondary">No recent sightings from friends yet.</ThemedText>
          ) : (
            recentSightings.map((sighting) => {
              const friend = recentSightingFriends[sighting.user_id];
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
                    <ThemedView type="backgroundElement" style={styles.sightingRow}>
                      <ThemedText>{sighting.species.common_name}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary" style={styles.sightingMeta}>
                        {friendName} · {new Date(sighting.sighted_at).toLocaleDateString()}
                      </ThemedText>
                    </ThemedView>
                  </Pressable>
                </Link>
              );
            })
          )}

          <Link href="/friends/recent-sightings" asChild>
            <Pressable style={({ pressed }) => pressed && styles.pressed}>
              <ThemedView type="backgroundElement" style={styles.recentSightingsButton}>
                <ThemedText>See More</ThemedText>
              </ThemedView>
            </Pressable>
          </Link>
        </View>

        {incomingRequests.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionHeader}>Friend Requests</ThemedText>
            {incomingRequests.map((f) => (
              <ThemedView key={f.id} type="backgroundElement" style={styles.row}>
                <ProfileNameBlock profile={f.requester} />
                <View style={styles.requestActions}>
                  <Pressable disabled={busyId === f.id} onPress={() => handleRespond(f.id, 'accepted')}>
                    <ThemedView type="backgroundSelected" style={styles.actionButton}>
                      <ThemedText type="small">Accept</ThemedText>
                    </ThemedView>
                  </Pressable>
                  <Pressable disabled={busyId === f.id} onPress={() => handleRespond(f.id, 'declined')}>
                    <ThemedView type="background" style={styles.actionButton}>
                      <ThemedText type="small">Decline</ThemedText>
                    </ThemedView>
                  </Pressable>
                </View>
              </ThemedView>
            ))}
          </View>
        )}

        <View style={styles.section}>
          <ThemedText style={styles.sectionHeader}>Friends</ThemedText>
          {friends.length === 0 && outgoingRequests.length === 0 ? (
            <ThemedText themeColor="textSecondary">No friends yet.</ThemedText>
          ) : (
            <>
              {friends.map((f) => {
                const other = f.requester_id === myId ? f.addressee : f.requester;
                if (!other) return null;
                return (
                  <Link key={f.id} href={`/friends/${other.id}`} asChild>
                    <Pressable style={({ pressed }) => pressed && styles.pressed}>
                      <ThemedView type="backgroundElement" style={styles.row}>
                        <ProfileNameBlock profile={other} />
                        <SymbolView
                          name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                          size={14}
                          weight="bold"
                          tintColor={theme.textSecondary}
                        />
                      </ThemedView>
                    </Pressable>
                  </Link>
                );
              })}

              {outgoingRequests.map((f) => (
                <ThemedView key={f.id} type="backgroundElement" style={styles.row}>
                  <ProfileNameBlock profile={f.addressee} />
                  <ThemedText type="small" themeColor="textSecondary">
                    Pending
                  </ThemedText>
                </ThemedView>
              ))}
            </>
          )}
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchWrapper: {
    borderRadius: Spacing.three,
    marginBottom: Spacing.four,
  },
  searchInput: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    fontSize: 16,
  },
  recentSightingsButton: {
    alignSelf: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: Spacing.three,
    marginTop: Spacing.two,
  },
  sightingRow: {
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    marginBottom: Spacing.two,
  },
  sightingMeta: {
    marginTop: Spacing.half,
  },
  section: {
    marginBottom: Spacing.five,
  },
  sectionHeader: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    marginBottom: Spacing.two,
  },
  nameColumn: {
    flex: 1,
  },
  rowText: {
    flexShrink: 1,
  },
  username: {
    marginTop: Spacing.half,
    fontStyle: 'italic',
  },
  requestActions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  actionButton: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  pressed: {
    opacity: 0.7,
  },
});

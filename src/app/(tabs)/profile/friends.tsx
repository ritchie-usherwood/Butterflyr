import { Link, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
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

export default function ProfileFriendsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { session } = useAuth();
  const myId = session?.user.id;

  const [friendships, setFriendships] = useState<Friendship[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (!myId) return;

      supabase
        .from('friendships')
        .select(
          'id, requester_id, addressee_id, requester:requester_id(id, username, display_name), addressee:addressee_id(id, username, display_name)'
        )
        .eq('status', 'accepted')
        .or(`requester_id.eq.${myId},addressee_id.eq.${myId}`)
        .then(({ data, error }) => {
          if (error || !data) return;
          setFriendships(data as unknown as Friendship[]);
        });
    }, [myId])
  );

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={{
          padding: Spacing.four,
          paddingBottom: insets.bottom + BottomTabInset,
        }}>
        {friendships.length === 0 ? (
          <ThemedText themeColor="textSecondary">No friends yet.</ThemedText>
        ) : (
          friendships.map((f) => {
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
  pressed: {
    opacity: 0.7,
  },
});

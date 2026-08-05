import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getButterflyImage } from '@/constants/butterfly-images';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '../../../../supabaseClient';

type Species = {
  id: number;
  common_name: string;
  scientific_name: string | null;
  family: string | null;
};

export default function LogScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const router = useRouter();
  const navigation = useNavigation();
  const { session } = useAuth();
  const { query: queryParam } = useLocalSearchParams<{ query?: string }>();

  const [query, setQuery] = useState('');
  const [species, setSpecies] = useState<Species[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [justLoggedId, setJustLoggedId] = useState<number | null>(null);

  useEffect(() => {
    if (queryParam) {
      setQuery(queryParam);
    }
  }, [queryParam]);

  useEffect(() => {
    const parent = navigation.getParent();
    if (!parent) return;

    return parent.addListener('tabPress', () => {
      setQuery('');
      setExpandedId(null);
      setJustLoggedId(null);
    });
  }, [navigation]);

  useEffect(() => {
    const trimmed = query.trim();
    setExpandedId(null);
    setJustLoggedId(null);

    if (!trimmed) {
      setIsSearching(false);
      setSpecies([]);
      return;
    }

    let cancelled = false;
    setIsSearching(true);

    supabase
      .from('species')
      .select('id, common_name, scientific_name, family')
      .or(`common_name.ilike.%${trimmed}%,scientific_name.ilike.%${trimmed}%`)
      .order('common_name')
      .then(({ data, error }) => {
        if (cancelled) return;
        setIsSearching(false);
        if (error) {
          Alert.alert('Error loading species', error.message);
          return;
        }
        setSpecies(data ?? []);
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  const handleSelectSpecies = async (item: Species) => {
    if (!session || savingId !== null || justLoggedId === item.id) return;
    setSavingId(item.id);

    const { error } = await supabase.from('sightings').insert({
      user_id: session.user.id,
      species_id: item.id,
      sighted_at: new Date().toISOString(),
    });

    setSavingId(null);

    if (error) {
      Alert.alert('Error logging sighting', error.message);
      return;
    }

    setJustLoggedId(item.id);
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.four }]}>
        <ThemedView type="backgroundElement" style={styles.searchWrapper}>
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search species"
            placeholderTextColor={theme.textSecondary}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </ThemedView>
      </View>

      <FlatList
        data={species}
        keyExtractor={(item) => String(item.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: Spacing.two,
          paddingBottom: insets.bottom + BottomTabInset,
          paddingHorizontal: Spacing.four,
        }}
        ListEmptyComponent={
          isSearching ? (
            <ActivityIndicator style={styles.emptyState} color={theme.text} />
          ) : query.trim().length > 0 ? (
            <ThemedText themeColor="textSecondary" style={styles.emptyState}>
              No species found.
            </ThemedText>
          ) : (
            <ThemedText themeColor="textSecondary" style={styles.emptyState}>
              Use the search bar to find species.
            </ThemedText>
          )
        }
        renderItem={({ item }) => {
          const image = getButterflyImage(item.common_name);
          const isExpanded = expandedId === item.id;
          return (
            <View style={styles.itemWrapper}>
              <Pressable
                onPress={() => setExpandedId((prev) => (prev === item.id ? null : item.id))}
                style={({ pressed }) => pressed && styles.pressed}>
                <ThemedView type="backgroundElement" style={styles.row}>
                  <View style={styles.nameColumn}>
                    <ThemedText>{item.common_name}</ThemedText>
                    {item.scientific_name && (
                      <ThemedText type="small" themeColor="textSecondary" style={styles.scientificName}>
                        {item.scientific_name}
                      </ThemedText>
                    )}
                    {image && <Image source={image} style={styles.thumbnail} />}
                  </View>
                  {item.family && <ThemedText themeColor="textSecondary">{item.family}</ThemedText>}
                </ThemedView>
              </Pressable>

              {isExpanded && (
                <View style={styles.expandedActions}>
                  <Pressable
                    disabled={savingId !== null || justLoggedId === item.id}
                    onPress={() => handleSelectSpecies(item)}
                    style={({ pressed }) => [styles.actionButtonWrapper, pressed && styles.pressed]}>
                    <ThemedView
                      type="backgroundSelected"
                      style={[styles.actionButton, justLoggedId === item.id && styles.actionButtonActive]}>
                      {savingId === item.id ? (
                        <ActivityIndicator color={theme.text} />
                      ) : (
                        <ThemedText
                          style={justLoggedId === item.id && styles.actionButtonTextActive}>
                          {justLoggedId === item.id ? 'Logged' : 'Log'}
                        </ThemedText>
                      )}
                    </ThemedView>
                  </Pressable>

                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/log/[id]', params: { id: String(item.id), query } })
                    }
                    style={({ pressed }) => [styles.actionButtonWrapper, pressed && styles.pressed]}>
                    <ThemedView type="backgroundSelected" style={styles.actionButton}>
                      <ThemedText>Details</ThemedText>
                    </ThemedView>
                  </Pressable>
                </View>
              )}
            </View>
          );
        }}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.four,
  },
  searchWrapper: {
    borderRadius: Spacing.three,
  },
  searchInput: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    fontSize: 16,
  },
  itemWrapper: {
    marginBottom: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  nameColumn: {
    flex: 1,
  },
  scientificName: {
    marginTop: Spacing.half,
    fontStyle: 'italic',
  },
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: Spacing.two,
    marginTop: Spacing.two,
    resizeMode: 'cover',
  },
  expandedActions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  actionButtonWrapper: {
    flex: 1,
  },
  actionButton: {
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
  },
  actionButtonActive: {
    backgroundColor: '#173F2E',
  },
  actionButtonTextActive: {
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.7,
  },
  emptyState: {
    marginTop: Spacing.five,
    textAlign: 'center',
  },
});

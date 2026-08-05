import { Link, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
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
  family: string;
};

const UNGROUPED_FAMILY = 'Other';

export default function BookScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const navigation = useNavigation();
  const { session } = useAuth();
  const { family: focusFamily, query: queryParam } = useLocalSearchParams<{
    family?: string;
    query?: string;
  }>();
  const [isLoading, setIsLoading] = useState(true);
  const [allSpecies, setAllSpecies] = useState<Species[]>([]);
  const [families, setFamilies] = useState<string[]>([]);
  const [seenSpeciesIds, setSeenSpeciesIds] = useState<Set<number>>(new Set());
  const [speciesByFamily, setSpeciesByFamily] = useState<Record<string, Species[]>>({});
  const [expandedFamily, setExpandedFamily] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;

    supabase
      .from('species')
      .select('id, common_name, scientific_name, family')
      .order('family')
      .order('common_name')
      .then(({ data, error }) => {
        if (cancelled) return;
        setIsLoading(false);
        if (error || !data) return;

        const grouped: Record<string, Species[]> = {};
        for (const item of data as Species[]) {
          const family = item.family ?? UNGROUPED_FAMILY;
          (grouped[family] ??= []).push(item);
        }

        const familyNames = Object.keys(grouped);
        setAllSpecies(data as Species[]);
        setSpeciesByFamily(grouped);
        setFamilies(familyNames);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!session) return;
      let cancelled = false;

      supabase
        .from('sightings')
        .select('species_id')
        .eq('user_id', session.user.id)
        .then(({ data }) => {
          if (cancelled || !data) return;
          setSeenSpeciesIds(new Set(data.map((s) => s.species_id)));
        });

      return () => {
        cancelled = true;
      };
    }, [session])
  );

  useEffect(() => {
    if (focusFamily) {
      setExpandedFamily(focusFamily);
    }
  }, [focusFamily]);

  useEffect(() => {
    if (queryParam) {
      setQuery(queryParam);
    }
  }, [queryParam]);

  useEffect(() => {
    const parent = navigation.getParent();
    if (!parent) return;

    return parent.addListener('tabPress', () => {
      setExpandedFamily(null);
      setQuery('');
    });
  }, [navigation]);

  const toggleFamily = (family: string) => {
    setExpandedFamily((current) => (current === family ? null : family));
  };

  const trimmedQuery = query.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!trimmedQuery) return [];
    return allSpecies.filter(
      (item) =>
        item.common_name.toLowerCase().includes(trimmedQuery) ||
        item.scientific_name?.toLowerCase().includes(trimmedQuery)
    );
  }, [allSpecies, trimmedQuery]);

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

      <ScrollView
        contentContainerStyle={{
          paddingTop: Spacing.two,
          paddingBottom: insets.bottom + BottomTabInset,
          paddingHorizontal: Spacing.four,
        }}>
        {trimmedQuery ? (
          searchResults.length > 0 ? (
            searchResults.map((item) => {
              const image = getButterflyImage(item.common_name);
              return (
                <Link
                  key={item.id}
                  href={{ pathname: '/book/[id]', params: { id: String(item.id), query } }}
                  asChild>
                  <Pressable style={({ pressed }) => pressed && styles.pressed}>
                    <ThemedView type="backgroundElement" style={[styles.row, styles.searchRow]}>
                      <View style={styles.nameColumn}>
                        <ThemedText>{item.common_name}</ThemedText>
                        {item.scientific_name && (
                          <ThemedText
                            type="small"
                            themeColor="textSecondary"
                            style={styles.scientificName}>
                            {item.scientific_name}
                          </ThemedText>
                        )}
                        {image && <Image source={image} style={styles.thumbnail} />}
                      </View>
                      {item.family && <ThemedText themeColor="textSecondary">{item.family}</ThemedText>}
                    </ThemedView>
                  </Pressable>
                </Link>
              );
            })
          ) : (
            <ThemedText themeColor="textSecondary">No species found.</ThemedText>
          )
        ) : (
          <>
            {isLoading && <ThemedText themeColor="textSecondary">Loading species...</ThemedText>}

            {!isLoading && families.length === 0 && (
              <ThemedText themeColor="textSecondary">No species found.</ThemedText>
            )}

            {families.map((family) => {
              const isExpanded = family === expandedFamily;
              return (
                <View key={family} style={styles.section}>
                  <Pressable onPress={() => toggleFamily(family)}>
                    <ThemedView
                      type="backgroundElement"
                      style={[styles.familyHeader, isExpanded && styles.familyHeaderSelected]}>
                      <ThemedText
                        style={[
                          styles.familyHeaderText,
                          isExpanded && styles.familyHeaderTextSelected,
                        ]}>
                        {family}
                      </ThemedText>
                    </ThemedView>
                  </Pressable>

                  {isExpanded && (
                    <View style={styles.speciesList}>
                      {speciesByFamily[family]?.map((item) => {
                        const image = getButterflyImage(item.common_name);
                        return (
                          <Link key={item.id} href={`/book/${item.id}`} asChild>
                            <Pressable style={({ pressed }) => pressed && styles.pressed}>
                              <ThemedView type="backgroundElement" style={[styles.row, styles.searchRow]}>
                                <View style={styles.nameColumn}>
                                  <ThemedText>{item.common_name}</ThemedText>
                                  {item.scientific_name && (
                                    <ThemedText
                                      type="small"
                                      themeColor="textSecondary"
                                      style={styles.scientificName}>
                                      {item.scientific_name}
                                    </ThemedText>
                                  )}
                                </View>
                                <View style={styles.rowTrailing}>
                                  {seenSpeciesIds.has(item.id) && (
                                    <SymbolView
                                      name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                                      tintColor={theme.text}
                                      size={18}
                                    />
                                  )}
                                  {image && <Image source={image} style={styles.rowThumbnail} />}
                                </View>
                              </ThemedView>
                            </Pressable>
                          </Link>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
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
  section: {
    marginBottom: Spacing.two,
  },
  familyHeader: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    borderRadius: Spacing.three,
  },
  familyHeaderSelected: {
    backgroundColor: '#173F2E',
  },
  familyHeaderText: {
    fontSize: 20,
    fontWeight: '700',
  },
  familyHeaderTextSelected: {
    color: '#FFFFFF',
  },
  speciesList: {
    marginTop: Spacing.two,
    marginLeft: Spacing.three,
  },
  row: {
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    marginBottom: Spacing.two,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  rowTrailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  rowThumbnail: {
    width: 36,
    height: 36,
    borderRadius: Spacing.two,
    resizeMode: 'cover',
  },
  pressed: {
    opacity: 0.7,
  },
});

import { Link, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { supabase } from '../../supabaseClient';

type Species = {
  id: number;
  common_name: string;
  scientific_name: string | null;
  family: string | null;
};

const UNGROUPED_FAMILY = 'Other';

type Sighting = {
  id: string;
  sighted_at: string;
  species: Species | null;
};

type PanelKey = 'species' | 'sightings';

type SpeciesSightingsPanelsProps = {
  userId: string;
  focusPanel?: PanelKey;
  getSpeciesHref: (args: {
    speciesId: number;
    panel: PanelKey;
    sightedAt?: string;
    sightingId?: string;
  }) => Href;
};

export function SpeciesSightingsPanels({
  userId,
  focusPanel,
  getSpeciesHref,
}: SpeciesSightingsPanelsProps) {
  const insets = useSafeAreaInsets();

  const [sightings, setSightings] = useState<Sighting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activePanel, setActivePanel] = useState<PanelKey>('species');

  useEffect(() => {
    if (focusPanel) {
      setActivePanel(focusPanel);
    }
  }, [focusPanel]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      supabase
        .from('sightings')
        .select('id, sighted_at, species:species_id(id, common_name, scientific_name, family)')
        .eq('user_id', userId)
        .order('sighted_at', { ascending: false })
        .then(({ data, error }) => {
          if (cancelled) return;
          setIsLoading(false);
          if (error || !data) return;
          setSightings(data as unknown as Sighting[]);
        });

      return () => {
        cancelled = true;
      };
    }, [userId])
  );

  const speciesSeen = Array.from(
    new Map(
      sightings
        .filter((s) => s.species)
        .map((s) => [s.species!.id, s.species!] as const)
    ).values()
  );

  const speciesByFamily: Record<string, Species[]> = {};
  for (const species of speciesSeen) {
    const family = species.family ?? UNGROUPED_FAMILY;
    (speciesByFamily[family] ??= []).push(species);
  }
  for (const list of Object.values(speciesByFamily)) {
    list.sort((a, b) => a.common_name.localeCompare(b.common_name));
  }
  const familyNames = Object.keys(speciesByFamily).sort((a, b) => a.localeCompare(b));

  return (
    <ThemedView style={styles.container}>
      <View style={styles.tabBar}>
        <Pressable style={styles.tabButtonWrapper} onPress={() => setActivePanel('species')}>
          <ThemedView
            type="backgroundElement"
            style={[styles.tabButton, activePanel === 'species' && styles.tabButtonActive]}>
            <ThemedText style={activePanel === 'species' && styles.tabButtonTextActive}>
              Species Seen
            </ThemedText>
          </ThemedView>
        </Pressable>

        <Pressable style={styles.tabButtonWrapper} onPress={() => setActivePanel('sightings')}>
          <ThemedView
            type="backgroundElement"
            style={[styles.tabButton, activePanel === 'sightings' && styles.tabButtonActive]}>
            <ThemedText style={activePanel === 'sightings' && styles.tabButtonTextActive}>
              Sightings Log
            </ThemedText>
          </ThemedView>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: Spacing.four,
          paddingBottom: insets.bottom + BottomTabInset,
        }}>
        {activePanel === 'species' ? (
          isLoading ? (
            <ThemedText themeColor="textSecondary">Loading...</ThemedText>
          ) : speciesSeen.length === 0 ? (
            <ThemedText themeColor="textSecondary">No species seen yet.</ThemedText>
          ) : (
            familyNames.map((family) => (
              <View key={family} style={styles.section}>
                <ThemedText style={styles.familyHeader}>{family}</ThemedText>
                {speciesByFamily[family].map((species) => (
                  <Link
                    key={species.id}
                    href={getSpeciesHref({ speciesId: species.id, panel: 'species' })}
                    asChild>
                    <Pressable style={({ pressed }) => pressed && styles.pressed}>
                      <ThemedView type="backgroundElement" style={styles.row}>
                        <ThemedText>{species.common_name}</ThemedText>
                        {species.scientific_name && (
                          <ThemedText
                            type="small"
                            themeColor="textSecondary"
                            style={styles.scientificName}>
                            {species.scientific_name}
                          </ThemedText>
                        )}
                      </ThemedView>
                    </Pressable>
                  </Link>
                ))}
              </View>
            ))
          )
        ) : isLoading ? (
          <ThemedText themeColor="textSecondary">Loading...</ThemedText>
        ) : sightings.length === 0 ? (
          <ThemedText themeColor="textSecondary">No sightings logged yet.</ThemedText>
        ) : (
          sightings.map((sighting) =>
            sighting.species ? (
              <Link
                key={sighting.id}
                href={getSpeciesHref({
                  speciesId: sighting.species.id,
                  panel: 'sightings',
                  sightedAt: sighting.sighted_at,
                  sightingId: sighting.id,
                })}
                asChild>
                <Pressable style={({ pressed }) => pressed && styles.pressed}>
                  <ThemedView type="backgroundElement" style={styles.row}>
                    <ThemedText>{sighting.species.common_name}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary" style={styles.sightingDate}>
                      {new Date(sighting.sighted_at).toLocaleDateString()}
                    </ThemedText>
                  </ThemedView>
                </Pressable>
              </Link>
            ) : (
              <ThemedView key={sighting.id} type="backgroundElement" style={styles.row}>
                <ThemedText>Unknown species</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.sightingDate}>
                  {new Date(sighting.sighted_at).toLocaleDateString()}
                </ThemedText>
              </ThemedView>
            )
          )
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    gap: Spacing.two,
    padding: Spacing.four,
    paddingBottom: Spacing.two,
  },
  tabButtonWrapper: {
    flex: 1,
  },
  tabButton: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  tabButtonActive: {
    backgroundColor: '#173F2E',
  },
  tabButtonTextActive: {
    color: '#FFFFFF',
  },
  section: {
    marginBottom: Spacing.five,
  },
  familyHeader: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: Spacing.two,
  },
  row: {
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    marginBottom: Spacing.two,
  },
  scientificName: {
    marginTop: Spacing.half,
    fontStyle: 'italic',
  },
  sightingDate: {
    marginTop: Spacing.half,
  },
  pressed: {
    opacity: 0.7,
  },
});

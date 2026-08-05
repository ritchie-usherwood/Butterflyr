import { Image } from 'expo-image';
import { Link, useRouter, type Href } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getButterflyImage } from '@/constants/butterfly-images';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '../../supabaseClient';

export type SpeciesDetail = {
  common_name: string;
  scientific_name: string | null;
  family: string | null;
};

type SpeciesDetailScreenProps = {
  speciesId: string;
  backLabel: string;
  getBackHref: (species: SpeciesDetail | null) => Href;
  showLogButton?: boolean;
  sightedAt?: string;
  sightingId?: string;
  friendName?: string;
  friendHref?: Href;
};

function formatDateTime(value: string) {
  const date = new Date(value);
  return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export function SpeciesDetailScreen({
  speciesId,
  backLabel,
  getBackHref,
  showLogButton,
  sightedAt,
  sightingId,
  friendName,
  friendHref,
}: SpeciesDetailScreenProps) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const router = useRouter();
  const { session } = useAuth();
  const [species, setSpecies] = useState<SpeciesDetail | null>(null);
  const [isLogging, setIsLogging] = useState(false);
  const [justLogged, setJustLogged] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const imageSource = species ? getButterflyImage(species.common_name) : undefined;

  const handleLog = async () => {
    if (!session || isLogging || justLogged) return;
    setIsLogging(true);

    const { error } = await supabase.from('sightings').insert({
      user_id: session.user.id,
      species_id: Number(speciesId),
      sighted_at: new Date().toISOString(),
    });

    setIsLogging(false);

    if (error) {
      Alert.alert('Error logging sighting', error.message);
      return;
    }

    setJustLogged(true);
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(getBackHref(species));
    }
  };

  const handleConfirmDelete = async () => {
    if (!sightingId || isDeleting) return;
    setIsDeleting(true);
    const { error } = await supabase.from('sightings').delete().eq('id', sightingId);
    setIsDeleting(false);

    if (error) {
      Alert.alert('Error deleting sighting', error.message);
      return;
    }

    router.back();
  };

  useEffect(() => {
    let cancelled = false;
    setJustLogged(false);
    setIsConfirmingDelete(false);

    supabase
      .from('species')
      .select('common_name, scientific_name, family')
      .eq('id', speciesId)
      .single()
      .then(({ data }) => {
        if (!cancelled && data) setSpecies(data);
      });

    return () => {
      cancelled = true;
    };
  }, [speciesId]);

  return (
    <ThemedView style={styles.container}>
      <Pressable
        hitSlop={12}
        onPress={handleBack}
        style={({ pressed }) => [
          styles.backButton,
          { top: insets.top + Spacing.five },
          pressed && styles.pressed,
        ]}>
        <SymbolView
          name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
          size={22}
          weight="semibold"
          tintColor={theme.text}
        />
        <ThemedText includeFontPadding={false} style={styles.backButtonText}>
          {backLabel}
        </ThemedText>
      </Pressable>

      <ThemedView style={[styles.content, { paddingTop: insets.top + Spacing.six * 2 }]}>
        {species ? (
          <>
            {imageSource && <Image source={imageSource} style={styles.image} contentFit="cover" />}
            <ThemedText type="subtitle" style={styles.commonName}>
              {species.common_name}
            </ThemedText>
            {species.scientific_name && (
              <ThemedText themeColor="textSecondary" style={styles.scientificName}>
                {species.scientific_name}
              </ThemedText>
            )}
            {sightedAt && (
              <ThemedText themeColor="textSecondary" style={styles.sightedAt}>
                Sighted {formatDateTime(sightedAt)}
              </ThemedText>
            )}
            {friendName && friendHref && (
              <Link href={friendHref} asChild>
                <Pressable style={({ pressed }) => pressed && styles.pressed}>
                  <ThemedView type="backgroundElement" style={styles.logButton}>
                    <ThemedText>{friendName}</ThemedText>
                  </ThemedView>
                </Pressable>
              </Link>
            )}
            {showLogButton && (
              <Pressable
                disabled={isLogging || justLogged}
                onPress={handleLog}
                style={({ pressed }) => pressed && styles.pressed}>
                <ThemedView
                  type="backgroundElement"
                  style={[styles.logButton, justLogged && styles.logButtonActive]}>
                  {isLogging ? (
                    <ActivityIndicator color={theme.text} />
                  ) : (
                    <ThemedText style={justLogged && styles.logButtonTextActive}>
                      {justLogged ? 'Logged' : 'Log'}
                    </ThemedText>
                  )}
                </ThemedView>
              </Pressable>
            )}
          </>
        ) : (
          <ThemedText themeColor="textSecondary">Loading...</ThemedText>
        )}
      </ThemedView>

      {sightingId &&
        (isConfirmingDelete ? (
          <View style={[styles.confirmRow, { marginBottom: insets.bottom + Spacing.six }]}>
            <Pressable
              disabled={isDeleting}
              onPress={() => setIsConfirmingDelete(false)}
              style={({ pressed }) => [styles.confirmButtonWrapper, pressed && styles.pressed]}>
              <ThemedView type="backgroundElement" style={styles.logButton}>
                <ThemedText>Cancel</ThemedText>
              </ThemedView>
            </Pressable>

            <Pressable
              disabled={isDeleting}
              onPress={handleConfirmDelete}
              style={({ pressed }) => [styles.confirmButtonWrapper, pressed && styles.pressed]}>
              <ThemedView type="backgroundElement" style={[styles.logButton, styles.logButtonActive]}>
                {isDeleting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <ThemedText style={styles.logButtonTextActive}>Delete</ThemedText>
                )}
              </ThemedView>
            </Pressable>
          </View>
        ) : (
          <Pressable
            style={({ pressed }) => [
              styles.deleteButtonWrapper,
              { marginBottom: insets.bottom + Spacing.six },
              pressed && styles.pressed,
            ]}
            onPress={() => setIsConfirmingDelete(true)}>
            <ThemedView type="backgroundElement" style={styles.logButton}>
              <ThemedText>Delete Sighting</ThemedText>
            </ThemedView>
          </Pressable>
        ))}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backButton: {
    position: 'absolute',
    left: Spacing.three,
    zIndex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.half,
  },
  backButtonText: {
    fontSize: 16,
    lineHeight: 22,
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
  },
  image: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: Spacing.three,
    marginBottom: Spacing.four,
  },
  commonName: {
    textAlign: 'center',
  },
  scientificName: {
    fontStyle: 'italic',
    marginTop: Spacing.one,
  },
  sightedAt: {
    marginTop: Spacing.two,
  },
  logButton: {
    alignItems: 'center',
    marginTop: Spacing.five,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: Spacing.three,
  },
  logButtonActive: {
    backgroundColor: '#173F2E',
  },
  logButtonTextActive: {
    color: '#FFFFFF',
  },
  deleteButtonWrapper: {
    alignSelf: 'center',
    marginTop: 'auto',
  },
  confirmRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: 'auto',
    paddingHorizontal: Spacing.four,
  },
  confirmButtonWrapper: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
});

import { useLocalSearchParams } from 'expo-router';

import { SpeciesDetailScreen } from '@/components/species-detail-screen';

export default function MySpeciesDetailRoute() {
  const { speciesId, panel, sightedAt, sightingId } = useLocalSearchParams<{
    speciesId: string;
    panel?: string;
    sightedAt?: string;
    sightingId?: string;
  }>();

  return (
    <SpeciesDetailScreen
      speciesId={speciesId}
      backLabel="Back to Species and Sightings"
      getBackHref={() => ({
        pathname: '/profile/species-sightings',
        params: panel ? { panel } : {},
      })}
      sightedAt={sightedAt}
      sightingId={sightingId}
    />
  );
}

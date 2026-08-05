import { useLocalSearchParams } from 'expo-router';

import { SpeciesDetailScreen } from '@/components/species-detail-screen';

export default function BookSpeciesDetailRoute() {
  const { id, query } = useLocalSearchParams<{ id: string; query?: string }>();

  return (
    <SpeciesDetailScreen
      speciesId={id}
      backLabel="Back to Book"
      getBackHref={(species) => ({
        pathname: '/book',
        params: query ? { query } : species?.family ? { family: species.family } : {},
      })}
    />
  );
}

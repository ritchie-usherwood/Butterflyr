import { useLocalSearchParams } from 'expo-router';

import { SpeciesDetailScreen } from '@/components/species-detail-screen';

export default function LogSpeciesDetailRoute() {
  const { id, query } = useLocalSearchParams<{ id: string; query?: string }>();

  return (
    <SpeciesDetailScreen
      speciesId={id}
      backLabel="Back to Log"
      getBackHref={() => ({ pathname: '/log', params: query ? { query } : {} })}
      showLogButton
    />
  );
}

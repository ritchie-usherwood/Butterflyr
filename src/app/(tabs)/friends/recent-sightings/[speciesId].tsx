import { useLocalSearchParams } from 'expo-router';

import { SpeciesDetailScreen } from '@/components/species-detail-screen';

export default function RecentSightingSpeciesDetailRoute() {
  const { speciesId, sightedAt, friendId, friendName } = useLocalSearchParams<{
    speciesId: string;
    sightedAt?: string;
    friendId?: string;
    friendName?: string;
  }>();

  return (
    <SpeciesDetailScreen
      speciesId={speciesId}
      backLabel="Back to Recent Sightings"
      getBackHref={() => '/friends/recent-sightings'}
      sightedAt={sightedAt}
      friendName={friendName}
      friendHref={friendId ? { pathname: '/friends/[id]', params: { id: friendId } } : undefined}
    />
  );
}

import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { SpeciesDetailScreen } from '@/components/species-detail-screen';
import { supabase } from '../../../../../../supabaseClient';

export default function FriendSpeciesDetailRoute() {
  const { id, speciesId, panel, sightedAt } = useLocalSearchParams<{
    id: string;
    speciesId: string;
    panel?: string;
    sightedAt?: string;
  }>();

  const [friendName, setFriendName] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    supabase
      .from('profiles')
      .select('username, display_name')
      .eq('id', id)
      .single()
      .then(({ data }) => {
        if (!cancelled && data) setFriendName(data.display_name || data.username);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <SpeciesDetailScreen
      speciesId={speciesId}
      backLabel="Back to Species and Sightings"
      getBackHref={() => ({
        pathname: '/friends/[id]/species-sightings',
        params: panel ? { id, panel } : { id },
      })}
      sightedAt={sightedAt}
      friendName={friendName ?? undefined}
      friendHref={{ pathname: '/friends/[id]', params: { id } }}
    />
  );
}

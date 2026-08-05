import { useLocalSearchParams } from 'expo-router';

import { SpeciesSightingsPanels } from '@/components/species-sightings-panels';

export default function FriendSpeciesSightingsScreen() {
  const { id, panel } = useLocalSearchParams<{ id: string; panel?: string }>();

  return (
    <SpeciesSightingsPanels
      userId={id}
      focusPanel={panel === 'species' || panel === 'sightings' ? panel : undefined}
      getSpeciesHref={({ speciesId, panel: p, sightedAt }) => ({
        pathname: '/friends/[id]/species-sightings/[speciesId]',
        params: { id, speciesId: String(speciesId), panel: p, sightedAt },
      })}
    />
  );
}

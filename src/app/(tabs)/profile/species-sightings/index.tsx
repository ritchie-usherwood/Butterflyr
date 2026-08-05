import { useLocalSearchParams } from 'expo-router';

import { SpeciesSightingsPanels } from '@/components/species-sightings-panels';
import { useAuth } from '@/hooks/use-auth';

export default function MySpeciesSightingsScreen() {
  const { panel } = useLocalSearchParams<{ panel?: string }>();
  const { session } = useAuth();

  if (!session) return null;

  return (
    <SpeciesSightingsPanels
      userId={session.user.id}
      focusPanel={panel === 'species' || panel === 'sightings' ? panel : undefined}
      getSpeciesHref={({ speciesId, panel: p, sightedAt, sightingId }) => ({
        pathname: '/profile/species-sightings/[speciesId]',
        params: { speciesId: String(speciesId), panel: p, sightedAt, sightingId },
      })}
    />
  );
}

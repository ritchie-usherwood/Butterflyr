import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAuth } from '@/hooks/use-auth';
import { supabase } from '../../supabaseClient';

export type Species = {
  id: number;
  common_name: string;
  scientific_name: string | null;
  family: string | null;
};

export type FriendProfile = {
  id: string;
  username: string;
  display_name: string | null;
};

export type FriendSighting = {
  id: string;
  user_id: string;
  sighted_at: string;
  species: Species | null;
};

export function useFriendsRecentSightings(limit: number) {
  const { session } = useAuth();
  const myId = session?.user.id;

  const [sightings, setSightings] = useState<FriendSighting[]>([]);
  const [friendsById, setFriendsById] = useState<Record<string, FriendProfile>>({});
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!myId) return;
      let cancelled = false;
      setIsLoading(true);

      supabase
        .from('friendships')
        .select(
          'requester_id, addressee_id, requester:requester_id(id, username, display_name), addressee:addressee_id(id, username, display_name)'
        )
        .eq('status', 'accepted')
        .or(`requester_id.eq.${myId},addressee_id.eq.${myId}`)
        .then(({ data, error }) => {
          if (cancelled || error || !data) return;

          const friends: Record<string, FriendProfile> = {};
          for (const f of data as unknown as {
            requester_id: string;
            addressee_id: string;
            requester: FriendProfile | null;
            addressee: FriendProfile | null;
          }[]) {
            const other = f.requester_id === myId ? f.addressee : f.requester;
            if (other) friends[other.id] = other;
          }
          setFriendsById(friends);

          const friendIds = Object.keys(friends);
          if (friendIds.length === 0) {
            setSightings([]);
            setIsLoading(false);
            return;
          }

          supabase
            .from('sightings')
            .select(
              'id, user_id, sighted_at, species:species_id(id, common_name, scientific_name, family)'
            )
            .in('user_id', friendIds)
            .order('sighted_at', { ascending: false })
            .limit(limit)
            .then(({ data: sightingsData, error: sightingsError }) => {
              if (cancelled) return;
              setIsLoading(false);
              if (sightingsError || !sightingsData) return;
              setSightings(sightingsData as unknown as FriendSighting[]);
            });
        });

      return () => {
        cancelled = true;
      };
    }, [myId, limit])
  );

  return { sightings, friendsById, isLoading };
}

export const dynamic = 'force-dynamic';

import { redirect } from 'next/navigation';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { TripWithDetails, DestinationOption } from '@/lib/types';
import TripDashboard from '@/components/TripDashboard';

export default async function TripPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await getSupabaseServerClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/auth?redirectedFrom=/trips/${id}`);
  }

  // Fetch trip
  const { data: trip, error: tripError } = await supabase
    .from('trips')
    .select('*')
    .eq('id', id)
    .single();

  if (tripError || !trip) {
    redirect('/');
  }

  // Check membership
  const { data: existingMember } = await supabase
    .from('members')
    .select('*')
    .eq('trip_id', id)
    .eq('user_id', user.id)
    .single();

  // Auto-join if not a member
  if (!existingMember) {
    await supabase.from('members').insert({
      trip_id: id,
      user_id: user.id,
      name: user.user_metadata?.name || null,
      role: 'member',
      commitment: 'pending',
    });
  }

  // Fetch members
  const { data: members } = await supabase
    .from('members')
    .select('*')
    .eq('trip_id', id)
    .order('joined_at', { ascending: true });

  // Fetch locked destination if any
  let lockedDestination: DestinationOption | null = null;
  if (trip.locked_destination_id) {
    const { data: dest } = await supabase
      .from('destination_options')
      .select('*')
      .eq('id', trip.locked_destination_id)
      .single();
    lockedDestination = dest || null;
  }

  const tripWithDetails: TripWithDetails = {
    ...trip,
    members: members || [],
    lockedDestination,
  };

  return (
    <TripDashboard
      initialTrip={tripWithDetails}
      currentUserId={user.id}
      currentUserName={user.user_metadata?.name || null}
    />
  );
}

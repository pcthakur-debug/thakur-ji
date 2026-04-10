'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { DestinationOption, DestinationVote, Member } from '@/lib/types';
import { ChevronLeft, MapPin, Plus, Check, Lock, IndianRupee, Sun, X } from 'lucide-react';

export default function DestinationsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const supabase = getSupabaseBrowserClient();

  const [destinations, setDestinations] = useState<DestinationOption[]>([]);
  const [votes, setVotes] = useState<DestinationVote[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [myVote, setMyVote] = useState<string | null>(null);
  const [isOrganizer, setIsOrganizer] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [lockedDestId, setLockedDestId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDest, setNewDest] = useState({ name: '', photo_url: '', budget_min: '', budget_max: '', weather_tag: '' });
  const [addingDest, setAddingDest] = useState(false);

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace(`/auth?redirectedFrom=/trips/${id}/destinations`); return; }
      setUserId(user.id);

      const { data: trip } = await supabase.from('trips').select('*').eq('id', id).single();
      setIsOrganizer(trip?.organizer_id === user.id);
      setLockedDestId(trip?.locked_destination_id || null);

      const [{ data: destsData }, { data: votesData }, { data: membersData }] = await Promise.all([
        supabase.from('destination_options').select('*').eq('trip_id', id).order('created_at'),
        supabase.from('destination_votes').select('*').eq('trip_id', id),
        supabase.from('members').select('*').eq('trip_id', id),
      ]);

      setDestinations(destsData || []);
      setVotes(votesData || []);
      setMembers(membersData || []);

      const myVoteRow = (votesData || []).find((v: DestinationVote) => v.user_id === user.id);
      setMyVote(myVoteRow?.option_id || null);

      setLoading(false);
    }
    init();

    const channel = supabase
      .channel(`destinations-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'destination_votes', filter: `trip_id=eq.${id}` }, async () => {
        const { data } = await supabase.from('destination_votes').select('*').eq('trip_id', id);
        setVotes(data || []);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'destination_options', filter: `trip_id=eq.${id}` }, async () => {
        const { data } = await supabase.from('destination_options').select('*').eq('trip_id', id).order('created_at');
        setDestinations(data || []);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [id]);

  async function vote(optionId: string) {
    if (!userId || voting) return;
    setVoting(true);

    if (myVote === optionId) {
      // Unvote
      await supabase.from('destination_votes').delete().eq('trip_id', id).eq('user_id', userId);
      setMyVote(null);
    } else {
      await supabase.from('destination_votes').upsert({
        trip_id: id,
        user_id: userId,
        option_id: optionId,
        voted_at: new Date().toISOString(),
      }, { onConflict: 'trip_id,user_id' });
      setMyVote(optionId);
    }

    const { data } = await supabase.from('destination_votes').select('*').eq('trip_id', id);
    setVotes(data || []);
    setVoting(false);
  }

  async function lockDestination(optionId: string) {
    await supabase.from('trips').update({
      locked_destination_id: optionId,
      stage: 'budget',
    }).eq('id', id);
    setLockedDestId(optionId);
  }

  async function addDestination() {
    if (!newDest.name.trim() || !userId) return;
    setAddingDest(true);
    const { data } = await supabase.from('destination_options').insert({
      trip_id: id,
      name: newDest.name.trim(),
      photo_url: newDest.photo_url || null,
      budget_min: newDest.budget_min ? parseInt(newDest.budget_min) : null,
      budget_max: newDest.budget_max ? parseInt(newDest.budget_max) : null,
      weather_tag: newDest.weather_tag || null,
      created_by: userId,
    }).select().single();

    if (data) setDestinations(prev => [...prev, data]);
    setNewDest({ name: '', photo_url: '', budget_min: '', budget_max: '', weather_tag: '' });
    setShowAddForm(false);
    setAddingDest(false);
  }

  function getVoteCount(optionId: string): number {
    return votes.filter(v => v.option_id === optionId).length;
  }

  const totalVotes = votes.length;
  const totalMembers = members.length;
  const votedCount = new Set(votes.map(v => v.user_id)).size;

  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading...</div>;

  const lockedDest = lockedDestId ? destinations.find(d => d.id === lockedDestId) : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-md mx-auto px-4 py-4 flex items-center gap-3">
          <Link href={`/trips/${id}`} className="text-gray-500 hover:text-gray-700">
            <ChevronLeft size={24} />
          </Link>
          <div className="flex items-center gap-2">
            <MapPin size={18} className="text-indigo-600" />
            <span className="font-bold text-gray-900">Vote Destination</span>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 py-6 pb-8 space-y-4">
        {/* Locked banner */}
        {lockedDest && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
            <Lock size={18} className="text-emerald-500 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-emerald-800">Destination Locked!</p>
              <p className="text-sm text-emerald-600 mt-0.5">{lockedDest.name}</p>
            </div>
          </div>
        )}

        {/* Vote progress */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">Votes submitted</span>
            <span className="text-sm font-semibold text-gray-900">{votedCount} / {totalMembers}</span>
          </div>
          <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all"
              style={{ width: totalMembers > 0 ? `${(votedCount / totalMembers) * 100}%` : '0%' }}
            />
          </div>
        </div>

        {/* Destinations */}
        <div className="space-y-3">
          {destinations.map(dest => {
            const voteCount = getVoteCount(dest.id);
            const isVoted = myVote === dest.id;
            const isLocked = lockedDestId === dest.id;
            const voteRatio = totalMembers > 0 ? voteCount / totalMembers : 0;

            return (
              <button
                key={dest.id}
                onClick={() => !lockedDestId && vote(dest.id)}
                disabled={!!lockedDestId || voting}
                className={`w-full text-left rounded-2xl overflow-hidden shadow-sm transition-all ${
                  isLocked
                    ? 'ring-2 ring-emerald-500 bg-white'
                    : isVoted
                    ? 'ring-2 ring-indigo-500 bg-white'
                    : 'bg-white hover:shadow-md'
                } ${lockedDestId ? 'cursor-default' : 'cursor-pointer'}`}
              >
                {/* Photo */}
                {dest.photo_url ? (
                  <div className="h-36 bg-gray-100 overflow-hidden">
                    <img
                      src={dest.photo_url}
                      alt={dest.name}
                      className="w-full h-full object-cover"
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  </div>
                ) : (
                  <div className="h-24 bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
                    <MapPin size={32} className="text-indigo-300" />
                  </div>
                )}

                <div className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-gray-900 text-base">{dest.name}</h3>
                    <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 ml-2 ${
                      isLocked ? 'border-emerald-500 bg-emerald-500' : isVoted ? 'border-indigo-600 bg-indigo-600' : 'border-gray-200'
                    }`}>
                      {(isVoted || isLocked) && <Check size={14} className="text-white" />}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-3">
                    {dest.weather_tag && (
                      <span className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded-full">
                        <Sun size={11} /> {dest.weather_tag}
                      </span>
                    )}
                    {(dest.budget_min || dest.budget_max) && (
                      <span className="flex items-center gap-1 text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded-full">
                        <IndianRupee size={11} />
                        {dest.budget_min && dest.budget_max
                          ? `₹${dest.budget_min.toLocaleString()}–${dest.budget_max.toLocaleString()}/day`
                          : dest.budget_min ? `From ₹${dest.budget_min.toLocaleString()}/day` : `Up to ₹${dest.budget_max?.toLocaleString()}/day`}
                      </span>
                    )}
                  </div>

                  {/* Vote bar */}
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${isLocked ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                        style={{ width: `${voteRatio * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-500 font-medium">
                      {voteCount} vote{voteCount !== 1 ? 's' : ''}
                    </span>
                    {isOrganizer && !lockedDestId && (
                      <button
                        onClick={e => { e.stopPropagation(); lockDestination(dest.id); }}
                        className="flex items-center gap-1 text-xs font-semibold text-white bg-indigo-600 px-2.5 py-1.5 rounded-full hover:bg-indigo-700"
                      >
                        <Lock size={11} /> Lock
                      </button>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Add destination form */}
        {showAddForm ? (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Add Destination</h3>
              <button onClick={() => setShowAddForm(false)} className="text-gray-400">
                <X size={20} />
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Destination name *"
                value={newDest.name}
                onChange={e => setNewDest(p => ({ ...p, name: e.target.value }))}
                className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm outline-none focus:border-indigo-400"
              />
              <input
                type="url"
                placeholder="Photo URL (optional)"
                value={newDest.photo_url}
                onChange={e => setNewDest(p => ({ ...p, photo_url: e.target.value }))}
                className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm outline-none focus:border-indigo-400"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Budget min/day"
                  value={newDest.budget_min}
                  onChange={e => setNewDest(p => ({ ...p, budget_min: e.target.value }))}
                  className="flex-1 border border-gray-200 rounded-xl px-3 py-3 text-sm outline-none focus:border-indigo-400"
                />
                <input
                  type="number"
                  placeholder="Budget max/day"
                  value={newDest.budget_max}
                  onChange={e => setNewDest(p => ({ ...p, budget_max: e.target.value }))}
                  className="flex-1 border border-gray-200 rounded-xl px-3 py-3 text-sm outline-none focus:border-indigo-400"
                />
              </div>
              <input
                type="text"
                placeholder="Weather tag (e.g. Sunny, Tropical)"
                value={newDest.weather_tag}
                onChange={e => setNewDest(p => ({ ...p, weather_tag: e.target.value }))}
                className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm outline-none focus:border-indigo-400"
              />
              <button
                onClick={addDestination}
                disabled={!newDest.name.trim() || addingDest}
                className="w-full bg-indigo-600 text-white py-3 rounded-full text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {addingDest ? 'Adding...' : 'Add Destination'}
              </button>
            </div>
          </div>
        ) : (
          !lockedDestId && (
            <button
              onClick={() => setShowAddForm(true)}
              className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-gray-200 text-gray-500 py-4 rounded-2xl hover:border-indigo-300 hover:text-indigo-500 transition-colors"
            >
              <Plus size={18} />
              Add a destination
            </button>
          )
        )}
      </div>
    </div>
  );
}

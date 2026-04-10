'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { Member, Trip } from '@/lib/types';
import { ChevronLeft, Users, Check, X, HelpCircle, Share2 } from 'lucide-react';

type Commitment = 'yes' | 'no' | 'maybe';

export default function CommitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const supabase = getSupabaseBrowserClient();

  const [trip, setTrip] = useState<Trip | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [myCommitment, setMyCommitment] = useState<Commitment | null>(null);
  const [isOrganizer, setIsOrganizer] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace(`/auth?redirectedFrom=/trips/${id}/commit`); return; }
      setUserId(user.id);

      const [{ data: tripData }, { data: membersData }] = await Promise.all([
        supabase.from('trips').select('*').eq('id', id).single(),
        supabase.from('members').select('*').eq('trip_id', id).order('joined_at'),
      ]);

      setTrip(tripData);
      setMembers(membersData || []);
      setIsOrganizer(tripData?.organizer_id === user.id);

      const myMember = (membersData || []).find((m: Member) => m.user_id === user.id);
      if (myMember?.commitment && myMember.commitment !== 'pending') {
        setMyCommitment(myMember.commitment as Commitment);
      }

      setLoading(false);
    }
    init();

    const channel = supabase
      .channel(`commit-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members', filter: `trip_id=eq.${id}` }, async () => {
        const { data } = await supabase.from('members').select('*').eq('trip_id', id).order('joined_at');
        setMembers(data || []);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [id]);

  async function commit(commitment: Commitment) {
    if (!userId || submitting) return;
    setSubmitting(true);
    setMyCommitment(commitment);

    await supabase.from('members').update({ commitment }).eq('trip_id', id).eq('user_id', userId);

    // If all members committed, mark trip as done
    if (commitment === 'yes') {
      const { data: updatedMembers } = await supabase.from('members').select('*').eq('trip_id', id);
      const allIn = (updatedMembers || []).every((m: Member) => m.commitment === 'yes');
      if (allIn && isOrganizer) {
        await supabase.from('trips').update({ stage: 'done', status: 'planning' }).eq('id', id);
      }
    }

    setSubmitting(false);
  }

  const committedYes = members.filter(m => m.commitment === 'yes');
  const committedMaybe = members.filter(m => m.commitment === 'maybe');
  const committedNo = members.filter(m => m.commitment === 'no');
  const pending = members.filter(m => !m.commitment || m.commitment === 'pending');
  const totalMembers = members.length;
  const progressPct = totalMembers > 0 ? (committedYes.length / totalMembers) * 100 : 0;

  const maybeMembers = members.filter(m => m.commitment === 'maybe' || !m.commitment || m.commitment === 'pending');

  function getNudgeMessage(): string {
    if (!trip) return '';
    const maybeNames = maybeMembers.map(m => m.name || 'someone').join(', ');
    return `Hey ${maybeNames}! Are you in for ${trip.name}? We need your commitment to confirm the trip. Click here: ${window.location.origin}/trips/${id}/commit`;
  }

  function shareNudge() {
    const msg = getNudgeMessage();
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-md mx-auto px-4 py-4 flex items-center gap-3">
          <Link href={`/trips/${id}`} className="text-gray-500 hover:text-gray-700">
            <ChevronLeft size={24} />
          </Link>
          <div className="flex items-center gap-2">
            <Users size={18} className="text-indigo-600" />
            <span className="font-bold text-gray-900">Commitment</span>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 py-6 space-y-4">
        {/* Big question */}
        <div className="bg-white rounded-2xl p-6 shadow-sm text-center">
          <p className="text-xs font-semibold text-indigo-500 uppercase tracking-wide mb-2">Are you in?</p>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">{trip?.name}</h1>
          {trip?.rough_month && (
            <p className="text-gray-400 text-sm mb-6">{trip.rough_month}</p>
          )}

          {/* Three big buttons */}
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={() => commit('yes')}
              disabled={submitting}
              className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${
                myCommitment === 'yes'
                  ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg scale-105'
                  : 'border-gray-200 text-gray-600 hover:border-emerald-300 hover:bg-emerald-50'
              }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                myCommitment === 'yes' ? 'bg-white/20' : 'bg-emerald-100'
              }`}>
                <Check size={20} className={myCommitment === 'yes' ? 'text-white' : 'text-emerald-600'} />
              </div>
              <span className="text-xs font-semibold">Yes, I'm In!</span>
            </button>

            <button
              onClick={() => commit('maybe')}
              disabled={submitting}
              className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${
                myCommitment === 'maybe'
                  ? 'bg-amber-500 border-amber-500 text-white shadow-lg scale-105'
                  : 'border-gray-200 text-gray-600 hover:border-amber-300 hover:bg-amber-50'
              }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                myCommitment === 'maybe' ? 'bg-white/20' : 'bg-amber-100'
              }`}>
                <HelpCircle size={20} className={myCommitment === 'maybe' ? 'text-white' : 'text-amber-600'} />
              </div>
              <span className="text-xs font-semibold">Maybe</span>
            </button>

            <button
              onClick={() => commit('no')}
              disabled={submitting}
              className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${
                myCommitment === 'no'
                  ? 'bg-red-500 border-red-500 text-white shadow-lg scale-105'
                  : 'border-gray-200 text-gray-600 hover:border-red-300 hover:bg-red-50'
              }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                myCommitment === 'no' ? 'bg-white/20' : 'bg-red-100'
              }`}>
                <X size={20} className={myCommitment === 'no' ? 'text-white' : 'text-red-500'} />
              </div>
              <span className="text-xs font-semibold">Can't Make It</span>
            </button>
          </div>
        </div>

        {/* Progress ring area */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-4">
            {/* Ring */}
            <div className="relative w-16 h-16 shrink-0">
              <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="26" fill="none" stroke="#f3f4f6" strokeWidth="6" />
                <circle
                  cx="32" cy="32" r="26"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="6"
                  strokeDasharray={`${2 * Math.PI * 26}`}
                  strokeDashoffset={`${2 * Math.PI * 26 * (1 - progressPct / 100)}`}
                  className="transition-all duration-500"
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-sm font-bold text-gray-900">{committedYes.length}</span>
              </div>
            </div>
            <div>
              <p className="font-semibold text-gray-900">{committedYes.length} / {totalMembers} committed</p>
              <p className="text-sm text-gray-400">
                {committedMaybe.length > 0 && `${committedMaybe.length} maybe · `}
                {committedNo.length > 0 && `${committedNo.length} can't make it · `}
                {pending.length > 0 && `${pending.length} pending`}
              </p>
            </div>
          </div>
        </div>

        {/* Member roster */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <h2 className="font-semibold text-gray-900 mb-3">Team Status</h2>
          <div className="space-y-2.5">
            {members.map(member => {
              const commitmentConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
                yes: { label: "In!", color: "bg-emerald-100 text-emerald-700", icon: <Check size={12} /> },
                no: { label: "Can't make it", color: "bg-red-100 text-red-600", icon: <X size={12} /> },
                maybe: { label: "Maybe", color: "bg-amber-100 text-amber-700", icon: <HelpCircle size={12} /> },
                pending: { label: "Pending", color: "bg-gray-100 text-gray-400", icon: null },
              };

              const config = commitmentConfig[member.commitment || 'pending'];
              const initial = (member.name || 'A').charAt(0).toUpperCase();
              const isMe = member.user_id === userId;

              return (
                <div key={member.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold ${
                      member.commitment === 'yes' ? 'bg-emerald-100 text-emerald-700' :
                      member.commitment === 'no' ? 'bg-red-100 text-red-600' :
                      member.commitment === 'maybe' ? 'bg-amber-100 text-amber-700' :
                      'bg-gray-100 text-gray-500'
                    }`}>
                      {initial}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {member.name || 'Anonymous'}
                        {isMe && <span className="text-gray-400 font-normal"> (you)</span>}
                      </p>
                      {member.role === 'organizer' && (
                        <p className="text-xs text-indigo-400">Organizer</p>
                      )}
                    </div>
                  </div>
                  <span className={`flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${config.color}`}>
                    {config.icon}
                    {config.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Organizer nudge */}
        {isOrganizer && maybeMembers.length > 0 && (
          <div className="bg-indigo-50 rounded-2xl p-4">
            <p className="text-sm font-semibold text-indigo-700 mb-1">Nudge the maybes</p>
            <p className="text-sm text-indigo-600 mb-3">
              {maybeMembers.length} member{maybeMembers.length > 1 ? 's' : ''} still haven't committed.
            </p>
            <button
              onClick={shareNudge}
              className="flex items-center gap-2 bg-white border border-indigo-200 text-indigo-700 px-4 py-2.5 rounded-full text-sm font-semibold hover:bg-indigo-100 transition-colors"
            >
              <Share2 size={14} />
              Send WhatsApp reminder
            </button>
          </div>
        )}

        {/* All confirmed! */}
        {committedYes.length === totalMembers && totalMembers > 0 && (
          <div className="bg-emerald-500 rounded-2xl p-6 text-center">
            <p className="text-3xl mb-2">🎉</p>
            <p className="text-white font-bold text-lg">Everyone's in!</p>
            <p className="text-emerald-100 text-sm mt-1">Trip confirmed. Time to plan the details!</p>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { TripWithDetails, Member, TripStage } from '@/lib/types';
import {
  MapPin, Calendar, Users, IndianRupee, CheckCircle,
  Circle, ArrowRight, Share2, Copy, ChevronLeft, Check
} from 'lucide-react';

interface Props {
  initialTrip: TripWithDetails;
  currentUserId: string;
  currentUserName: string | null;
}

const STAGES: { key: TripStage; label: string; icon: React.ReactNode; path: string }[] = [
  { key: 'dates', label: 'Align Dates', icon: <Calendar size={16} />, path: 'dates' },
  { key: 'destinations', label: 'Vote Destination', icon: <MapPin size={16} />, path: 'destinations' },
  { key: 'budget', label: 'Budget Check', icon: <IndianRupee size={16} />, path: 'budget' },
  { key: 'commitment', label: 'Team Commitment', icon: <Users size={16} />, path: 'commit' },
  { key: 'done', label: 'Trip Confirmed!', icon: <CheckCircle size={16} />, path: '' },
];

const STAGE_ORDER: TripStage[] = ['dates', 'destinations', 'budget', 'commitment', 'done'];

export default function TripDashboard({ initialTrip, currentUserId, currentUserName }: Props) {
  const [trip, setTrip] = useState<TripWithDetails>(initialTrip);
  const [members, setMembers] = useState<Member[]>(initialTrip.members);
  const [copied, setCopied] = useState(false);
  const supabase = getSupabaseBrowserClient();

  const isOrganizer = trip.organizer_id === currentUserId;
  const tripUrl = typeof window !== 'undefined' ? `${window.location.origin}/trips/${trip.id}` : '';

  useEffect(() => {
    // Subscribe to realtime updates
    const tripChannel = supabase
      .channel(`trip-${trip.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'trips',
        filter: `id=eq.${trip.id}`,
      }, (payload: { new: Record<string, unknown> }) => {
        if (payload.new) {
          setTrip(prev => ({ ...prev, ...(payload.new as Partial<TripWithDetails>) }));
        }
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'members',
        filter: `trip_id=eq.${trip.id}`,
      }, async () => {
        const { data } = await supabase
          .from('members')
          .select('*')
          .eq('trip_id', trip.id)
          .order('joined_at', { ascending: true });
        if (data) setMembers(data);
      })
      .subscribe();

    return () => { supabase.removeChannel(tripChannel); };
  }, [trip.id]);

  function shareTrip() {
    const message = `Hey! Join our trip "${trip.name}" on Quorum — we're aligning dates, destination and budget. Click to join: ${tripUrl}`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank');
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(tripUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  }

  async function advanceStage() {
    const currentIdx = STAGE_ORDER.indexOf(trip.stage);
    if (currentIdx < STAGE_ORDER.length - 1) {
      const nextStage = STAGE_ORDER[currentIdx + 1];
      await supabase.from('trips').update({ stage: nextStage }).eq('id', trip.id);
      setTrip(prev => ({ ...prev, stage: nextStage }));
    }
  }

  const currentStageIdx = STAGE_ORDER.indexOf(trip.stage);
  const committedCount = members.filter(m => m.commitment === 'yes').length;
  const totalCount = members.length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-md mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-gray-500 hover:text-gray-700">
              <ChevronLeft size={24} />
            </Link>
            <div>
              <h1 className="font-bold text-gray-900 text-base leading-tight">{trip.name}</h1>
              {trip.rough_month && (
                <p className="text-xs text-gray-500">{trip.rough_month}</p>
              )}
            </div>
          </div>
          <button
            onClick={shareTrip}
            className="flex items-center gap-1.5 text-indigo-600 text-sm font-medium"
          >
            <Share2 size={16} />
            Share
          </button>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 py-6 space-y-4">
        {/* Progress Bar */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-gray-700">Trip Progress</span>
            <span className="text-xs text-gray-400">{currentStageIdx + 1} / {STAGE_ORDER.length}</span>
          </div>

          {/* Progress line */}
          <div className="relative flex items-center mb-4">
            <div className="absolute left-0 right-0 h-1 bg-gray-100 rounded-full" />
            <div
              className="absolute left-0 h-1 bg-indigo-600 rounded-full transition-all duration-500"
              style={{ width: `${(currentStageIdx / (STAGE_ORDER.length - 1)) * 100}%` }}
            />
            {STAGE_ORDER.map((stage, idx) => (
              <div
                key={stage}
                className="relative z-10 flex-1 flex justify-center"
              >
                <div className={`w-4 h-4 rounded-full border-2 transition-colors ${
                  idx < currentStageIdx
                    ? 'bg-indigo-600 border-indigo-600'
                    : idx === currentStageIdx
                    ? 'bg-white border-indigo-600'
                    : 'bg-white border-gray-200'
                }`}>
                  {idx < currentStageIdx && <Check size={10} className="text-white absolute top-0.5 left-0.5" />}
                </div>
              </div>
            ))}
          </div>

          {/* Stage list */}
          <div className="space-y-2">
            {STAGES.map((stage, idx) => {
              const isComplete = idx < currentStageIdx;
              const isActive = idx === currentStageIdx;
              const isPending = idx > currentStageIdx;

              return (
                <div key={stage.key} className={`flex items-center justify-between rounded-xl px-3 py-2.5 ${isActive ? 'bg-indigo-50' : ''}`}>
                  <div className="flex items-center gap-3">
                    <div className={`${isComplete ? 'text-emerald-500' : isActive ? 'text-indigo-600' : 'text-gray-300'}`}>
                      {isComplete ? <CheckCircle size={18} /> : isActive ? <div className="w-4 h-4 rounded-full border-2 border-indigo-600 bg-indigo-600 flex items-center justify-center"><div className="w-1.5 h-1.5 bg-white rounded-full" /></div> : <Circle size={18} />}
                    </div>
                    <span className={`text-sm font-medium ${isComplete ? 'text-gray-500 line-through' : isActive ? 'text-indigo-700' : 'text-gray-400'}`}>
                      {stage.label}
                    </span>
                  </div>
                  {isActive && stage.path && (
                    <Link
                      href={`/trips/${trip.id}/${stage.path}`}
                      className="flex items-center gap-1 text-xs font-semibold text-indigo-600 bg-indigo-100 px-3 py-1.5 rounded-full hover:bg-indigo-200 transition-colors"
                    >
                      Go <ArrowRight size={12} />
                    </Link>
                  )}
                </div>
              );
            })}
          </div>

          {isOrganizer && trip.stage !== 'done' && (
            <button
              onClick={advanceStage}
              className="w-full mt-3 text-sm text-gray-500 border border-gray-200 py-2 rounded-xl hover:bg-gray-50 transition-colors"
            >
              Move to next stage →
            </button>
          )}
        </div>

        {/* Confirmed Info */}
        {(trip.locked_dates || trip.lockedDestination || trip.locked_budget_min) && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <h2 className="font-semibold text-gray-900 mb-3">Confirmed Details</h2>
            <div className="space-y-3">
              {trip.locked_dates && (
                <div className="flex items-start gap-3">
                  <Calendar size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-gray-400 font-medium">Dates</p>
                    <p className="text-sm text-gray-900 font-medium">
                      {new Date(trip.locked_dates.start).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      {' — '}
                      {new Date(trip.locked_dates.end).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                </div>
              )}
              {trip.lockedDestination && (
                <div className="flex items-start gap-3">
                  <MapPin size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-gray-400 font-medium">Destination</p>
                    <p className="text-sm text-gray-900 font-medium">{trip.lockedDestination.name}</p>
                  </div>
                </div>
              )}
              {trip.locked_budget_min !== null && trip.locked_budget_max !== null && (
                <div className="flex items-start gap-3">
                  <IndianRupee size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-gray-400 font-medium">Daily Budget</p>
                    <p className="text-sm text-gray-900 font-medium">
                      ₹{trip.locked_budget_min?.toLocaleString()} – ₹{trip.locked_budget_max?.toLocaleString()} per day
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Team Roster */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900">Team</h2>
            <span className="text-sm text-gray-500">{committedCount}/{totalCount} committed</span>
          </div>

          <div className="space-y-2">
            {members.map(member => (
              <MemberRow key={member.id} member={member} isCurrentUser={member.user_id === currentUserId} />
            ))}
          </div>

          {members.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-4">No members yet. Share the link!</p>
          )}
        </div>

        {/* Share card */}
        <div className="bg-indigo-600 rounded-2xl p-4">
          <p className="text-white font-semibold mb-1">Invite your crew</p>
          <p className="text-indigo-200 text-sm mb-4">Share the trip link on WhatsApp</p>
          <div className="flex gap-2">
            <button
              onClick={shareTrip}
              className="flex-1 flex items-center justify-center gap-2 bg-white text-indigo-700 py-3 rounded-full text-sm font-semibold hover:bg-indigo-50 transition-colors"
            >
              <Share2 size={16} />
              Share on WhatsApp
            </button>
            <button
              onClick={copyLink}
              className="flex items-center justify-center w-12 bg-indigo-700 text-white rounded-full hover:bg-indigo-800 transition-colors"
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MemberRow({ member, isCurrentUser }: { member: Member; isCurrentUser: boolean }) {
  const commitmentConfig: Record<string, { label: string; color: string }> = {
    yes: { label: "In!", color: "bg-emerald-100 text-emerald-700" },
    no: { label: "Can't make it", color: "bg-red-100 text-red-700" },
    maybe: { label: "Maybe", color: "bg-amber-100 text-amber-700" },
    pending: { label: "Pending", color: "bg-gray-100 text-gray-500" },
  };

  const config = member.commitment ? commitmentConfig[member.commitment] : commitmentConfig.pending;
  const initial = (member.name || 'A').charAt(0).toUpperCase();

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-semibold text-sm">
          {initial}
        </div>
        <div>
          <span className="text-sm font-medium text-gray-900">
            {member.name || 'Anonymous'}
            {isCurrentUser && <span className="text-gray-400 font-normal"> (you)</span>}
          </span>
          {member.role === 'organizer' && (
            <span className="ml-1.5 text-xs text-indigo-500">Organizer</span>
          )}
        </div>
      </div>
      <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${config.color}`}>
        {config.label}
      </span>
    </div>
  );
}

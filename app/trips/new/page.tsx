'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { MapPin, ChevronLeft, ArrowRight } from 'lucide-react';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function getUpcomingMonths(count = 12): string[] {
  const now = new Date();
  const months: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    months.push(`${MONTHS[d.getMonth()]} ${d.getFullYear()}`);
  }
  return months;
}

export default function NewTripPage() {
  const router = useRouter();
  const supabase = getSupabaseBrowserClient();

  const [tripName, setTripName] = useState('');
  const [roughMonth, setRoughMonth] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }: { data: { user: { id: string; user_metadata?: { name?: string } } | null } }) => {
      if (!data.user) {
        router.replace('/auth?mode=create&redirectedFrom=/trips/new');
      } else {
        setUserId(data.user.id);
        setUserName(data.user.user_metadata?.name || null);
      }
    });
  }, []);

  async function createTrip() {
    if (!tripName.trim()) {
      setError('Please enter a trip name');
      return;
    }
    if (!userId) return;

    setError('');
    setLoading(true);

    // Insert trip
    const { data: trip, error: tripErr } = await supabase
      .from('trips')
      .insert({
        name: tripName.trim(),
        organizer_id: userId,
        organizer_name: userName,
        rough_month: roughMonth || null,
        stage: 'dates',
        status: 'active',
      })
      .select()
      .single();

    if (tripErr || !trip) {
      setError(tripErr?.message || 'Failed to create trip');
      setLoading(false);
      return;
    }

    // Add organizer as member
    const { error: memberErr } = await supabase
      .from('members')
      .insert({
        trip_id: trip.id,
        user_id: userId,
        name: userName,
        role: 'organizer',
        commitment: 'yes',
      });

    if (memberErr) {
      setError(memberErr.message);
      setLoading(false);
      return;
    }

    router.push(`/trips/${trip.id}`);
  }

  const upcomingMonths = getUpcomingMonths(12);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-md mx-auto px-4 py-4 flex items-center gap-3">
          <Link href="/" className="text-gray-500 hover:text-gray-700">
            <ChevronLeft size={24} />
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center">
              <MapPin size={14} className="text-white" />
            </div>
            <span className="font-bold text-gray-900">New Trip</span>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Plan a group trip</h1>
        <p className="text-gray-500 mb-8">Set up your trip and invite your crew via WhatsApp.</p>

        <div className="space-y-5">
          {/* Trip Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Trip Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={tripName}
              onChange={e => setTripName(e.target.value)}
              placeholder="e.g. Goa June 2026"
              className="w-full border border-gray-300 rounded-2xl px-4 py-3.5 text-base outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              autoFocus
              onKeyDown={e => e.key === 'Enter' && createTrip()}
            />
          </div>

          {/* Rough Month */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Rough Month (optional)
            </label>
            <select
              value={roughMonth}
              onChange={e => setRoughMonth(e.target.value)}
              className="w-full border border-gray-300 rounded-2xl px-4 py-3.5 text-base outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 bg-white appearance-none"
            >
              <option value="">Not sure yet</option>
              {upcomingMonths.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          {error && (
            <p className="text-red-500 text-sm">{error}</p>
          )}
        </div>

        {/* Tips */}
        <div className="mt-8 bg-indigo-50 rounded-2xl p-4">
          <p className="text-sm font-medium text-indigo-700 mb-2">What happens next?</p>
          <ul className="space-y-1.5 text-sm text-indigo-600">
            <li>1. You'll get a shareable WhatsApp link</li>
            <li>2. Members join and vote on dates, destinations, budget</li>
            <li>3. Everyone commits — trip confirmed!</li>
          </ul>
        </div>
      </div>

      {/* Sticky bottom button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4">
        <div className="max-w-md mx-auto">
          <button
            onClick={createTrip}
            disabled={loading || !tripName.trim()}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white py-4 rounded-full text-base font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Creating trip...' : 'Create Trip & Get Invite Link'}
            {!loading && <ArrowRight size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}

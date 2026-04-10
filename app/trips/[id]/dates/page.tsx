'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { DateVote, Member } from '@/lib/types';
import { ChevronLeft, Calendar, Check, Lock } from 'lucide-react';

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function toDateStr(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

export default function DatesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const supabase = getSupabaseBrowserClient();

  const now = new Date();
  const [currentMonthOffset, setCurrentMonthOffset] = useState(0);
  const [selectedDates, setSelectedDates] = useState<Set<string>>(new Set());
  const [allVotes, setAllVotes] = useState<DateVote[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [isOrganizer, setIsOrganizer] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [lockedDates, setLockedDates] = useState<{ start: string; end: string } | null>(null);

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace(`/auth?redirectedFrom=/trips/${id}/dates`); return; }
      setUserId(user.id);

      const { data: trip } = await supabase.from('trips').select('*').eq('id', id).single();
      if (trip?.locked_dates) setLockedDates(trip.locked_dates);
      setIsOrganizer(trip?.organizer_id === user.id);

      const { data: membersData } = await supabase.from('members').select('*').eq('trip_id', id);
      setMembers(membersData || []);

      const { data: votes } = await supabase.from('date_votes').select('*').eq('trip_id', id);
      setAllVotes(votes || []);

      // Load my votes
      const myVote = (votes || []).find((v: DateVote) => v.user_id === user.id);
      if (myVote) setSelectedDates(new Set(myVote.available_dates));

      setLoading(false);
    }
    init();

    // Realtime
    const channel = supabase
      .channel(`dates-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'date_votes', filter: `trip_id=eq.${id}` }, async () => {
        const { data } = await supabase.from('date_votes').select('*').eq('trip_id', id);
        setAllVotes(data || []);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [id]);

  function toggleDate(dateStr: string) {
    setSelectedDates(prev => {
      const next = new Set(prev);
      if (next.has(dateStr)) next.delete(dateStr);
      else next.add(dateStr);
      return next;
    });
    setSaved(false);
  }

  async function saveVotes() {
    if (!userId) return;
    setSaving(true);
    const { error } = await supabase.from('date_votes').upsert({
      trip_id: id,
      user_id: userId,
      available_dates: Array.from(selectedDates),
      updated_at: new Date().toISOString(),
    }, { onConflict: 'trip_id,user_id' });
    setSaving(false);
    if (!error) { setSaved(true); setTimeout(() => setSaved(false), 2000); }
  }

  // Heatmap: count votes per date
  const heatmap: Record<string, number> = {};
  allVotes.forEach(vote => {
    (vote.available_dates || []).forEach(d => {
      heatmap[d] = (heatmap[d] || 0) + 1;
    });
  });

  const totalMembers = members.length;

  function getHeatColor(count: number): string {
    if (count === 0) return '';
    const ratio = count / Math.max(totalMembers, 1);
    if (ratio >= 0.8) return 'bg-emerald-500 text-white';
    if (ratio >= 0.6) return 'bg-emerald-400 text-white';
    if (ratio >= 0.4) return 'bg-emerald-200 text-emerald-800';
    if (ratio >= 0.2) return 'bg-emerald-100 text-emerald-700';
    return 'bg-emerald-50 text-emerald-600';
  }

  // Find top windows: 3+ consecutive days with high overlap
  function findTopWindows(): Array<{ start: string; end: string; count: number }> {
    const sortedDates = Object.keys(heatmap).sort();
    const windows: Array<{ start: string; end: string; count: number }> = [];

    let i = 0;
    while (i < sortedDates.length) {
      const start = sortedDates[i];
      let end = start;
      let minCount = heatmap[start];
      let j = i + 1;

      while (j < sortedDates.length) {
        const curr = new Date(sortedDates[j]);
        const prev = new Date(sortedDates[j - 1]);
        const diffDays = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
        if (diffDays === 1) {
          end = sortedDates[j];
          minCount = Math.min(minCount, heatmap[sortedDates[j]]);
          j++;
        } else break;
      }

      const windowLength = (new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24) + 1;
      if (windowLength >= 2) {
        windows.push({ start, end, count: minCount });
      }
      i = j;
    }

    return windows.sort((a, b) => b.count - a.count).slice(0, 3);
  }

  async function lockDates(start: string, end: string) {
    await supabase.from('trips').update({
      locked_dates: { start, end },
      stage: 'destinations',
    }).eq('id', id);
    setLockedDates({ start, end });
  }

  // Render month
  function renderMonth(offset: number) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const year = d.getFullYear();
    const month = d.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);
    const today = toDateStr(now.getFullYear(), now.getMonth(), now.getDate());

    const cells: React.ReactNode[] = [];
    for (let i = 0; i < firstDay; i++) {
      cells.push(<div key={`empty-${i}`} />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = toDateStr(year, month, day);
      const isSelected = selectedDates.has(dateStr);
      const heatCount = heatmap[dateStr] || 0;
      const isToday = dateStr === today;
      const isPast = dateStr < today;
      const isLocked = lockedDates && dateStr >= lockedDates.start && dateStr <= lockedDates.end;

      let cellClass = 'aspect-square flex items-center justify-center rounded-full text-sm font-medium cursor-pointer transition-all relative ';

      if (isPast) {
        cellClass += 'text-gray-300 cursor-not-allowed ';
      } else if (isLocked) {
        cellClass += 'bg-indigo-600 text-white ring-2 ring-indigo-300 ';
      } else if (isSelected) {
        cellClass += 'bg-emerald-500 text-white ';
      } else if (isOrganizer && heatCount > 0) {
        cellClass += `${getHeatColor(heatCount)} `;
      } else {
        cellClass += 'text-gray-700 hover:bg-gray-100 ';
      }

      if (isToday && !isSelected && !isLocked) {
        cellClass += 'ring-1 ring-indigo-300 ';
      }

      cells.push(
        <button
          key={dateStr}
          onClick={() => !isPast && !isLocked && toggleDate(dateStr)}
          className={cellClass}
          disabled={isPast || !!isLocked}
        >
          {day}
          {isOrganizer && heatCount > 0 && !isSelected && !isLocked && !isPast && (
            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-indigo-600 text-white text-[8px] rounded-full flex items-center justify-center font-bold">
              {heatCount}
            </span>
          )}
        </button>
      );
    }

    return (
      <div key={`${year}-${month}`}>
        <h3 className="font-semibold text-gray-900 mb-3">
          {MONTH_NAMES[month]} {year}
        </h3>
        <div className="grid grid-cols-7 gap-1 mb-2">
          {DAYS.map(d => (
            <div key={d} className="text-center text-xs text-gray-400 font-medium py-1">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells}
        </div>
      </div>
    );
  }

  const topWindows = isOrganizer ? findTopWindows() : [];

  if (loading) return <LoadingSkeleton />;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-md mx-auto px-4 py-4 flex items-center gap-3">
          <Link href={`/trips/${id}`} className="text-gray-500 hover:text-gray-700">
            <ChevronLeft size={24} />
          </Link>
          <div className="flex items-center gap-2">
            <Calendar size={18} className="text-indigo-600" />
            <span className="font-bold text-gray-900">Date Availability</span>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 py-6 pb-28 space-y-4">
        {lockedDates && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
            <Lock size={18} className="text-emerald-500 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-emerald-800">Dates Locked!</p>
              <p className="text-sm text-emerald-600 mt-0.5">
                {new Date(lockedDates.start).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                {' — '}
                {new Date(lockedDates.end).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </div>
          </div>
        )}

        {/* Legend */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-4 rounded-full bg-emerald-500" />
              <span>Available</span>
            </div>
            {isOrganizer && (
              <div className="flex items-center gap-1.5">
                <div className="w-4 h-4 rounded-full bg-emerald-200 relative">
                  <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-indigo-600 text-white text-[8px] rounded-full flex items-center justify-center font-bold">3</span>
                </div>
                <span>Group votes</span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-4 rounded-full bg-indigo-600" />
              <span>Locked</span>
            </div>
          </div>
        </div>

        {/* Status */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">Responses</span>
            <span className="text-sm font-semibold text-gray-900">{allVotes.length} / {totalMembers}</span>
          </div>
          <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all"
              style={{ width: totalMembers > 0 ? `${(allVotes.length / totalMembers) * 100}%` : '0%' }}
            />
          </div>
        </div>

        {/* Calendar - 3 months */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          {/* Month navigation */}
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => setCurrentMonthOffset(o => Math.max(0, o - 1))}
              disabled={currentMonthOffset === 0}
              className="p-1 rounded-full hover:bg-gray-100 disabled:opacity-30"
            >
              <ChevronLeft size={20} className="text-gray-600" />
            </button>
            <span className="text-sm text-gray-500">Swipe months</span>
            <button
              onClick={() => setCurrentMonthOffset(o => Math.min(4, o + 1))}
              disabled={currentMonthOffset >= 4}
              className="p-1 rounded-full hover:bg-gray-100 disabled:opacity-30 rotate-180"
            >
              <ChevronLeft size={20} className="text-gray-600" />
            </button>
          </div>

          <div className="space-y-6">
            {[0, 1, 2].map(i => renderMonth(currentMonthOffset + i))}
          </div>
        </div>

        {/* Top windows (organizer only) */}
        {isOrganizer && topWindows.length > 0 && !lockedDates && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <h3 className="font-semibold text-gray-900 mb-3">Best Date Windows</h3>
            <div className="space-y-2">
              {topWindows.map((w, idx) => (
                <div key={idx} className="flex items-center justify-between bg-gray-50 rounded-xl px-3 py-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {new Date(w.start).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      {' – '}
                      {new Date(w.end).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">{w.count} member{w.count !== 1 ? 's' : ''} available</p>
                  </div>
                  <button
                    onClick={() => lockDates(w.start, w.end)}
                    className="flex items-center gap-1 text-xs font-semibold text-white bg-indigo-600 px-3 py-2 rounded-full hover:bg-indigo-700"
                  >
                    <Lock size={12} />
                    Lock
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky save button */}
      {!lockedDates && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4">
          <div className="max-w-md mx-auto">
            <button
              onClick={saveVotes}
              disabled={saving}
              className={`w-full flex items-center justify-center gap-2 py-4 rounded-full text-base font-semibold transition-colors ${
                saved
                  ? 'bg-emerald-500 text-white'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              } disabled:opacity-50`}
            >
              {saved ? <><Check size={18} /> Saved!</> : saving ? 'Saving...' : 'Save Availability'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-gray-400">Loading...</div>
    </div>
  );
}

'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect, use, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { BudgetRange, Member } from '@/lib/types';
import { ChevronLeft, IndianRupee, Lock, Eye, EyeOff, Check } from 'lucide-react';

const MIN_BUDGET = 500;
const MAX_BUDGET = 10000;

function formatINR(n: number): string {
  if (n >= 1000) return `₹${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
  return `₹${n}`;
}

export default function BudgetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const supabase = getSupabaseBrowserClient();

  const [dailyMin, setDailyMin] = useState(2000);
  const [dailyMax, setDailyMax] = useState(5000);
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [allRanges, setAllRanges] = useState<BudgetRange[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [isOrganizer, setIsOrganizer] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lockedMin, setLockedMin] = useState<number | null>(null);
  const [lockedMax, setLockedMax] = useState<number | null>(null);
  const sliderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace(`/auth?redirectedFrom=/trips/${id}/budget`); return; }
      setUserId(user.id);

      const { data: trip } = await supabase.from('trips').select('*').eq('id', id).single();
      setIsOrganizer(trip?.organizer_id === user.id);
      if (trip?.locked_budget_min) setLockedMin(trip.locked_budget_min);
      if (trip?.locked_budget_max) setLockedMax(trip.locked_budget_max);

      const [{ data: rangesData }, { data: membersData }] = await Promise.all([
        supabase.from('budget_ranges').select('*').eq('trip_id', id),
        supabase.from('members').select('*').eq('trip_id', id),
      ]);

      setAllRanges(rangesData || []);
      setMembers(membersData || []);

      const myRange = (rangesData || []).find((r: BudgetRange) => r.user_id === user.id);
      if (myRange) {
        setDailyMin(myRange.daily_min);
        setDailyMax(myRange.daily_max);
        setIsAnonymous(myRange.is_anonymous);
        setHasSubmitted(true);
      }

      setLoading(false);
    }
    init();

    const channel = supabase
      .channel(`budget-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'budget_ranges', filter: `trip_id=eq.${id}` }, async () => {
        const { data } = await supabase.from('budget_ranges').select('*').eq('trip_id', id);
        setAllRanges(data || []);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trips', filter: `id=eq.${id}` }, (payload: { new: Record<string, unknown> }) => {
        if (payload.new) {
          setLockedMin((payload.new as { locked_budget_min?: number }).locked_budget_min ?? null);
          setLockedMax((payload.new as { locked_budget_max?: number }).locked_budget_max ?? null);
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [id]);

  async function submitBudget() {
    if (!userId) return;
    setSaving(true);
    const { error } = await supabase.from('budget_ranges').upsert({
      trip_id: id,
      user_id: userId,
      daily_min: dailyMin,
      daily_max: dailyMax,
      is_anonymous: isAnonymous,
      submitted_at: new Date().toISOString(),
    }, { onConflict: 'trip_id,user_id' });
    setSaving(false);
    if (!error) {
      setHasSubmitted(true);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  }

  async function lockBudget() {
    if (!overlapMin || !overlapMax) return;
    await supabase.from('trips').update({
      locked_budget_min: overlapMin,
      locked_budget_max: overlapMax,
      stage: 'commitment',
    }).eq('id', id);
    setLockedMin(overlapMin);
    setLockedMax(overlapMax);
  }

  // Calculate overlap
  const submittedCount = allRanges.length;
  const totalMembers = members.length;
  const allSubmitted = submittedCount >= totalMembers && totalMembers > 0;

  // Find overlap zone
  let overlapMin: number | null = null;
  let overlapMax: number | null = null;
  let hasOverlap = false;

  if (allRanges.length > 0) {
    const globalMin = Math.max(...allRanges.map(r => r.daily_min));
    const globalMax = Math.min(...allRanges.map(r => r.daily_max));
    if (globalMin <= globalMax) {
      overlapMin = globalMin;
      overlapMax = globalMax;
      hasOverlap = true;
    }
  }

  function toPercent(val: number): number {
    return ((val - MIN_BUDGET) / (MAX_BUDGET - MIN_BUDGET)) * 100;
  }

  function fromPercent(pct: number): number {
    return Math.round(MIN_BUDGET + (pct / 100) * (MAX_BUDGET - MIN_BUDGET) / 500) * 500;
  }

  function handleMinChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = Number(e.target.value);
    if (val < dailyMax - 500) setDailyMin(val);
    setSaved(false);
  }

  function handleMaxChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = Number(e.target.value);
    if (val > dailyMin + 500) setDailyMax(val);
    setSaved(false);
  }

  const minPct = toPercent(dailyMin);
  const maxPct = toPercent(dailyMax);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-md mx-auto px-4 py-4 flex items-center gap-3">
          <Link href={`/trips/${id}`} className="text-gray-500 hover:text-gray-700">
            <ChevronLeft size={24} />
          </Link>
          <div className="flex items-center gap-2">
            <IndianRupee size={18} className="text-indigo-600" />
            <span className="font-bold text-gray-900">Budget Alignment</span>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 py-6 pb-28 space-y-4">
        {/* Locked banner */}
        {lockedMin !== null && lockedMax !== null && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
            <Lock size={18} className="text-emerald-500 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-emerald-800">Budget Locked!</p>
              <p className="text-sm text-emerald-600 mt-0.5">
                ₹{lockedMin.toLocaleString()} – ₹{lockedMax.toLocaleString()} per day
              </p>
            </div>
          </div>
        )}

        {/* Progress */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">Responses</span>
            <span className="text-sm font-semibold text-gray-900">{submittedCount} / {totalMembers}</span>
          </div>
          <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all"
              style={{ width: totalMembers > 0 ? `${(submittedCount / totalMembers) * 100}%` : '0%' }}
            />
          </div>
        </div>

        {/* Slider */}
        {lockedMin === null && (
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <h2 className="font-semibold text-gray-900 mb-1">Your daily budget range</h2>
            <p className="text-sm text-gray-500 mb-6">Drag the handles to set your comfortable range</p>

            {/* Price display */}
            <div className="flex items-center justify-between mb-6">
              <div className="text-center">
                <p className="text-xs text-gray-400">Min</p>
                <p className="text-xl font-bold text-indigo-600">₹{dailyMin.toLocaleString()}</p>
              </div>
              <div className="text-gray-300">—</div>
              <div className="text-center">
                <p className="text-xs text-gray-400">Max</p>
                <p className="text-xl font-bold text-indigo-600">₹{dailyMax.toLocaleString()}</p>
              </div>
            </div>

            {/* Range slider */}
            <div className="relative py-2">
              {/* Track */}
              <div className="relative h-2 rounded-full bg-gray-100">
                <div
                  className="absolute h-full bg-indigo-600 rounded-full"
                  style={{
                    left: `${minPct}%`,
                    right: `${100 - maxPct}%`,
                  }}
                />
              </div>

              {/* Min handle */}
              <input
                type="range"
                min={MIN_BUDGET}
                max={MAX_BUDGET}
                step={500}
                value={dailyMin}
                onChange={handleMinChange}
                className="absolute inset-0 w-full opacity-0 cursor-pointer h-full"
                style={{ zIndex: dailyMin > MAX_BUDGET - 1000 ? 4 : 3 }}
              />

              {/* Max handle */}
              <input
                type="range"
                min={MIN_BUDGET}
                max={MAX_BUDGET}
                step={500}
                value={dailyMax}
                onChange={handleMaxChange}
                className="absolute inset-0 w-full opacity-0 cursor-pointer h-full"
                style={{ zIndex: 4 }}
              />
            </div>

            {/* Scale */}
            <div className="flex justify-between text-xs text-gray-400 mt-3">
              <span>₹500</span>
              <span>₹2.5k</span>
              <span>₹5k</span>
              <span>₹7.5k</span>
              <span>₹10k</span>
            </div>

            {/* Anonymous toggle */}
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100">
              <div className="flex items-center gap-2">
                {isAnonymous ? <EyeOff size={16} className="text-gray-400" /> : <Eye size={16} className="text-gray-400" />}
                <div>
                  <p className="text-sm font-medium text-gray-700">Keep anonymous</p>
                  <p className="text-xs text-gray-400">Others won't see your name</p>
                </div>
              </div>
              <button
                onClick={() => { setIsAnonymous(a => !a); setSaved(false); }}
                className={`relative w-12 h-6 rounded-full transition-colors ${isAnonymous ? 'bg-indigo-600' : 'bg-gray-200'}`}
              >
                <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${isAnonymous ? 'translate-x-6' : 'translate-x-0'}`} />
              </button>
            </div>
          </div>
        )}

        {/* Group overlap - shown when all submitted or organizer */}
        {(allSubmitted || isOrganizer) && allRanges.length > 0 && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <h2 className="font-semibold text-gray-900 mb-3">Group Budget Overview</h2>

            {hasOverlap ? (
              <>
                <div className="bg-emerald-50 rounded-xl p-3 mb-3">
                  <p className="text-sm font-medium text-emerald-700 mb-1">Overlap found!</p>
                  <p className="text-base font-bold text-emerald-800">
                    ₹{overlapMin?.toLocaleString()} – ₹{overlapMax?.toLocaleString()} / day
                  </p>
                  <p className="text-xs text-emerald-600 mt-0.5">Everyone is comfortable in this range</p>
                </div>

                {/* Visual overlap bar */}
                <div className="relative h-6 bg-gray-100 rounded-full overflow-hidden mb-2">
                  {allRanges.map((range, idx) => (
                    <div
                      key={range.id}
                      className="absolute h-full bg-indigo-100 opacity-50 rounded-full"
                      style={{
                        left: `${toPercent(range.daily_min)}%`,
                        right: `${100 - toPercent(range.daily_max)}%`,
                      }}
                    />
                  ))}
                  {overlapMin !== null && overlapMax !== null && (
                    <div
                      className="absolute h-full bg-emerald-500 rounded-full"
                      style={{
                        left: `${toPercent(overlapMin)}%`,
                        right: `${100 - toPercent(overlapMax)}%`,
                      }}
                    />
                  )}
                </div>
                <div className="flex justify-between text-xs text-gray-400">
                  <span>₹500</span>
                  <span>₹10k</span>
                </div>

                {isOrganizer && lockedMin === null && (
                  <button
                    onClick={lockBudget}
                    className="w-full mt-3 flex items-center justify-center gap-2 bg-indigo-600 text-white py-3 rounded-full text-sm font-semibold hover:bg-indigo-700"
                  >
                    <Lock size={16} />
                    Lock Budget Range
                  </button>
                )}
              </>
            ) : (
              <div className="bg-amber-50 rounded-xl p-3">
                <p className="text-sm font-semibold text-amber-700">Budget gap detected</p>
                <p className="text-sm text-amber-600 mt-1">
                  No overlapping range found. Consider expanding your ranges or having a group discussion.
                </p>
              </div>
            )}
          </div>
        )}

        {!allSubmitted && !isOrganizer && submittedCount > 0 && (
          <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 text-center">
            <p className="text-sm text-gray-500">
              {submittedCount} of {totalMembers} submitted. Results shown when everyone responds.
            </p>
          </div>
        )}
      </div>

      {/* Sticky save button */}
      {lockedMin === null && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4">
          <div className="max-w-md mx-auto">
            <button
              onClick={submitBudget}
              disabled={saving}
              className={`w-full flex items-center justify-center gap-2 py-4 rounded-full text-base font-semibold transition-colors ${
                saved ? 'bg-emerald-500 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-700'
              } disabled:opacity-50`}
            >
              {saved ? <><Check size={18} /> Saved!</> : saving ? 'Saving...' : hasSubmitted ? 'Update Budget Range' : 'Submit Budget Range'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

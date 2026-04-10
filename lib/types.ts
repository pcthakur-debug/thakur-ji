export type TripStage = 'dates' | 'destinations' | 'budget' | 'commitment' | 'done';
export type TripStatus = 'active' | 'planning' | 'completed';
export type MemberRole = 'organizer' | 'member';
export type MemberCommitment = 'yes' | 'no' | 'maybe' | 'pending';

export interface Trip {
  id: string;
  name: string;
  organizer_id: string;
  organizer_name: string | null;
  rough_month: string | null;
  status: TripStatus;
  stage: TripStage;
  locked_dates: { start: string; end: string } | null;
  locked_destination_id: string | null;
  locked_budget_min: number | null;
  locked_budget_max: number | null;
  created_at: string;
}

export interface Member {
  id: string;
  trip_id: string;
  user_id: string;
  name: string | null;
  phone: string | null;
  role: MemberRole;
  commitment: MemberCommitment | null;
  commitment_deadline: string | null;
  joined_at: string;
}

export interface DateVote {
  id: string;
  trip_id: string;
  user_id: string;
  available_dates: string[];
  updated_at: string;
}

export interface DestinationOption {
  id: string;
  trip_id: string;
  name: string;
  photo_url: string | null;
  budget_min: number | null;
  budget_max: number | null;
  weather_tag: string | null;
  created_by: string | null;
  created_at: string;
}

export interface DestinationVote {
  id: string;
  trip_id: string;
  user_id: string;
  option_id: string;
  voted_at: string;
}

export interface BudgetRange {
  id: string;
  trip_id: string;
  user_id: string;
  daily_min: number;
  daily_max: number;
  is_anonymous: boolean;
  submitted_at: string;
}

export interface TripWithDetails extends Trip {
  members: Member[];
  lockedDestination: DestinationOption | null;
}

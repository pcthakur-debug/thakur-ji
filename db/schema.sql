-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Trips table
create table trips (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  organizer_id uuid not null references auth.users(id),
  organizer_name text,
  rough_month text,
  status text default 'active' check (status in ('active', 'planning', 'completed')),
  stage text default 'dates' check (stage in ('dates', 'destinations', 'budget', 'commitment', 'done')),
  locked_dates jsonb,
  locked_destination_id uuid,
  locked_budget_min int,
  locked_budget_max int,
  created_at timestamptz default now()
);

-- Members table
create table members (
  id uuid primary key default uuid_generate_v4(),
  trip_id uuid not null references trips(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  name text,
  phone text,
  role text default 'member' check (role in ('organizer', 'member')),
  commitment text check (commitment in ('yes', 'no', 'maybe', 'pending')),
  commitment_deadline timestamptz,
  joined_at timestamptz default now(),
  unique(trip_id, user_id)
);

-- Date votes
create table date_votes (
  id uuid primary key default uuid_generate_v4(),
  trip_id uuid not null references trips(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  available_dates date[] not null default '{}',
  updated_at timestamptz default now(),
  unique(trip_id, user_id)
);

-- Destination options
create table destination_options (
  id uuid primary key default uuid_generate_v4(),
  trip_id uuid not null references trips(id) on delete cascade,
  name text not null,
  photo_url text,
  budget_min int,
  budget_max int,
  weather_tag text,
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);

-- Destination votes
create table destination_votes (
  id uuid primary key default uuid_generate_v4(),
  trip_id uuid not null references trips(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  option_id uuid not null references destination_options(id) on delete cascade,
  voted_at timestamptz default now(),
  unique(trip_id, user_id)
);

-- Budget ranges (anonymous by default)
create table budget_ranges (
  id uuid primary key default uuid_generate_v4(),
  trip_id uuid not null references trips(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  daily_min int not null,
  daily_max int not null,
  is_anonymous boolean default true,
  submitted_at timestamptz default now(),
  unique(trip_id, user_id)
);

-- Row Level Security
alter table trips enable row level security;
alter table members enable row level security;
alter table date_votes enable row level security;
alter table destination_options enable row level security;
alter table destination_votes enable row level security;
alter table budget_ranges enable row level security;

-- RLS Policies (simplified for MVP - members of a trip can see trip data)
create policy "Users can view trips they are members of" on trips
  for select using (
    auth.uid() = organizer_id or
    exists (select 1 from members where trip_id = trips.id and user_id = auth.uid())
  );

create policy "Organizers can insert trips" on trips
  for insert with check (auth.uid() = organizer_id);

create policy "Organizers can update their trips" on trips
  for update using (auth.uid() = organizer_id);

create policy "Members can view trip members" on members
  for select using (
    exists (select 1 from members m where m.trip_id = members.trip_id and m.user_id = auth.uid())
    or exists (select 1 from trips t where t.id = members.trip_id and t.organizer_id = auth.uid())
  );

create policy "Users can join trips" on members
  for insert with check (auth.uid() = user_id);

create policy "Users can update their own membership" on members
  for update using (auth.uid() = user_id);

create policy "Members can view date votes" on date_votes
  for select using (
    exists (select 1 from members m where m.trip_id = date_votes.trip_id and m.user_id = auth.uid())
    or exists (select 1 from trips t where t.id = date_votes.trip_id and t.organizer_id = auth.uid())
  );

create policy "Users can manage their date votes" on date_votes
  for all using (auth.uid() = user_id);

create policy "Members can view destinations" on destination_options
  for select using (
    exists (select 1 from members m where m.trip_id = destination_options.trip_id and m.user_id = auth.uid())
    or exists (select 1 from trips t where t.id = destination_options.trip_id and t.organizer_id = auth.uid())
  );

create policy "Members can add destinations" on destination_options
  for insert with check (
    exists (select 1 from members m where m.trip_id = destination_options.trip_id and m.user_id = auth.uid())
    or exists (select 1 from trips t where t.id = destination_options.trip_id and t.organizer_id = auth.uid())
  );

create policy "Members can view destination votes" on destination_votes
  for select using (
    exists (select 1 from members m where m.trip_id = destination_votes.trip_id and m.user_id = auth.uid())
    or exists (select 1 from trips t where t.id = destination_votes.trip_id and t.organizer_id = auth.uid())
  );

create policy "Users can manage their destination votes" on destination_votes
  for all using (auth.uid() = user_id);

create policy "Members can view budget ranges" on budget_ranges
  for select using (
    exists (select 1 from members m where m.trip_id = budget_ranges.trip_id and m.user_id = auth.uid())
    or exists (select 1 from trips t where t.id = budget_ranges.trip_id and t.organizer_id = auth.uid())
  );

create policy "Users can manage their budget ranges" on budget_ranges
  for all using (auth.uid() = user_id);

-- Enable realtime
alter publication supabase_realtime add table trips;
alter publication supabase_realtime add table members;
alter publication supabase_realtime add table date_votes;
alter publication supabase_realtime add table destination_votes;
alter publication supabase_realtime add table budget_ranges;

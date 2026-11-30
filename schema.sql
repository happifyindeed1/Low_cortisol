- 1. User preferences (interests, muted senders, settings)
create table preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  interests text[] default '{}',
  blocked_senders text[] default '{}',
  updated_at timestamptz default now()
);

-- 2. Class timetable
create table classes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  day_of_week text not null,
  start_time time not null,
  end_time time not null,
  schedule_type text default 'regular'
);

-- 3. Post-class lecture notes
create table class_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  class_id uuid references classes(id) on delete cascade,
  log_date date default current_date,
  topic text not null,
  notes text,
  created_at timestamptz default now()
);

-- 4. Summarized emails & hackathons awaiting approval
create table triage_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  source text not null, -- 'gmail', 'classroom', 'hackathon'
  title text not null,
  summary text,
  pros text,
  cons text,
  event_date timestamptz,
  status text default 'pending', -- 'pending', 'approved', 'dismissed'
  gmail_message_id text unique,
  created_at timestamptz default now()
);

-- 5. Unified deadlines ranked by priority
create table deadlines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  source text,
  due_at timestamptz not null,
  effort_level text default 'medium', -- 'low', 'medium', 'high'
  priority_score int default 5,
  status text default 'open', -- 'open', 'done'
  created_at timestamptz default now()
);

-- Enable Row Level Security on all 5 tables
alter table preferences enable row level security;
alter table classes enable row level security;
alter table class_logs enable row level security;
alter table triage_items enable row level security;
alter table deadlines enable row level security;

-- Create policies so only your account can access your rows
create policy "Users manage own preferences" on preferences for all using (auth.uid() = user_id);
create policy "Users manage own classes" on classes for all using (auth.uid() = user_id);
create policy "Users manage own class_logs" on class_logs for all using (auth.uid() = user_id);
create policy "Users manage own triage_items" on triage_items for all using (auth.uid() = user_id);
create policy "Users manage own deadlines" on deadlines for all using (auth.uid() = user_id);
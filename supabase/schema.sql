-- ==============================================================================
-- OpusClip Clone - Supabase Database Schema & RLS Setup
-- ==============================================================================

-- 1. Create Profiles table (stores user credit balance and profile information)
create table if not exists public.profiles (
    id uuid references auth.users on delete cascade primary key,
    email text not null,
    full_name text,
    avatar_url text,
    credits integer default 3 not null check (credits >= 0),
    tier text default 'free' check (tier in ('free', 'pro', 'enterprise')),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS) on profiles
alter table public.profiles enable row level security;

create policy "Users can view own profile" 
    on public.profiles for select 
    using (auth.uid() = id);

create policy "Users can update own profile" 
    on public.profiles for update 
    using (auth.uid() = id);

-- 2. Trigger to automatically create a profile entry when a user signs up with 3 free credits
create or replace function public.handle_new_user()
returns trigger as $$
begin
    insert into public.profiles (id, email, full_name, credits)
    values (
        new.id,
        new.email,
        coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
        3 -- 3 free videos on signup
    );
    return new;
end;
$$ language plpgsql security definer;

-- Drop trigger if it exists and create it anew
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

-- 3. Create Videos table (for uploaded source videos)
create table if not exists public.videos (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) on delete cascade not null,
    title text not null,
    original_filename text not null,
    storage_path text not null,
    duration_seconds double precision default 0,
    status text default 'pending' check (status in ('pending', 'processing', 'completed', 'failed')),
    error_message text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.videos enable row level security;

create policy "Users can view own videos" 
    on public.videos for select 
    using (auth.uid() = user_id);

create policy "Users can insert own videos" 
    on public.videos for insert 
    with check (auth.uid() = user_id);

create policy "Users can update own videos" 
    on public.videos for update 
    using (auth.uid() = user_id);

create policy "Users can delete own videos" 
    on public.videos for delete 
    using (auth.uid() = user_id);

-- 4. Create Clips table (for AI-generated viral shorts / portrait clips)
create table if not exists public.clips (
    id uuid default gen_random_uuid() primary key,
    video_id uuid references public.videos(id) on delete cascade not null,
    user_id uuid references public.profiles(id) on delete cascade not null,
    title text not null,
    hook text,
    start_time double precision not null,
    end_time double precision not null,
    viral_score integer default 0 check (viral_score >= 0 and viral_score <= 100),
    explanation text,
    storage_path text,
    thumbnail_path text,
    status text default 'pending' check (status in ('pending', 'rendering', 'completed', 'failed')),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.clips enable row level security;

create policy "Users can view own clips" 
    on public.clips for select 
    using (auth.uid() = user_id);

create policy "Users can insert own clips" 
    on public.clips for insert 
    with check (auth.uid() = user_id);

create policy "Users can update own clips" 
    on public.clips for update 
    using (auth.uid() = user_id);

create policy "Users can delete own clips" 
    on public.clips for delete 
    using (auth.uid() = user_id);

-- 5. Helper function to safely deduct 1 credit when processing a video
create or replace function public.deduct_user_credit(user_uuid uuid)
returns boolean as $$
declare
    current_credits integer;
begin
    select credits into current_credits from public.profiles where id = user_uuid for update;
    
    if current_credits is null or current_credits <= 0 then
        return false;
    end if;

    update public.profiles
    set credits = credits - 1,
        updated_at = timezone('utc'::text, now())
    where id = user_uuid;

    return true;
end;
$$ language plpgsql security definer;

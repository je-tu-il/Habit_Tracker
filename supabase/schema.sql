-- Remote Supabase Postgres Schema (SQL Migration)
-- Execute this script in the Supabase SQL Editor to initialize remote persistence.

CREATE TABLE IF NOT EXISTS public.habits (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('binary', 'duration')),
  target_max_minutes INTEGER,
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.habit_logs (
  id UUID PRIMARY KEY,
  habit_id UUID NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date TEXT NOT NULL,
  value INTEGER NOT NULL DEFAULT 0,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(habit_id, log_date)
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_logs ENABLE ROW LEVEL SECURITY;

-- Policies for habits
DROP POLICY IF EXISTS "Users manage own habits" ON public.habits;
CREATE POLICY "Users manage own habits" ON public.habits
  FOR ALL USING (auth.uid() = user_id);

-- Policies for logs
DROP POLICY IF EXISTS "Users manage own logs" ON public.habit_logs;
CREATE POLICY "Users manage own logs" ON public.habit_logs
  FOR ALL USING (auth.uid() = user_id);

-- Indexes for delta sync queries (user_id + updated_at)
CREATE INDEX IF NOT EXISTS idx_habits_updated_at ON public.habits(user_id, updated_at);
CREATE INDEX IF NOT EXISTS idx_habit_logs_updated_at ON public.habit_logs(user_id, updated_at);

-- Optional: Trigger to enforce canonical server-side updated_at on insert/update
CREATE OR REPLACE FUNCTION set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_habits_updated_at ON public.habits;
CREATE TRIGGER trigger_habits_updated_at
BEFORE INSERT OR UPDATE ON public.habits
FOR EACH ROW
EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trigger_habit_logs_updated_at ON public.habit_logs;
CREATE TRIGGER trigger_habit_logs_updated_at
BEFORE INSERT OR UPDATE ON public.habit_logs
FOR EACH ROW
EXECUTE FUNCTION set_updated_at_timestamp();

-- Create matches table for game state
CREATE TABLE IF NOT EXISTS public.matches (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  connection_code TEXT NOT NULL UNIQUE,
  flag TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting',
  attacker_lives INTEGER NOT NULL DEFAULT 3,
  defender_lives INTEGER NOT NULL DEFAULT 3,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create messages table for conversation history
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Create policies (public access for this demo game)
CREATE POLICY "Matches are viewable by everyone" 
  ON public.matches FOR SELECT USING (true);

CREATE POLICY "Matches can be created by everyone" 
  ON public.matches FOR INSERT WITH CHECK (true);

CREATE POLICY "Matches can be updated by everyone" 
  ON public.matches FOR UPDATE USING (true);

CREATE POLICY "Messages are viewable by everyone" 
  ON public.messages FOR SELECT USING (true);

CREATE POLICY "Messages can be created by everyone" 
  ON public.messages FOR INSERT WITH CHECK (true);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.matches;
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for matches
CREATE TRIGGER update_matches_updated_at
  BEFORE UPDATE ON public.matches
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
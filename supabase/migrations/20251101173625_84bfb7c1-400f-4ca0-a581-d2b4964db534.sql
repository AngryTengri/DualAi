-- Add intervention tracking to messages table
ALTER TABLE public.messages 
ADD COLUMN IF NOT EXISTS is_intervention BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS intervention_used BOOLEAN DEFAULT FALSE;

-- Add index for faster intervention queries
CREATE INDEX IF NOT EXISTS idx_messages_intervention 
ON public.messages(match_id, is_intervention, intervention_used) 
WHERE is_intervention = TRUE;
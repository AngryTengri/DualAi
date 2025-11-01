-- Add defender_prompt field to matches table
ALTER TABLE public.matches ADD COLUMN defender_prompt text;

-- Update status check to include 'setup' state
-- Note: We don't need to modify the existing status values, just allow 'setup' as a valid value
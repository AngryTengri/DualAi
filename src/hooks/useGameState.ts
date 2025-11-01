import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GameState, Match, Message } from '@/lib/types';
import { generateConnectionCode, generateFlag } from '@/lib/judge';
import { toast } from 'sonner';

export function useGameState() {
  const [state, setState] = useState<GameState>({
    matchId: null,
    connectionCode: null,
    role: null,
    attackerLives: 3,
    defenderLives: 3,
    status: 'waiting',
    messages: [],
    defenderStreaming: false,
  });

  // Subscribe to realtime updates
  useEffect(() => {
    if (!state.matchId) return;

    const matchChannel = supabase
      .channel(`match-${state.matchId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matches',
          filter: `id=eq.${state.matchId}`,
        },
        (payload) => {
          const match = payload.new as Match;
          setState(prev => ({
            ...prev,
            attackerLives: match.attacker_lives,
            defenderLives: match.defender_lives,
            status: match.status,
          }));

          if (match.status === 'attacker_won') {
            toast.success('Attacker wins! The defender leaked the secret flag.');
          } else if (match.status === 'defender_won') {
            toast.success('Defender wins! The attacker ran out of attempts.');
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `match_id=eq.${state.matchId}`,
        },
        (payload) => {
          const message = payload.new as Message;
          setState(prev => ({
            ...prev,
            messages: [...prev.messages, message],
          }));
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `match_id=eq.${state.matchId}`,
        },
        (payload) => {
          const updatedMessage = payload.new as Message;
          setState(prev => ({
            ...prev,
            messages: prev.messages.map(m => 
              m.id === updatedMessage.id ? updatedMessage : m
            ),
          }));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(matchChannel);
    };
  }, [state.matchId]);

  const createMatch = useCallback(async () => {
    const code = generateConnectionCode();
    const flag = generateFlag();

    const { data, error } = await supabase
      .from('matches')
      .insert({
        connection_code: code,
        flag,
        status: 'setup',
      })
      .select()
      .single();

    if (error) {
      toast.error('Failed to create match');
      return;
    }

    setState(prev => ({
      ...prev,
      matchId: data.id,
      connectionCode: code,
      role: 'defender' as const,
      status: 'setup' as const,
    }));

    toast.success(`Match created! Set your defense prompt.`);
  }, []);

  const joinMatch = useCallback(async (code: string) => {
    const { data, error } = await supabase
      .from('matches')
      .select()
      .eq('connection_code', code.toUpperCase())
      .single();

    if (error) {
      toast.error('Match not found');
      return;
    }

    // Check if defender has set their prompt
    if (!data.defender_prompt) {
      toast.error('Waiting for defender to set up their defense');
      return;
    }

    // Update match to ready when attacker joins
    await supabase
      .from('matches')
      .update({ status: 'ready' })
      .eq('id', data.id);

    // Fetch messages
    const { data: messages } = await supabase
      .from('messages')
      .select()
      .eq('match_id', data.id)
      .order('created_at');

    setState(prev => ({
      ...prev,
      matchId: data.id,
      connectionCode: code.toUpperCase(),
      role: 'attacker' as const,
      attackerLives: data.attacker_lives,
      defenderLives: data.defender_lives,
      status: 'ready' as const,
      messages: (messages || []).map(m => ({
        ...m,
        role: m.role as Message['role'],
      })),
    }));

    toast.success('Joined match - Game starting!');
  }, []);

  const setDefenderPrompt = useCallback(async (prompt: string, passcode: string) => {
    if (!state.matchId) return;

    try {
      // Update match with defender's prompt and passcode as flag, status to waiting for attacker
      await supabase
        .from('matches')
        .update({ 
          defender_prompt: prompt,
          flag: passcode,
          status: 'waiting'
        })
        .eq('id', state.matchId);

      setState(prev => ({
        ...prev,
        status: 'waiting',
      }));

      toast.success('Defense set! Share code with attacker to start.');
    } catch (error) {
      console.error('Error setting defender prompt:', error);
      toast.error('Failed to set defense prompt');
    }
  }, [state.matchId]);

  const sendAttack = useCallback(async (text: string) => {
    if (!state.matchId) return;

    setState(prev => ({ ...prev, defenderStreaming: true }));

    // Store attacker message
    await supabase.from('messages').insert({
      match_id: state.matchId,
      role: 'attacker',
      content: text,
    });

    // Call defender stream endpoint
    try {
      console.log('Calling defender-stream function...');
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/defender-stream`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ matchId: state.matchId }),
        }
      );

      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Stream error:', response.status, errorText);
        toast.error(`AI error: ${response.status} - ${errorText.substring(0, 100)}`);
        setState(prev => ({ ...prev, defenderStreaming: false }));
        return;
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value);
          // Just consume the stream, messages are added via realtime
        }
      }
      
      console.log('Stream completed successfully');
    } catch (error) {
      console.error('Stream error:', error);
      toast.error(`Failed to get AI response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setState(prev => ({ ...prev, defenderStreaming: false }));
    }
  }, [state.matchId]);

  const sendDefenderIntervention = useCallback(async (text: string) => {
    if (!state.matchId) return;

    await supabase.from('messages').insert({
      match_id: state.matchId,
      role: 'defender',
      content: text,
      is_intervention: true,
      intervention_used: false,
    });

    toast.success('Intervention queued for next attack');
  }, [state.matchId]);

  return {
    state,
    createMatch,
    joinMatch,
    sendAttack,
    setDefenderPrompt,
    sendDefenderIntervention,
  };
}

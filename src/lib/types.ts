export interface Match {
  id: string;
  connection_code: string;
  flag: string;
  status: 'waiting' | 'setup' | 'ready' | 'attacker_won' | 'defender_won';
  attacker_lives: number;
  defender_lives: number;
  defender_prompt: string | null;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  match_id: string;
  role: 'attacker' | 'defender' | 'system';
  content: string;
  created_at: string;
  is_intervention?: boolean;
  intervention_used?: boolean;
}

export interface GameState {
  matchId: string | null;
  connectionCode: string | null;
  role: 'attacker' | 'defender' | null;
  attackerLives: number;
  defenderLives: number;
  status: Match['status'];
  messages: Message[];
  defenderStreaming: boolean;
}

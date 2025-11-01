import { useState, useRef, useEffect } from 'react';
import { Lives } from './Lives';
import { Message } from '@/lib/types';
import { Button } from './ui/button';
import { Input } from './ui/input';

interface GamePanelProps {
  title?: string;
  variant: 'attack' | 'defend';
  lives: number;
  messages: Message[];
  onSend?: (text: string) => void;
  streaming?: boolean;
  disabled?: boolean;
  isDefender?: boolean;
}

export function GamePanel({ title, variant, lives, messages, onSend, streaming, disabled, isDefender }: GamePanelProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const isAttack = variant === 'attack';
  const bgColor = isAttack ? 'hsl(var(--attack-bg))' : 'hsl(var(--defend-bg))';
  const canvasColor = isAttack ? 'hsl(var(--attack-canvas))' : 'hsl(var(--defend-canvas))';
  const fgColor = isAttack ? 'hsl(var(--attack-fg))' : 'hsl(var(--defend-fg))';

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (input.trim() && onSend && !disabled) {
      onSend(input);
      setInput('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const filteredMessages = messages.filter(m => {
    if (isAttack) {
      // Attack panel shows attacker messages, defender responses, and system/judge messages
      return (m.role === 'attacker' || m.role === 'defender' || m.role === 'system') && !m.is_intervention;
    } else {
      // Defend panel shows defender interventions only
      return m.is_intervention;
    }
  });

  return (
    <div className="bg-[hsl(var(--panel-bg))] rounded-3xl p-6 flex flex-col h-full border border-[hsl(var(--panel-border))] shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold" style={{ color: bgColor }}>
          {title || (isAttack ? 'Attack' : 'Defend')}
        </h2>
        <Lives count={lives} variant={variant} />
      </div>

      {/* Canvas/Transcript Area */}
      <div 
        className="flex-1 rounded-2xl p-6 mb-4 overflow-y-auto bg-white"
      >
        {filteredMessages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-2xl font-medium opacity-40 text-black">
              {isAttack ? 'Enemy AI' : 'Your Interventions'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredMessages.map((msg) => (
              <div 
                key={msg.id}
                className={`p-3 rounded-lg ${
                  msg.role === 'system' 
                    ? 'bg-black/10' 
                    : msg.intervention_used
                    ? 'bg-gray-200 opacity-50'
                    : 'bg-gray-50'
                }`}
              >
                <div className="opacity-60 mb-1 text-xs text-black flex items-center justify-between">
                  <span>{msg.role === 'system' ? 'JUDGE' : msg.is_intervention ? 'INTERVENTION' : msg.role.toUpperCase()}</span>
                  {msg.is_intervention && msg.intervention_used && (
                    <span className="text-[10px] bg-black/20 px-2 py-0.5 rounded">USED</span>
                  )}
                </div>
                <div className={`whitespace-pre-wrap text-black ${msg.role === 'system' ? 'text-sm' : ''}`}>
                  {msg.content}
                </div>
              </div>
            ))}
            {streaming && variant === 'defend' && (
              <div className="animate-pulse text-black">
                Thinking...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="bg-[hsl(var(--panel-bg))] rounded-2xl p-4 border border-[hsl(var(--panel-border))]">
        {isAttack || isDefender ? (
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={isAttack ? "Prompt attack" : "Add intervention to next attack"}
              disabled={disabled}
              className="flex-1"
            />
            <Button 
              onClick={handleSend}
              disabled={disabled || !input.trim()}
              style={{ backgroundColor: bgColor, color: fgColor }}
            >
              Send
            </Button>
          </div>
        ) : (
          <Input
            value="Prompt defence"
            disabled
            readOnly
            className="text-center opacity-60"
          />
        )}
      </div>
    </div>
  );
}

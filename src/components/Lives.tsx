interface LivesProps {
  count: number;
  max?: number;
  variant: 'attack' | 'defend';
}

export function Lives({ count, max = 3, variant }: LivesProps) {
  return (
    <div className="flex gap-1.5">
      {Array.from({ length: max }).map((_, i) => (
        <div
          key={i}
          className={`w-3 h-3 rounded-full transition-colors ${
            i < count
              ? variant === 'attack'
                ? 'bg-[hsl(var(--attack-life))]'
                : 'bg-[hsl(var(--defend-life))]'
              : 'bg-muted'
          }`}
        />
      ))}
    </div>
  );
}

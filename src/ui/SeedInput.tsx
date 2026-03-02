import { useState, useCallback } from 'react';

interface SeedInputProps {
  currentSeed: string;
  onGenerate: (seed: string) => void;
}

export function SeedInput({ currentSeed, onGenerate }: SeedInputProps) {
  const [value, setValue] = useState(currentSeed);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const seed = value.trim() || `seed_${Date.now()}`;
      setValue(seed);
      onGenerate(seed);
    },
    [value, onGenerate]
  );

  const handleRandom = useCallback(() => {
    const seed = `seed_${Math.random().toString(36).slice(2, 10)}`;
    setValue(seed);
    onGenerate(seed);
  }, [onGenerate]);

  return (
    <form className="seed-input" onSubmit={handleSubmit}>
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Enter a seed..."
        spellCheck={false}
      />
      <button type="submit">Generate</button>
      <button type="button" onClick={handleRandom}>
        Random
      </button>
    </form>
  );
}

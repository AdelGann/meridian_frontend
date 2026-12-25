export type OcoPlan = {
  half: number;
  tp10: number;
  tp15: number;
  stopPct: number;
};

export function computeOco(capital: number, entry: number, support2: number, stop: number): OcoPlan {
  return {
    half: capital / 2,
    tp10: entry * 1.1,
    tp15: entry * 1.15,
    stopPct: entry > 0 ? ((entry - stop) / entry) * 100 : 0,
  };
}

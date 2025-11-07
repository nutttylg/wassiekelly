// Kelly Criterion Calculator

/**
 * Calculate optimal bet size using Kelly Criterion
 * Formula: f* = (bp - q) / b
 * where:
 * - f* is the fraction of bankroll to bet
 * - b is the odds received on the bet (net odds, i.e., you win b units for every 1 unit bet)
 * - p is the probability of winning
 * - q is the probability of losing (1 - p)
 */

export interface KellyParams {
  winRate: number; // probability of winning (0 to 1)
  avgWinRatio: number; // average win / average loss (e.g., 2 means you win 2x what you lose on average)
}

export function calculateKelly(params: KellyParams): number {
  const { winRate, avgWinRatio } = params;

  if (winRate <= 0 || winRate >= 1) {
    throw new Error("Win rate must be between 0 and 1");
  }

  if (avgWinRatio <= 0) {
    throw new Error("Average win ratio must be positive");
  }

  const p = winRate; // probability of winning
  const q = 1 - p; // probability of losing
  const b = avgWinRatio; // odds ratio

  // Kelly formula: f* = (bp - q) / b
  const kelly = (b * p - q) / b;

  // If kelly is negative, it means the bet has negative expected value
  return Math.max(0, kelly);
}

/**
 * Calculate fractional Kelly for more conservative betting
 * @param kelly - Full Kelly percentage
 * @param fraction - Fraction to use (e.g., 0.5 for half Kelly, 0.25 for quarter Kelly)
 */
export function fractionalKelly(kelly: number, fraction: number): number {
  if (fraction <= 0 || fraction > 1) {
    throw new Error("Fraction must be between 0 and 1");
  }
  return kelly * fraction;
}

/**
 * Calculate position size based on Kelly percentage and bankroll
 */
export function calculatePositionSize(
  bankroll: number,
  kellyPercentage: number
): number {
  return bankroll * kellyPercentage;
}

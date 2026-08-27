// Centralized data contracts for TAILS — reused across all modules.

export interface BankrollState {
  currentBalance: number;
  startingBalance: number;
  totalProfit: number;
  roiPercentage: number;
  winRecord: { wins: number; losses: number; pushes: number };
  clvStat: number;
  circuitBreakerActive: boolean;
  history: EquityPoint[];
}

export interface EquityPoint {
  date: string;
  actualBankroll: number; // AV (Cyan)
  expectedValue: number; // EV (Green)
  clv: number;
}

export interface EnvironmentalFactor {
  temperatureFahrenheit: number;
  windSpeedMph: number;
  windDirection: string;
  stadiumType: "OPEN" | "DOME" | "RETRACTABLE_CLOSED" | "RETRACTABLE_OPEN";
  altitudeFeet: number;
  travelDistanceMiles: number;
  restDaysDifference: number;
}

export interface BetPick {
  id: string;
  sport: "NBA" | "NFL" | "MLB";
  matchup: string;
  gameTime: string;
  pickName: string;
  odds: string;
  decimalOdds: number;
  trueProbability: number;
  evPercentage: number;
  sharpBook: string;
  bestBook: string;
  units: number;
  tier: "FREE" | "PRO";
  status: "PENDING" | "WON" | "LOST" | "PUSH" | "VOID";
  environmental: EnvironmentalFactor;
  rationale: {
    sharpDeVig: string;
    situational: string;
    environmentalNote: string;
    garbageTimeFilter: string;
  };
  // Multi-book price snapshot captured at wave release (book label -> price).
  bookOdds?: Record<string, string>;
}

export interface ParlayTicket {
  id: string;
  title: string;
  totalOdds: string;
  combinedEV: number;
  recommendedKellyStake: number;
  legs: BetPick[];
  tier: "FREE" | "PRO";
  status: "PENDING" | "WON" | "LOST";
  correlationFactor: number;
}

export interface LineShoppingItem {
  id: string;
  sport: string;
  game: string;
  commenceTime: string;
  market: string;
  pinnacleOdds: string;
  draftkingsOdds: string;
  fanduelOdds: string;
  betmgmOdds: string;
  caesarsOdds: string;
  bestOddsBook: string;
  evEdge: number;
}

export interface TwitterLog {
  id: string;
  timestamp: string;
  tweetText: string;
  likes: number;
  retweets: number;
  status: "SENT" | "SCHEDULED";
  type: "MORNING_FREE_PICK" | "RECAP" | "BANKROLL_UPDATE";
}
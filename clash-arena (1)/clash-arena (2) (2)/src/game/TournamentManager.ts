import { FIGHTER_IDS } from '../data/fighters.ts';
import type { FighterId, TournamentMatchNode } from '../types.ts';

export class TournamentManager {
  private playerFighter: FighterId = 'DARSHIL';
  private matches: TournamentMatchNode[] = [];
  private champion: FighterId | null = null;
  private eliminated = false;

  startNewTournament(playerFighter: FighterId): void {
    this.playerFighter = playerFighter;
    this.champion = null;
    this.eliminated = false;

    // Shuffle the remaining fighters and take 7 opponents for the 8-slot bracket
    const others = FIGHTER_IDS.filter((id) => id !== playerFighter);
    for (let i = others.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }

    const roster: FighterId[] = [playerFighter, ...others.slice(0, 7)];

    this.matches = [
      // Quarterfinals (Round 1)
      {
        id: 'QF1',
        round: 1,
        fighterA: roster[0],
        fighterB: roster[1],
        winner: null,
        isPlayerMatch: true,
      },
      {
        id: 'QF2',
        round: 1,
        fighterA: roster[2],
        fighterB: roster[3],
        winner: null,
        isPlayerMatch: false,
      },
      {
        id: 'QF3',
        round: 1,
        fighterA: roster[4],
        fighterB: roster[5],
        winner: null,
        isPlayerMatch: false,
      },
      {
        id: 'QF4',
        round: 1,
        fighterA: roster[6],
        fighterB: roster[7],
        winner: null,
        isPlayerMatch: false,
      },
      // Semifinals (Round 2)
      {
        id: 'SF1',
        round: 2,
        fighterA: null,
        fighterB: null,
        winner: null,
        isPlayerMatch: false,
      },
      {
        id: 'SF2',
        round: 2,
        fighterA: null,
        fighterB: null,
        winner: null,
        isPlayerMatch: false,
      },
      // Grand Final (Round 3)
      {
        id: 'FINAL',
        round: 3,
        fighterA: null,
        fighterB: null,
        winner: null,
        isPlayerMatch: false,
      },
    ];
  }

  getMatches(): TournamentMatchNode[] {
    return this.matches;
  }

  getPlayerFighter(): FighterId {
    return this.playerFighter;
  }

  getChampion(): FighterId | null {
    return this.champion;
  }

  isEliminated(): boolean {
    return this.eliminated;
  }

  getNextPlayerMatch(): TournamentMatchNode | null {
    if (this.eliminated || this.champion) return null;
    return (
      this.matches.find(
        (m) =>
          m.winner === null &&
          (m.fighterA === this.playerFighter || m.fighterB === this.playerFighter) &&
          m.fighterA !== null &&
          m.fighterB !== null,
      ) ?? null
    );
  }

  getNextOpponent(): FighterId | null {
    const next = this.getNextPlayerMatch();
    if (!next) return null;
    return next.fighterA === this.playerFighter ? next.fighterB : next.fighterA;
  }

  recordPlayerMatchResult(playerWon: boolean): void {
    const current = this.getNextPlayerMatch();
    if (!current || !current.fighterA || !current.fighterB) return;

    const opponent =
      current.fighterA === this.playerFighter
        ? current.fighterB
        : current.fighterA;
    current.winner = playerWon ? this.playerFighter : opponent;

    // Simulate all other unresolved CPU matches in the same round
    for (const m of this.matches) {
      if (m.round === current.round && m.winner === null && m.fighterA && m.fighterB) {
        m.winner = Math.random() < 0.5 ? m.fighterA : m.fighterB;
      }
    }

    // Advance winners to next round
    if (current.round === 1) {
      const sf1 = this.matches[4];
      const sf2 = this.matches[5];
      sf1.fighterA = this.matches[0].winner;
      sf1.fighterB = this.matches[1].winner;
      sf1.isPlayerMatch =
        sf1.fighterA === this.playerFighter || sf1.fighterB === this.playerFighter;
      sf2.fighterA = this.matches[2].winner;
      sf2.fighterB = this.matches[3].winner;
      sf2.isPlayerMatch =
        sf2.fighterA === this.playerFighter || sf2.fighterB === this.playerFighter;
    } else if (current.round === 2) {
      const fin = this.matches[6];
      fin.fighterA = this.matches[4].winner;
      fin.fighterB = this.matches[5].winner;
      fin.isPlayerMatch =
        fin.fighterA === this.playerFighter || fin.fighterB === this.playerFighter;
    } else if (current.round === 3) {
      this.champion = this.matches[6].winner;
    }

    if (!playerWon) {
      this.eliminated = true;
      // Finish simulating the rest of the bracket to crown an honest champion
      this.simulateRemainingMatches();
    }
  }

  private simulateRemainingMatches(): void {
    for (const round of [1, 2, 3] as const) {
      for (const m of this.matches) {
        if (m.round === round && m.winner === null && m.fighterA && m.fighterB) {
          m.winner = Math.random() < 0.5 ? m.fighterA : m.fighterB;
        }
      }
      if (round === 1) {
        this.matches[4].fighterA = this.matches[0].winner;
        this.matches[4].fighterB = this.matches[1].winner;
        this.matches[5].fighterA = this.matches[2].winner;
        this.matches[5].fighterB = this.matches[3].winner;
      } else if (round === 2) {
        this.matches[6].fighterA = this.matches[4].winner;
        this.matches[6].fighterB = this.matches[5].winner;
      } else {
        this.champion = this.matches[6].winner;
      }
    }
  }
}

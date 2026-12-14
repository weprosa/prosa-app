export type MatchStatus = 'pending' | 'accepted' | 'declined';
export type MatchDirection = 'sent' | 'received';

export type MatchRequest = {
  id: number;
  status: MatchStatus;
  direction: MatchDirection;
  person: { id: number; nickname: string };
};

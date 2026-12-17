export interface ConcertRepertoireEntry {
  concertId: number;
  repertoireItemId: number;
  orderIndex: number;
  durationMinutes: number | null;
  stageRequirements: string | null;
  title: string;
  composer: string | null;
  arranger: string | null;
}

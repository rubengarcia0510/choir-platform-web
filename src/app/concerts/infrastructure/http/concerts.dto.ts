export interface ConcertDto {
  id: number;
  choirId: number;
  title: string;
  concertDate: string;
  venue: string | null;
  status: string;
}

export interface ConcertRepertoireEntryDto {
  concertId: number;
  repertoireItemId: number;
  orderIndex: number;
  durationMinutes: number | null;
  stageRequirements: string | null;
  title: string;
  composer: string | null;
  arranger: string | null;
}

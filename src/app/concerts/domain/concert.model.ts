export interface Concert {
  id: number;
  choirId: number;
  title: string;
  concertDate: string;
  venue: string | null;
  status: string;
}

import { Observable } from 'rxjs';

export interface FormationRosterSinger {
  id: number;
  displayName: string;
  voicePart: string | null;
  voiceSectionId: number | null;
}

export interface SingersRosterState {
  singers: FormationRosterSinger[];
  loading: boolean;
  error: string | null;
}

export abstract class SingersRosterPort {
  abstract watchRoster(choirId: number): Observable<SingersRosterState>;
  abstract loadRoster(choirId: number): void;
  abstract refreshRoster(choirId: number): void;
}

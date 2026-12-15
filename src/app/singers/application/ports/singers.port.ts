import { Observable } from 'rxjs';
import { Singer } from '../../domain/singer.model';

export interface SingerCommand {
  displayName: string;
  email: string | null;
  voicePart: string | null;
  voiceSectionId: number | null;
  mobility: string | null;
  restrictions: string | null;
}

export abstract class SingersPort {
  abstract list(choirId: number, includeInactive?: boolean): Observable<Singer[]>;
  abstract create(choirId: number, command: SingerCommand): Observable<Singer>;
  abstract update(
    choirId: number,
    singerId: number,
    command: SingerCommand
  ): Observable<Singer>;
  abstract deactivate(choirId: number, singerId: number): Observable<void>;
  abstract reactivate(choirId: number, singerId: number): Observable<Singer>;
}

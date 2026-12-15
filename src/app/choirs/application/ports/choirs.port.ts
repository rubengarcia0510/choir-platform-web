import { Observable } from 'rxjs';
import { Choir } from '../../domain/choir.model';

export interface CreateChoirCommand {
  name: string;
  description: string | null;
}

export abstract class ChoirsPort {
  abstract list(includeArchived?: boolean): Observable<Choir[]>;
  abstract create(command: CreateChoirCommand): Observable<Choir>;
  abstract update(choirId: number, command: CreateChoirCommand): Observable<Choir>;
  abstract archive(choirId: number): Observable<void>;
}

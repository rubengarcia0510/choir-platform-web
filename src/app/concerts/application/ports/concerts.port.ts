import { Observable } from 'rxjs';

import { Concert } from '../../domain/concert.model';
import { ConcertRepertoireEntry } from '../../domain/concert-repertoire-entry.model';

export abstract class ConcertsPort {
  abstract listConcerts(choirId: number): Observable<Concert[]>;
  abstract listConcertRepertoire(
    choirId: number,
    concertId: number
  ): Observable<ConcertRepertoireEntry[]>;
}

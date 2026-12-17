import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { ConcertsPort } from '../../application/ports/concerts.port';
import { Concert } from '../../domain/concert.model';
import { ConcertRepertoireEntry } from '../../domain/concert-repertoire-entry.model';
import {
  ConcertDto,
  ConcertRepertoireEntryDto
} from './concerts.dto';
import {
  toConcert,
  toConcertRepertoireEntry
} from './concerts.mapper';

@Injectable({ providedIn: 'root' })
export class ConcertsHttpAdapter implements ConcertsPort {
  private readonly http = inject(HttpClient);

  listConcerts(choirId: number): Observable<Concert[]> {
    return this.http.get<ConcertDto[]>(
      `/api/choirs/${choirId}/concerts`,
      { withCredentials: true }
    ).pipe(map(concerts => concerts.map(toConcert)));
  }

  listConcertRepertoire(
    choirId: number,
    concertId: number
  ): Observable<ConcertRepertoireEntry[]> {
    return this.http.get<ConcertRepertoireEntryDto[]>(
      `/api/choirs/${choirId}/concerts/${concertId}/repertoire`,
      { withCredentials: true }
    ).pipe(map(entries => entries.map(toConcertRepertoireEntry)));
  }
}

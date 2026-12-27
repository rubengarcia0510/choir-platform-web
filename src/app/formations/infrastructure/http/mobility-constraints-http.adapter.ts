import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import {
  CreateMobilityConstraintCommand,
  MobilityConstraintsPort,
  UpdateMobilityConstraintCommand,
} from '../../application/ports/mobility-constraints.port';
import { MobilityConstraint } from '../../domain/mobility-constraint.model';
import {
  CreateMobilityConstraintDto,
  MobilityConstraintDto,
  UpdateMobilityConstraintDto,
} from './physical-constraints.dto';
import { toMobilityConstraint } from './physical-constraints.mapper';

@Injectable({ providedIn: 'root' })
export class MobilityConstraintsHttpAdapter implements MobilityConstraintsPort {
  private readonly http = inject(HttpClient);

  list(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
  ): Observable<MobilityConstraint[]> {
    return this.http
      .get<MobilityConstraintDto[]>(
        this.baseUrl(choirId, concertId, repertoireItemId, formationId),
        { withCredentials: true },
      )
      .pipe(map((items) => items.map(toMobilityConstraint)));
  }

  create(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    command: CreateMobilityConstraintCommand,
  ): Observable<MobilityConstraint> {
    const body: CreateMobilityConstraintDto = { ...command };
    return this.http
      .post<MobilityConstraintDto>(
        `${this.baseUrl(choirId, concertId, repertoireItemId, formationId)}/mobility`,
        body,
        { withCredentials: true },
      )
      .pipe(map(toMobilityConstraint));
  }

  update(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    constraintId: number,
    command: UpdateMobilityConstraintCommand,
  ): Observable<MobilityConstraint> {
    const body: UpdateMobilityConstraintDto = { ...command };
    return this.http
      .put<MobilityConstraintDto>(
        `${this.baseUrl(choirId, concertId, repertoireItemId, formationId)}/${constraintId}`,
        body,
        { withCredentials: true },
      )
      .pipe(map(toMobilityConstraint));
  }

  delete(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    constraintId: number,
  ): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl(choirId, concertId, repertoireItemId, formationId)}/${constraintId}`,
      { withCredentials: true },
    );
  }

  private baseUrl(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
  ): string {
    return `/api/choirs/${choirId}/concerts/${concertId}/repertoire/${repertoireItemId}/formations/${formationId}/constraints/physical`;
  }
}

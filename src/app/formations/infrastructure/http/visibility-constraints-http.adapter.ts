import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import {
  CreateVisibilityConstraintCommand,
  UpdateVisibilityConstraintCommand,
  VisibilityConstraintsPort,
} from '../../application/ports/visibility-constraints.port';
import { VisibilityConstraint } from '../../domain/visibility-constraint.model';
import {
  CreateVisibilityConstraintDto,
  UpdateVisibilityConstraintDto,
  VisibilityConstraintDto,
} from './physical-constraints.dto';
import { toVisibilityConstraint } from './physical-constraints.mapper';

@Injectable({ providedIn: 'root' })
export class VisibilityConstraintsHttpAdapter implements VisibilityConstraintsPort {
  private readonly http = inject(HttpClient);

  list(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
  ): Observable<VisibilityConstraint[]> {
    return this.http
      .get<VisibilityConstraintDto[]>(
        this.baseUrl(choirId, concertId, repertoireItemId, formationId),
        { withCredentials: true },
      )
      .pipe(map((items) => items.map(toVisibilityConstraint)));
  }

  create(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    command: CreateVisibilityConstraintCommand,
  ): Observable<VisibilityConstraint> {
    const body: CreateVisibilityConstraintDto = { ...command };
    return this.http
      .post<VisibilityConstraintDto>(
        this.baseUrl(choirId, concertId, repertoireItemId, formationId),
        body,
        { withCredentials: true },
      )
      .pipe(map(toVisibilityConstraint));
  }

  update(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    constraintId: number,
    command: UpdateVisibilityConstraintCommand,
  ): Observable<VisibilityConstraint> {
    const body: UpdateVisibilityConstraintDto = { ...command };
    return this.http
      .put<VisibilityConstraintDto>(
        `${this.baseUrl(choirId, concertId, repertoireItemId, formationId)}/${constraintId}`,
        body,
        { withCredentials: true },
      )
      .pipe(map(toVisibilityConstraint));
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
    return `/api/choirs/${choirId}/concerts/${concertId}/repertoire/${repertoireItemId}/formations/${formationId}/visibility-constraints`;
  }
}

import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import {
  CreateProximityConstraintCommand,
  ProximityConstraintsPort,
  UpdateProximityConstraintCommand,
} from '../../application/ports/proximity-constraints.port';
import { ProximityConstraint } from '../../domain/proximity-constraint.model';
import {
  CreateProximityConstraintDto,
  ProximityConstraintDto,
  UpdateProximityConstraintDto,
} from './proximity-constraints.dto';
import { toProximityConstraint } from './proximity-constraints.mapper';

@Injectable({ providedIn: 'root' })
export class ProximityConstraintsHttpAdapter implements ProximityConstraintsPort {
  private readonly http = inject(HttpClient);

  list(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
  ): Observable<ProximityConstraint[]> {
    return this.http
      .get<ProximityConstraintDto[]>(
        this.constraintsUrl(choirId, concertId, repertoireItemId, formationId),
        { withCredentials: true },
      )
      .pipe(map((items) => items.map(toProximityConstraint)));
  }

  create(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    command: CreateProximityConstraintCommand,
  ): Observable<ProximityConstraint> {
    const body: CreateProximityConstraintDto = {
      singerOneId: command.singerOneId,
      singerTwoId: command.singerTwoId,
      maxDistance: command.maxDistance,
    };
    return this.http
      .post<ProximityConstraintDto>(
        this.constraintsUrl(choirId, concertId, repertoireItemId, formationId),
        body,
        { withCredentials: true },
      )
      .pipe(map(toProximityConstraint));
  }

  update(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    constraintId: number,
    command: UpdateProximityConstraintCommand,
  ): Observable<ProximityConstraint> {
    const body: UpdateProximityConstraintDto = {
      maxDistance: command.maxDistance,
      active: command.active,
    };
    return this.http
      .put<ProximityConstraintDto>(
        `${this.constraintsUrl(choirId, concertId, repertoireItemId, formationId)}/${constraintId}`,
        body,
        { withCredentials: true },
      )
      .pipe(map(toProximityConstraint));
  }

  delete(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    constraintId: number,
  ): Observable<void> {
    return this.http.delete<void>(
      `${this.constraintsUrl(choirId, concertId, repertoireItemId, formationId)}/${constraintId}`,
      { withCredentials: true },
    );
  }

  private constraintsUrl(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
  ): string {
    return `/api/choirs/${choirId}/concerts/${concertId}/repertoire/${repertoireItemId}/formations/${formationId}/proximity-constraints`;
  }
}

import { Observable } from 'rxjs';

import { ProximityConstraint } from '../../domain/proximity-constraint.model';

export interface CreateProximityConstraintCommand {
  singerOneId: number;
  singerTwoId: number;
  maxDistance: number;
}

export interface UpdateProximityConstraintCommand {
  maxDistance: number;
  active: boolean;
}

export abstract class ProximityConstraintsPort {
  abstract list(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
  ): Observable<ProximityConstraint[]>;

  abstract create(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    command: CreateProximityConstraintCommand,
  ): Observable<ProximityConstraint>;

  abstract update(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    constraintId: number,
    command: UpdateProximityConstraintCommand,
  ): Observable<ProximityConstraint>;

  abstract delete(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    constraintId: number,
  ): Observable<void>;
}

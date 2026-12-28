import { Observable } from 'rxjs';

import { VisibilityConstraint } from '../../domain/visibility-constraint.model';

export interface CreateVisibilityConstraintCommand {
  protectedSingerId: number;
}

export interface UpdateVisibilityConstraintCommand {
  active: boolean;
}

export abstract class VisibilityConstraintsPort {
  abstract list(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
  ): Observable<VisibilityConstraint[]>;

  abstract create(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    command: CreateVisibilityConstraintCommand,
  ): Observable<VisibilityConstraint>;

  abstract update(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    constraintId: number,
    command: UpdateVisibilityConstraintCommand,
  ): Observable<VisibilityConstraint>;

  abstract delete(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    constraintId: number,
  ): Observable<void>;
}

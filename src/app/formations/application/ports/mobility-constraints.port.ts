import { Observable } from 'rxjs';

import { MobilityConstraint } from '../../domain/mobility-constraint.model';

export interface CreateMobilityConstraintCommand {
  singerId: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface UpdateMobilityConstraintCommand {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  active: boolean;
}

export abstract class MobilityConstraintsPort {
  abstract list(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
  ): Observable<MobilityConstraint[]>;

  abstract create(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    command: CreateMobilityConstraintCommand,
  ): Observable<MobilityConstraint>;

  abstract update(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    constraintId: number,
    command: UpdateMobilityConstraintCommand,
  ): Observable<MobilityConstraint>;

  abstract delete(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    constraintId: number,
  ): Observable<void>;
}

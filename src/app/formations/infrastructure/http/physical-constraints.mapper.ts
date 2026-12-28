import { MobilityConstraint } from '../../domain/mobility-constraint.model';
import { VisibilityConstraint } from '../../domain/visibility-constraint.model';
import { MobilityConstraintDto, VisibilityConstraintDto } from './physical-constraints.dto';

export function toMobilityConstraint(dto: MobilityConstraintDto): MobilityConstraint {
  return {
    id: dto.id,
    formationId: dto.formationId,
    singerId: dto.singerId,
    minX: dto.minX,
    maxX: dto.maxX,
    minY: dto.minY,
    maxY: dto.maxY,
    active: dto.active,
    createdAt: dto.createdAt,
  };
}

export function toVisibilityConstraint(dto: VisibilityConstraintDto): VisibilityConstraint {
  return {
    id: dto.id,
    formationId: dto.formationId,
    protectedSingerId: dto.protectedSingerId,
    active: dto.active,
    createdAt: dto.createdAt,
  };
}

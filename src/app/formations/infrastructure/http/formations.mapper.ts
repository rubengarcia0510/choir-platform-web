import {
  CreateFormationResult,
  Formation
} from '../../domain/formation.model';
import { FormationDraft } from '../../domain/formation-draft.model';
import { FormationDraftPosition } from '../../domain/formation-draft-position.model';
import {
  CreateFormationResultDto,
  FormationDraftDto,
  FormationDraftPositionDto,
  FormationDto
} from './formations.dto';

export function toFormation(dto: FormationDto): Formation {
  return {
    id: dto.id,
    name: dto.name,
    description: dto.description
  };
}

export function toCreateFormationResult(
  dto: CreateFormationResultDto
): CreateFormationResult {
  return {
    ...toFormation(dto),
    draftVersionId: dto.draftVersionId,
    versionNumber: dto.versionNumber,
    status: dto.status
  };
}

export function toFormationDraftPosition(
  dto: FormationDraftPositionDto
): FormationDraftPosition {
  return {
    id: dto.id,
    singerId: dto.singerId,
    singerNameSnapshot: dto.singerNameSnapshot,
    voicePartSnapshot: dto.voicePartSnapshot,
    voiceSectionIdSnapshot: dto.voiceSectionIdSnapshot,
    voiceSectionNameSnapshot: dto.voiceSectionNameSnapshot,
    divisionNumberSnapshot: dto.divisionNumberSnapshot,
    positionLabel: dto.positionLabel,
    x: dto.x,
    y: dto.y,
    locked: dto.locked
  };
}

export function toFormationDraft(dto: FormationDraftDto): FormationDraft {
  return {
    formationId: dto.formationId,
    name: dto.name,
    description: dto.description,
    draftVersionId: dto.draftVersionId,
    versionNumber: dto.versionNumber,
    status: dto.status,
    notes: dto.notes,
    createdAt: dto.createdAt,
    positions: dto.positions.map(toFormationDraftPosition)
  };
}

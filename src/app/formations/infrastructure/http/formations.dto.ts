export interface FormationDto {
  id: number;
  name: string;
  description: string | null;
}

export interface CreateFormationResultDto extends FormationDto {
  draftVersionId: number;
  versionNumber: number;
  status: string;
}

export interface FormationDraftPositionDto {
  id: number;
  singerId: number;
  singerNameSnapshot: string | null;
  voicePartSnapshot: string | null;
  voiceSectionIdSnapshot: number | null;
  voiceSectionNameSnapshot: string | null;
  divisionNumberSnapshot: number | null;
  positionLabel: string | null;
  x: number;
  y: number;
  locked: boolean;
}

export interface FormationDraftDto {
  formationId: number;
  name: string;
  description: string | null;
  draftVersionId: number;
  versionNumber: number;
  status: string;
  notes: string | null;
  createdAt: string | null;
  positions: FormationDraftPositionDto[];
}

export interface SaveFormationPositionsDto {
  positions: Array<{
    singerId: number;
    positionLabel?: string | null;
    x: number;
    y: number;
  }>;
}

export interface FormationDraftPosition {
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

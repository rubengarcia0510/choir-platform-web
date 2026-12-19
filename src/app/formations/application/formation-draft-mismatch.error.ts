export class FormationDraftMismatchError extends Error {
  constructor() {
    super('Formation draft does not belong to the requested formation.');
    this.name = 'FormationDraftMismatchError';
  }
}

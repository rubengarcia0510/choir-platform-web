import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { FormationDraft } from '../domain/formation-draft.model';
import { FormationDraftMismatchError } from './formation-draft-mismatch.error';
import { FormationPositionsPort } from './ports/formation-positions.port';
import { SaveFormationPositionsUseCase } from './save-formation-positions.use-case';

describe('SaveFormationPositionsUseCase', () => {
  const saveDraftPositions = vi.fn();
  const draft: FormationDraft = {
    formationId: 40,
    name: 'Formación inicial',
    description: null,
    draftVersionId: 50,
    versionNumber: 1,
    status: 'DRAFT',
    notes: null,
    createdAt: null,
    positions: [],
  };

  beforeEach(() => {
    saveDraftPositions.mockReset().mockReturnValue(of(draft));

    TestBed.configureTestingModule({
      providers: [
        SaveFormationPositionsUseCase,
        {
          provide: FormationPositionsPort,
          useValue: { saveDraftPositions },
        },
      ],
    });
  });

  it('guarda las posiciones usando la versión del borrador seleccionado', () => {
    const useCase = TestBed.inject(SaveFormationPositionsUseCase);
    const positions = [{ singerId: 7, x: 25, y: 60 }];

    useCase.execute({
      choirId: 10,
      concertId: 20,
      repertoireItemId: 30,
      formationId: 40,
      draft,
      positions,
    }).subscribe();

    expect(saveDraftPositions).toHaveBeenCalledWith(
      10,
      20,
      30,
      40,
      50,
      { positions }
    );
  });

  it('rechaza un borrador de otra formación sin invocar el puerto', () => {
    const useCase = TestBed.inject(SaveFormationPositionsUseCase);
    let receivedError: unknown;

    useCase.execute({
      choirId: 10,
      concertId: 20,
      repertoireItemId: 30,
      formationId: 41,
      draft,
      positions: [],
    }).subscribe({ error: (error: unknown) => receivedError = error });

    expect(receivedError).toBeInstanceOf(FormationDraftMismatchError);
    expect(saveDraftPositions).not.toHaveBeenCalled();
  });
});

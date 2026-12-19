import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { FormationDraft } from '../domain/formation-draft.model';
import { FormationDraftMismatchError } from './formation-draft-mismatch.error';
import { FormationPositionLocksPort } from './ports/formation-position-locks.port';
import { ChangeFormationPositionLockUseCase } from './change-formation-position-lock.use-case';

describe('ChangeFormationPositionLockUseCase', () => {
  const lockPosition = vi.fn();
  const unlockPosition = vi.fn();
  const draft: FormationDraft = {
    formationId: 40,
    name: 'Formación inicial',
    description: null,
    draftVersionId: 50,
    versionNumber: 1,
    status: 'DRAFT',
    notes: null,
    createdAt: null,
    positions: [
      {
        id: 60,
        singerId: 7,
        singerNameSnapshot: 'Ana',
        voicePartSnapshot: 'Soprano',
        voiceSectionIdSnapshot: 2,
        voiceSectionNameSnapshot: 'Sopranos',
        divisionNumberSnapshot: null,
        positionLabel: null,
        x: 25,
        y: 60,
        locked: false,
      },
    ],
  };

  beforeEach(() => {
    lockPosition.mockReset().mockReturnValue(of(undefined));
    unlockPosition.mockReset().mockReturnValue(of(undefined));

    TestBed.configureTestingModule({
      providers: [
        ChangeFormationPositionLockUseCase,
        {
          provide: FormationPositionLocksPort,
          useValue: { lockPosition, unlockPosition },
        },
      ],
    });
  });

  it('bloquea la posición persistida que pertenece a la coreuta y versión indicadas', () => {
    const useCase = TestBed.inject(ChangeFormationPositionLockUseCase);

    useCase
      .execute({
        choirId: 10,
        concertId: 20,
        repertoireItemId: 30,
        formationId: 40,
        draft,
        singerId: 7,
        positionId: 60,
        locked: true,
      })
      ?.subscribe();

    expect(lockPosition).toHaveBeenCalledWith(10, 20, 30, 40, 50, 60);
    expect(unlockPosition).not.toHaveBeenCalled();
  });

  it('desbloquea la posición persistida cuando se solicita el estado inverso', () => {
    const useCase = TestBed.inject(ChangeFormationPositionLockUseCase);
    const lockedDraft = {
      ...draft,
      positions: draft.positions.map((position) => ({ ...position, locked: true })),
    };

    useCase
      .execute({
        choirId: 10,
        concertId: 20,
        repertoireItemId: 30,
        formationId: 40,
        draft: lockedDraft,
        singerId: 7,
        positionId: 60,
        locked: false,
      })
      ?.subscribe();

    expect(unlockPosition).toHaveBeenCalledWith(10, 20, 30, 40, 50, 60);
    expect(lockPosition).not.toHaveBeenCalled();
  });

  it('rechaza un borrador de otra formación sin invocar el puerto', () => {
    const useCase = TestBed.inject(ChangeFormationPositionLockUseCase);
    let receivedError: unknown;

    useCase
      .execute({
        choirId: 10,
        concertId: 20,
        repertoireItemId: 30,
        formationId: 41,
        draft,
        singerId: 7,
        positionId: 60,
        locked: true,
      })
      ?.subscribe({ error: (error: unknown) => receivedError = error });

    expect(receivedError).toBeInstanceOf(FormationDraftMismatchError);
    expect(lockPosition).not.toHaveBeenCalled();
    expect(unlockPosition).not.toHaveBeenCalled();
  });

  it('no envía mutaciones para una posición ajena o ya en el estado solicitado', () => {
    const useCase = TestBed.inject(ChangeFormationPositionLockUseCase);

    const foreignPosition = useCase.execute({
      choirId: 10,
      concertId: 20,
      repertoireItemId: 30,
      formationId: 40,
      draft,
      singerId: 8,
      positionId: 60,
      locked: true,
    });
    const unchangedPosition = useCase.execute({
      choirId: 10,
      concertId: 20,
      repertoireItemId: 30,
      formationId: 40,
      draft: {
        ...draft,
        positions: draft.positions.map((position) => ({ ...position, locked: true })),
      },
      singerId: 7,
      positionId: 60,
      locked: true,
    });

    expect(foreignPosition).toBeNull();
    expect(unchangedPosition).toBeNull();
    expect(lockPosition).not.toHaveBeenCalled();
    expect(unlockPosition).not.toHaveBeenCalled();
  });
});

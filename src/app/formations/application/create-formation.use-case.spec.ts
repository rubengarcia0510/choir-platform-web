import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { FormationDraftsPort } from './ports/formation-drafts.port';
import { CreateFormationUseCase, FormationNameRequiredError } from './create-formation.use-case';

describe('CreateFormationUseCase', () => {
  const createFormation = vi.fn();

  beforeEach(() => {
    createFormation.mockReset().mockReturnValue(
      of({
        id: 40,
        name: 'Formación inicial',
        description: null,
        draftVersionId: 50,
        versionNumber: 1,
        status: 'DRAFT',
      }),
    );

    TestBed.configureTestingModule({
      providers: [
        CreateFormationUseCase,
        {
          provide: FormationDraftsPort,
          useValue: { createFormation },
        },
      ],
    });
  });

  it('normaliza nombre y descripción antes de crear la formación', () => {
    const useCase = TestBed.inject(CreateFormationUseCase);

    useCase
      .execute(10, 20, 30, {
        name: '  Formación inicial  ',
        description: '  Ensayo  ',
      })
      .subscribe();

    expect(createFormation).toHaveBeenCalledWith(10, 20, 30, {
      name: 'Formación inicial',
      description: 'Ensayo',
    });
  });

  it('rechaza nombres vacíos sin llamar al puerto', () => {
    const useCase = TestBed.inject(CreateFormationUseCase);
    let receivedError: unknown;

    useCase
      .execute(10, 20, 30, {
        name: '   ',
        description: 'Ensayo',
      })
      .subscribe({
        error: (error) => {
          receivedError = error;
        },
      });

    expect(receivedError).toBeInstanceOf(FormationNameRequiredError);
    expect(createFormation).not.toHaveBeenCalled();
  });

  it('convierte una descripción vacía en null', () => {
    const useCase = TestBed.inject(CreateFormationUseCase);

    useCase
      .execute(10, 20, 30, {
        name: 'Formación inicial',
        description: '  ',
      })
      .subscribe();

    expect(createFormation).toHaveBeenCalledWith(10, 20, 30, {
      name: 'Formación inicial',
      description: null,
    });
  });
});

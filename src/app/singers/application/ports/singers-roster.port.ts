import { Signal } from '@angular/core';
import { Singer } from '../../domain/singer.model';

export abstract class SingersRosterPort {
  abstract readonly singersByChoir: Signal<Record<string, Singer[]>>;
  abstract readonly loadingByChoir: Signal<Record<string, boolean>>;
  abstract readonly errorsByChoir: Signal<Record<string, string | null>>;
  abstract loadSingers(choirId: number, force?: boolean): void;
  abstract refreshSingers(choirId: number): void;
}

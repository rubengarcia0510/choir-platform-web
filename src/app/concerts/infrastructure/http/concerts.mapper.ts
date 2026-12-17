import { Concert } from '../../domain/concert.model';
import { ConcertRepertoireEntry } from '../../domain/concert-repertoire-entry.model';
import {
  ConcertDto,
  ConcertRepertoireEntryDto
} from './concerts.dto';

export function toConcert(dto: ConcertDto): Concert {
  return {
    id: dto.id,
    choirId: dto.choirId,
    title: dto.title,
    concertDate: dto.concertDate,
    venue: dto.venue,
    status: dto.status
  };
}

export function toConcertRepertoireEntry(
  dto: ConcertRepertoireEntryDto
): ConcertRepertoireEntry {
  return {
    concertId: dto.concertId,
    repertoireItemId: dto.repertoireItemId,
    orderIndex: dto.orderIndex,
    durationMinutes: dto.durationMinutes,
    stageRequirements: dto.stageRequirements,
    title: dto.title,
    composer: dto.composer,
    arranger: dto.arranger
  };
}

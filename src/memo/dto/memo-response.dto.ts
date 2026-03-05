import { Memo } from '../entities/memo.entity';

/** API 응답용 - Memo 전체 상속 (읽기 전용) */
export interface MemoResponseDto extends Readonly<Memo> {}

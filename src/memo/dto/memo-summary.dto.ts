import { Memo } from '../entities/memo.entity';

/** 목록 조회용 - Memo에서 id, title, createdAt만 상속 */
export interface MemoSummaryDto extends Pick<Memo, 'id' | 'title' | 'createdAt'> {}

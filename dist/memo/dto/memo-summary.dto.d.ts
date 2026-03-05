import { Memo } from '../entities/memo.entity';
export interface MemoSummaryDto extends Pick<Memo, 'id' | 'title' | 'createdAt'> {
}

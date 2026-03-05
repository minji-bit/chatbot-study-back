import { Memo } from '../entities/memo.entity';
export interface UpdateMemoDto extends Partial<Pick<Memo, 'title' | 'content'>> {
}

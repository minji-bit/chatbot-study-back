import { Memo } from '../entities/memo.entity';
export interface CreateMemoDto extends Pick<Memo, 'title' | 'content'> {
}

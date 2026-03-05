import { Memo } from '../entities/memo.entity';

/** Memo의 title, content만 상속 (생성 시 id, 날짜는 서버에서 생성) */
export interface CreateMemoDto extends Pick<Memo, 'title' | 'content'> {}

import { Memo } from '../entities/memo.entity';

/** Memo의 title, content를 Partial로 상속 (수정 시 일부 필드만 전달 가능) */
export interface UpdateMemoDto extends Partial<Pick<Memo, 'title' | 'content'>> {}

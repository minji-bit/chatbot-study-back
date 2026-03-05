import { Memo } from './entities/memo.entity';
import { CreateMemoDto } from './dto/create-memo.dto';
import { UpdateMemoDto } from './dto/update-memo.dto';
export declare class MemoService {
    private memos;
    create(dto: CreateMemoDto): Memo;
    findAll(): Memo[];
    findOne(id: string): Memo;
    update(id: string, dto: UpdateMemoDto): Memo;
    remove(id: string): void;
}

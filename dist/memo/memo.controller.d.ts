import type { CreateMemoDto } from './dto/create-memo.dto';
import type { UpdateMemoDto } from './dto/update-memo.dto';
import { MemoService } from './memo.service';
export declare class MemoController {
    private readonly memoService;
    constructor(memoService: MemoService);
    create(createMemoDto: CreateMemoDto): import("./entities/memo.entity").Memo;
    findAll(): import("./entities/memo.entity").Memo[];
    findOne(id: string): import("./entities/memo.entity").Memo;
    update(id: string, updateMemoDto: UpdateMemoDto): import("./entities/memo.entity").Memo;
    remove(id: string): void;
}

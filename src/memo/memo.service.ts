import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Memo } from './entities/memo.entity';
import { CreateMemoDto } from './dto/create-memo.dto';
import { UpdateMemoDto } from './dto/update-memo.dto';

@Injectable()
export class MemoService {
  private memos = new Map<string, Memo>();

  create(dto: CreateMemoDto): Memo {
    const now = new Date();
    const memo: Memo = {
      id: randomUUID(),
      title: dto.title,
      content: dto.content,
      createdAt: now,
      updatedAt: now,
    };
    this.memos.set(memo.id, memo);
    return memo;
  }

  findAll(): Memo[] {
    return Array.from(this.memos.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
  }

  findOne(id: string): Memo {
    const memo = this.memos.get(id);
    if (!memo) {
      throw new NotFoundException(`Memo with id ${id} not found`);
    }
    return memo;
  }

  update(id: string, dto: UpdateMemoDto): Memo {
    const memo = this.findOne(id);
    const updated = {
      ...memo,
      ...(dto.title !== undefined && { title: dto.title }),
      ...(dto.content !== undefined && { content: dto.content }),
      updatedAt: new Date(),
    };
    this.memos.set(id, updated);
    return updated;
  }

  remove(id: string): void {
    if (!this.memos.has(id)) {
      throw new NotFoundException(`Memo with id ${id} not found`);
    }
    this.memos.delete(id);
  }
}

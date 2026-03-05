"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MemoService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
let MemoService = class MemoService {
    memos = new Map();
    create(dto) {
        const now = new Date();
        const memo = {
            id: (0, crypto_1.randomUUID)(),
            title: dto.title,
            content: dto.content,
            createdAt: now,
            updatedAt: now,
        };
        this.memos.set(memo.id, memo);
        return memo;
    }
    findAll() {
        return Array.from(this.memos.values()).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }
    findOne(id) {
        const memo = this.memos.get(id);
        if (!memo) {
            throw new common_1.NotFoundException(`Memo with id ${id} not found`);
        }
        return memo;
    }
    update(id, dto) {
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
    remove(id) {
        if (!this.memos.has(id)) {
            throw new common_1.NotFoundException(`Memo with id ${id} not found`);
        }
        this.memos.delete(id);
    }
};
exports.MemoService = MemoService;
exports.MemoService = MemoService = __decorate([
    (0, common_1.Injectable)()
], MemoService);
//# sourceMappingURL=memo.service.js.map
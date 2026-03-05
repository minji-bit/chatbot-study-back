"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var RedisService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedisService = void 0;
const common_1 = require("@nestjs/common");
const common_2 = require("@nestjs/common");
let RedisService = RedisService_1 = class RedisService {
    redis;
    logger = new common_2.Logger(RedisService_1.name);
    constructor(redis) {
        this.redis = redis;
        if (!this.redis) {
            throw new Error('Redis client is not initialized');
        }
    }
    async set(key, value, ttl) {
        if (ttl) {
            await this.redis?.set(key, value, { EX: ttl });
        }
        else {
            await this.redis?.set(key, value);
        }
    }
    async get(key) {
        return (await this.redis?.get(key)) ?? null;
    }
    async del(key) {
        await this.redis?.del(key);
    }
    async createVectorIndex(indexName) {
        try {
            const schema = [
                'FT.CREATE', indexName,
                'ON', 'JSON',
                'PREFIX', '1', 'doc:',
                'SCHEMA',
                '$.text', 'AS', 'text', 'TEXT',
                '$.vector', 'AS', 'vector', 'VECTOR',
                'HNSW', '6',
                'TYPE', 'FLOAT32',
                'DIM', '1536',
                'DISTANCE_METRIC', 'COSINE'
            ];
            await this.redis?.sendCommand(schema);
            this.logger.log(`벡터 인덱스 ${indexName} 생성 완료`);
        }
        catch (e) {
            if (e.message.includes('Index already exists')) {
                this.logger.log('인덱스가 이미 존재합니다.');
                return;
            }
            this.logger.error('벡터 인덱스 생성 중 오류:', e);
            throw e;
        }
    }
    async addVectorData(key, vector, text) {
        try {
            await this.redis?.json.set(key, '$', {
                text: text,
                vector: vector
            });
            this.logger.debug(`데이터 저장 완료: ${key}`);
        }
        catch (e) {
            this.logger.error(`데이터 저장 중 오류 (key: ${key}):`, e);
            throw e;
        }
    }
    async searchVector(indexName, vector, limit = 5) {
        const query = `*=>[KNN ${limit} @vector $vector AS score]`;
        const results = await this.redis?.ft.search(indexName, query, {
            PARAMS: {
                vector: Buffer.from(new Float32Array(vector).buffer)
            },
            SORTBY: 'score',
            DIALECT: 2,
            RETURN: ['text', 'score']
        });
        return results;
    }
    async resetVectorIndex(indexName) {
        try {
            const indices = await this.redis?.ft._LIST();
            if (indices?.includes(indexName)) {
                await this.redis?.ft.DROPINDEX(indexName);
            }
            const keys = await this.redis?.keys(`doc:*`);
            if (keys?.length && keys.length > 0) {
                await this.redis?.del(keys);
            }
            await this.createVectorIndex(indexName);
            this.logger.log(`Vector index ${indexName} has been reset successfully`);
        }
        catch (error) {
            this.logger.error('벡터 인덱스 초기화 중 오류 발생:', error);
            throw new Error('벡터 인덱스 초기화 중 오류가 발생했습니다.');
        }
    }
    async onModuleDestroy() {
        await this.redis?.quit();
    }
};
exports.RedisService = RedisService;
exports.RedisService = RedisService = RedisService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('REDIS_CLIENT')),
    __metadata("design:paramtypes", [Object])
], RedisService);
//# sourceMappingURL=redis.service.js.map
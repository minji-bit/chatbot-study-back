"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedisModule = void 0;
const common_1 = require("@nestjs/common");
const redis_1 = require("redis");
const redis_service_1 = require("./redis.service");
let RedisModule = class RedisModule {
};
exports.RedisModule = RedisModule;
exports.RedisModule = RedisModule = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        providers: [
            {
                provide: 'REDIS_CLIENT',
                useFactory: async () => {
                    const logger = new common_1.Logger('RedisClient');
                    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
                    const client = (0, redis_1.createClient)({
                        url: redisUrl,
                        socket: {
                            connectTimeout: 5000,
                            reconnectStrategy: (retries) => {
                                logger.warn(`Redis 재연결 시도 중... (시도 횟수: ${retries})`);
                                return Math.min(retries * 1000, 10000);
                            },
                        },
                        database: 0,
                    });
                    client.on('error', (err) => {
                        const msg = err?.message ?? String(err);
                        logger.error(`Redis 에러 발생: ${msg}`);
                    });
                    client.on('connect', () => {
                        logger.log('Redis 서버에 연결되었습니다.');
                    });
                    client.on('reconnecting', () => {
                        logger.warn('Redis 서버에 재연결 중...');
                    });
                    try {
                        await client.connect();
                        logger.log('Redis 서버에 연결되었습니다.');
                    }
                    catch (err) {
                        const msg = err instanceof Error ? err.message : String(err);
                        logger.error(`Redis 초기 연결 실패 (${redisUrl}). 서버가 실행 중인지 확인하세요: ${msg}`);
                        throw err;
                    }
                    return client;
                },
            },
            redis_service_1.RedisService,
        ],
        exports: [redis_service_1.RedisService],
    })
], RedisModule);
//# sourceMappingURL=redis.module.js.map
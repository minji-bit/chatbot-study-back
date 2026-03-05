import { OnModuleDestroy } from '@nestjs/common';
import { RedisClientType } from 'redis';
export declare class RedisService implements OnModuleDestroy {
    private readonly redis;
    private readonly logger;
    constructor(redis: RedisClientType | undefined);
    set(key: string, value: string, ttl?: number): Promise<void>;
    get(key: string): Promise<string | null>;
    del(key: string): Promise<void>;
    createVectorIndex(indexName: string): Promise<void>;
    addVectorData(key: string, vector: number[], text: string): Promise<void>;
    searchVector(indexName: string, vector: number[], limit?: number): Promise<any>;
    resetVectorIndex(indexName: string): Promise<void>;
    onModuleDestroy(): Promise<void>;
}

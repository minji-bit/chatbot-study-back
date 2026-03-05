import { Module, Global, Logger } from '@nestjs/common';
import { createClient } from 'redis';
import { RedisService } from './redis.service';

@Global()
@Module({
  // 의존성 주입 설정
  // @Inject('REDIS_CLIENT')로 다른 클래스에서 사용할 수 있음
  providers: [
    {
      provide: 'REDIS_CLIENT',
      useFactory: async () => {
        const logger = new Logger('RedisClient');
        const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
        const client = createClient({
          url: redisUrl,
          socket: {
            connectTimeout: 5000,
            reconnectStrategy: (retries) => {
              logger.warn(`Redis 재연결 시도 중... (시도 횟수: ${retries})`);
              return Math.min(retries * 1000, 10000); // 최대 10초까지 재시도 간격 증가
            },
          },
          database: 0,
        });

      // redis 연결처리
        client.on('error', (err: Error) => {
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
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          logger.error(`Redis 초기 연결 실패 (${redisUrl}). 서버가 실행 중인지 확인하세요: ${msg}`);
          throw err;
        }
        return client;
      },
    },
    RedisService,
  ],
  exports: [RedisService],
})
export class RedisModule {}
import type { Readable } from 'stream';
import { RedisService } from './redis/redis.service';
import type { ChatRequest } from './dto/ChatRequest.dto';
export declare class AppService {
    private readonly redisService;
    private readonly logger;
    private readonly OPENAI_API_URL;
    private readonly OPENAI_API_KEY;
    constructor(redisService: RedisService);
    generateText(chatRequestDto: ChatRequest): Promise<{
        message: string;
        conversationId: string;
    }>;
    generateTextWithRAG(chatRequestDto: ChatRequest): Promise<string>;
    getRAGStream(chatRequestDto: ChatRequest): Promise<Readable>;
    initializeRAGIndex(directoryPath: string): Promise<void>;
    private loadAndIndexDocuments;
    private createEmbedding;
    private getChatHistory;
    private saveChatHistory;
    private splitDocument;
    resetRAGSystem(directoryPath: string): Promise<void>;
}

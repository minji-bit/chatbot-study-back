"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var AppService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppService = void 0;
const common_1 = require("@nestjs/common");
const axios_1 = __importDefault(require("axios"));
const redis_service_1 = require("./redis/redis.service");
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
let AppService = AppService_1 = class AppService {
    redisService;
    logger = new common_1.Logger(AppService_1.name);
    OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
    OPENAI_API_KEY = process.env.OPENAI_API_KEY;
    constructor(redisService) {
        this.redisService = redisService;
    }
    async generateText(chatRequestDto) {
        const conversationId = typeof chatRequestDto.timestamp === 'string' && chatRequestDto.timestamp.trim() !== ''
            ? chatRequestDto.timestamp.trim()
            : `conv-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        this.logger.log(`Chat request received - Conversation ID: ${conversationId}`);
        try {
            const chatHistory = await this.getChatHistory(conversationId);
            this.logger.debug(`Retrieved chat history - Length: ${chatHistory.length}`);
            const userContent = (typeof chatRequestDto.prompt === 'string' ? chatRequestDto.prompt : '') ||
                (typeof chatRequestDto.message === 'string' ? chatRequestDto.message : '') ||
                '';
            chatHistory.push({ role: 'user', content: userContent });
            const safeMessages = chatHistory.map((m) => {
                const role = m.role?.toLowerCase() === 'assistant' ? 'assistant' : 'user';
                const content = typeof m.content === 'string' ? m.content : '';
                return { role, content };
            });
            const chatRequest = {
                model: 'gpt-4o-mini',
                messages: [
                    {
                        role: 'system',
                        content: '당신은 친절한 AI 어시스턴트입니다. 답변은 한글로 하세요. 대화에서 사용자가 알려준 정보(이름 등)를 기억하고 물어보면 그에 맞게 답하세요.',
                    },
                    ...safeMessages,
                ],
            };
            this.logger.debug('Sending request to OpenAI API');
            const response = await axios_1.default.post(this.OPENAI_API_URL, chatRequest, {
                headers: {
                    'Authorization': `Bearer ${this.OPENAI_API_KEY}`,
                    'Content-Type': 'application/json',
                },
            });
            const choices = response.data?.choices;
            const result = Array.isArray(choices) && choices[0]?.message?.content
                ? choices[0].message.content
                : '응답을 받지 못했습니다.';
            this.logger.debug(`Received response from OpenAI - Length: ${result.length}`);
            chatHistory.push({ role: 'assistant', content: result });
            await this.saveChatHistory(conversationId, chatHistory);
            this.logger.debug(`Chat history saved - Conversation ID: ${conversationId}`);
            return { message: result, conversationId };
        }
        catch (error) {
            const err = error;
            this.logger.error(JSON.stringify({
                event: 'OPENAI_API_ERROR',
                conversationId,
                error: err.response?.data ?? err.message,
                timestamp: new Date().toISOString(),
                stack: err.stack,
            }));
            throw new Error('텍스트 생성 중 오류가 발생했습니다.');
        }
    }
    async generateTextWithRAG(chatRequestDto) {
        try {
            const questionEmbedding = await this.createEmbedding(chatRequestDto.message ?? '');
            const searchResults = await this.redisService.searchVector('my-tech-chatbot', questionEmbedding);
            const documents = searchResults?.documents ?? [];
            const relevantDocs = documents
                .map((doc) => doc?.value?.text ?? '')
                .filter(Boolean)
                .join('\n');
            const systemPrompt = `${relevantDocs}\n\nYou are a helpful assistant. Please answer the question based on the information provided.`;
            this.logger.debug(`System prompt: ${systemPrompt}`);
            const chatRequest = {
                model: 'gpt-4o',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: chatRequestDto.message ?? chatRequestDto.prompt ?? '' }
                ],
            };
            this.logger.debug('Sending request to OpenAI API');
            const response = await axios_1.default.post(this.OPENAI_API_URL, chatRequest, {
                headers: {
                    'Authorization': `Bearer ${this.OPENAI_API_KEY}`,
                    'Content-Type': 'application/json',
                },
            });
            const choices = response.data?.choices;
            const result = Array.isArray(choices) && choices[0]?.message?.content
                ? choices[0].message.content
                : '응답을 받지 못했습니다.';
            this.logger.debug(`Received response from OpenAI - Length: ${result.length}`);
            return result;
        }
        catch (error) {
            this.logger.error('RAG 처리 중 오류 발생:', error);
            throw new Error('텍스트 생성 중 오류가 발생했습니다.');
        }
    }
    async getRAGStream(chatRequestDto) {
        const questionEmbedding = await this.createEmbedding(chatRequestDto.message ?? chatRequestDto.prompt ?? '');
        const searchResults = await this.redisService.searchVector('my-tech-chatbot', questionEmbedding);
        const documents = searchResults?.documents ?? [];
        const relevantDocs = documents
            .map((doc) => doc?.value?.text ?? '')
            .filter(Boolean)
            .join('\n');
        const systemPrompt = `${relevantDocs}\n\nYou are a helpful assistant. Please answer the question based on the information provided.`;
        const userContent = chatRequestDto.message ?? chatRequestDto.prompt ?? '';
        const response = await axios_1.default.post(this.OPENAI_API_URL, {
            model: 'gpt-4o',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userContent },
            ],
            stream: true,
        }, {
            responseType: 'stream',
            headers: {
                Authorization: `Bearer ${this.OPENAI_API_KEY}`,
                'Content-Type': 'application/json',
            },
        });
        return response.data;
    }
    async initializeRAGIndex(directoryPath) {
        try {
            this.logger.log('RAG 인덱스 초기화 시작...');
            await this.redisService.createVectorIndex('my-tech-chatbot');
            this.logger.log('벡터 인덱스 생성 완료');
            await this.loadAndIndexDocuments(directoryPath);
            this.logger.log('문서 인덱싱 완료');
        }
        catch (error) {
            this.logger.error('RAG 초기화 중 오류 발생:', error);
            throw new Error('RAG 시스템 초기화 중 오류가 발생했습니다.');
        }
    }
    async loadAndIndexDocuments(directoryPath) {
        try {
            const files = await fs.readdir(directoryPath);
            for (const file of files) {
                if (file.endsWith('.txt')) {
                    const filePath = path.join(directoryPath, file);
                    const content = await fs.readFile(filePath, 'utf-8');
                    const chunks = this.splitDocument(content, 600);
                    for (const [index, chunk] of chunks.entries()) {
                        const embedding = await this.createEmbedding(chunk);
                        const docKey = `doc:${path.basename(file, '.txt')}:${index}`;
                        await this.redisService.addVectorData(docKey, embedding, chunk);
                        this.logger.debug(`Indexed chunk ${index + 1}/${chunks.length} of ${file}`);
                    }
                }
            }
        }
        catch (error) {
            this.logger.error('문서 인덱싱 중 오류 발생:', error);
            throw new Error('문서 인덱싱 중 오류가 발생했습니다.');
        }
    }
    async createEmbedding(text) {
        try {
            const response = await axios_1.default.post('https://api.openai.com/v1/embeddings', {
                input: text,
                model: 'text-embedding-ada-002'
            }, {
                headers: {
                    'Authorization': `Bearer ${this.OPENAI_API_KEY}`,
                    'Content-Type': 'application/json',
                },
            });
            return response.data.data[0].embedding;
        }
        catch (error) {
            this.logger.error('임베딩 생성 중 오류 발생:', error);
            throw new Error('임베딩 생성 중 오류가 발생했습니다.');
        }
    }
    async getChatHistory(conversationId) {
        this.logger.debug(`Fetching chat history - Conversation ID: ${conversationId}`);
        const history = await this.redisService.get(conversationId);
        if (!history) {
            this.logger.debug(`No existing chat history found for conversation ID: ${conversationId}`);
            return [];
        }
        let parsed;
        try {
            parsed = JSON.parse(history);
        }
        catch {
            return [];
        }
        if (!Array.isArray(parsed))
            return [];
        const normalized = parsed
            .filter((m) => m != null && typeof m === 'object')
            .map((m) => ({
            role: typeof m.role === 'string' ? m.role : 'user',
            content: typeof m.content === 'string' ? m.content : String(m.message ?? m.content ?? ''),
        }));
        this.logger.debug(`Chat history retrieved - Messages count: ${normalized.length}`);
        return normalized;
    }
    async saveChatHistory(conversationId, chatHistory) {
        this.logger.debug(`Saving chat history - Conversation ID: ${conversationId}, Messages count: ${chatHistory.length}`);
        await this.redisService.set(conversationId, JSON.stringify(chatHistory));
        this.logger.debug(`Chat history saved successfully - Conversation ID: ${conversationId}`);
    }
    splitDocument(text, chunkSize) {
        const chunks = [];
        let currentChunk = '';
        const sentences = text.split(/(?<=[.!?])\s+/);
        for (const sentence of sentences) {
            if ((currentChunk + sentence).length <= chunkSize) {
                currentChunk += (currentChunk ? ' ' : '') + sentence;
            }
            else {
                if (currentChunk) {
                    chunks.push(currentChunk);
                }
                currentChunk = sentence;
            }
        }
        if (currentChunk) {
            chunks.push(currentChunk);
        }
        return chunks;
    }
    async resetRAGSystem(directoryPath) {
        try {
            this.logger.log('RAG 시스템 초기화 시작...');
            await this.redisService.resetVectorIndex('my-tech-chatbot');
            await this.loadAndIndexDocuments(directoryPath);
            this.logger.log('RAG 시스템 초기화 완료');
        }
        catch (error) {
            this.logger.error('RAG 시스템 초기화 중 오류 발생:', error);
            throw new Error('RAG 시스템 초기화 중 오류가 발생했습니다.');
        }
    }
};
exports.AppService = AppService;
exports.AppService = AppService = AppService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [redis_service_1.RedisService])
], AppService);
//# sourceMappingURL=app.service.js.map
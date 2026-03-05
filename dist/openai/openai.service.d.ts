import { ConfigService } from '@nestjs/config';
export interface ChatMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}
export interface ChatCompletionOptions {
    model?: string;
    messages: ChatMessage[];
    temperature?: number;
    max_tokens?: number;
}
export interface ChatCompletionResponse {
    id: string;
    choices: Array<{
        index: number;
        message: {
            role: string;
            content: string;
        };
        finish_reason: string;
    }>;
    usage: {
        prompt_tokens: number;
        completion_tokens: number;
        total_tokens: number;
    };
}
export declare class OpenAIService {
    private config;
    private readonly logger;
    private client;
    constructor(config: ConfigService);
    createChatCompletion(options: ChatCompletionOptions): Promise<ChatCompletionResponse>;
}

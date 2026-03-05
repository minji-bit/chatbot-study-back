import type { Response } from 'express';
import type { ChatRequest } from './dto/ChatRequest.dto';
import type { ChatResponse } from './dto/ChatResponse.dto';
import { AppService } from './app.service';
export declare class AppController {
    private readonly appService;
    getHello(): any;
    constructor(appService: AppService);
    onModuleInit(): Promise<void>;
    chat(chatRequest: ChatRequest): Promise<ChatResponse>;
    generateTextWithRAG(chatRequestBody: ChatRequest): Promise<ChatResponse>;
    streamRAG(chatRequestBody: ChatRequest, res: Response): Promise<void>;
    resetRAG(): Promise<{
        message: string;
    }>;
}

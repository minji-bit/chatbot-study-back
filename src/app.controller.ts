import { Controller, Post, Body, Res, HttpCode, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import type { ChatRequest } from './dto/ChatRequest.dto';
import type { ChatResponse } from './dto/ChatResponse.dto';
import { AppService } from './app.service';

@Controller('openai')
export class AppController {
  getHello(): any {
    throw new Error('Method not implemented.');
  }
  constructor(private readonly appService: AppService) {}

  // 서버 시작 시 문서 인덱싱 수행
  async onModuleInit() {
    const ragDirectory = 'src/rag';
    await this.appService.initializeRAGIndex(ragDirectory);
  }

  @Post('chat')
  @HttpCode(HttpStatus.OK)
  async chat(@Body() chatRequest: ChatRequest): Promise<ChatResponse> {
    try {
      const { message, conversationId } = await this.appService.generateText(chatRequest);
      return { success: true, message, conversationId };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      return { success: false, message: msg };
    }
  }
  @Post('rag')
  @HttpCode(HttpStatus.OK)
  async generateTextWithRAG(@Body() chatRequestBody: ChatRequest): Promise<ChatResponse> {
    const answer = await this.appService.generateTextWithRAG(chatRequestBody);
    const response: ChatResponse = { success: true, message: answer };
    return response;
  }

  /** RAG + 스트리밍: 응답을 SSE 스트림으로 전달 */
  @Post('rag/stream')
  async streamRAG(@Body() chatRequestBody: ChatRequest, @Res() res: Response): Promise<void> {
    const stream = await this.appService.getRAGStream(chatRequestBody);
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    stream.pipe(res);
  }

  @Post('reset-rag')
  @HttpCode(HttpStatus.OK)
  async resetRAG() {
    const ragDirectory = 'src/rag';  // 또는 환경 변수에서 가져온 경로
    await this.appService.resetRAGSystem(ragDirectory);
    return { message: 'RAG 시스템이 성공적으로 초기화되었습니다.' };
  }
}
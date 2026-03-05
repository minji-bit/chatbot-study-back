import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import type { Readable } from 'stream';
import { RedisService } from './redis/redis.service';
import * as fs from 'fs/promises';
import * as path from 'path';
import type { ChatRequest } from './dto/ChatRequest.dto';
@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);
  private readonly OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
  private readonly OPENAI_API_KEY = process.env.OPENAI_API_KEY;
  constructor(private readonly redisService: RedisService) {
  }
  async generateText(chatRequestDto: ChatRequest): Promise<{ message: string; conversationId: string }> {
    const conversationId =
      typeof chatRequestDto.timestamp === 'string' && chatRequestDto.timestamp.trim() !== ''
        ? chatRequestDto.timestamp.trim()
        : `conv-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    this.logger.log(`Chat request received - Conversation ID: ${conversationId}`);

    try {
      const chatHistory = await this.getChatHistory(conversationId);
      this.logger.debug(`Retrieved chat history - Length: ${chatHistory.length}`);

      const userContent =
        (typeof chatRequestDto.prompt === 'string' ? chatRequestDto.prompt : '') ||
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
            content:
              '당신은 친절한 AI 어시스턴트입니다. 답변은 한글로 하세요. 대화에서 사용자가 알려준 정보(이름 등)를 기억하고 물어보면 그에 맞게 답하세요.',
          },
          ...safeMessages,
        ],
      };

      this.logger.debug('Sending request to OpenAI API');
      const response = await axios.post(
        this.OPENAI_API_URL,
        chatRequest,
        {
          headers: {
            'Authorization': `Bearer ${this.OPENAI_API_KEY}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const choices = response.data?.choices;
      const result =
        Array.isArray(choices) && choices[0]?.message?.content
          ? choices[0].message.content
          : '응답을 받지 못했습니다.';
      this.logger.debug(`Received response from OpenAI - Length: ${result.length}`);

      chatHistory.push({ role: 'assistant', content: result });
      await this.saveChatHistory(conversationId, chatHistory);
      this.logger.debug(`Chat history saved - Conversation ID: ${conversationId}`);

      return { message: result, conversationId };
    } catch (error: unknown) {
      const err = error as { response?: { data?: unknown }; message?: string; stack?: string };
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

  async generateTextWithRAG(chatRequestDto: ChatRequest): Promise<string> {
    try {
      const questionEmbedding = await this.createEmbedding(chatRequestDto.message ?? ''); // 사용자 질문에 대한 임베딩 생성
      const searchResults = await this.redisService.searchVector('my-tech-chatbot', questionEmbedding);
      const documents = searchResults?.documents ?? [];
      const relevantDocs = documents
        .map((doc: { value?: { text?: string } }) => doc?.value?.text ?? '')
        .filter(Boolean)
        .join('\n');
      
      // 시스템 프롬프트에 관련 문서 정보 추가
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
      const response = await axios.post(
        this.OPENAI_API_URL,
        chatRequest,
        {
          headers: {
            'Authorization': `Bearer ${this.OPENAI_API_KEY}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const choices = response.data?.choices;
      const result =
        Array.isArray(choices) && choices[0]?.message?.content
          ? choices[0].message.content
          : '응답을 받지 못했습니다.';
      this.logger.debug(`Received response from OpenAI - Length: ${result.length}`);

      return result;
    } catch (error: unknown) {
      this.logger.error('RAG 처리 중 오류 발생:', error);
      throw new Error('텍스트 생성 중 오류가 발생했습니다.');
    }
  }

  /**
   * RAG + OpenAI 스트리밍: 벡터 검색 후 스트림으로 응답 반환.
   * 반환된 스트림을 그대로 클라이언트에 pipe하면 SSE로 전달됨.
   */
  async getRAGStream(chatRequestDto: ChatRequest): Promise<Readable> {
    const questionEmbedding = await this.createEmbedding(
      chatRequestDto.message ?? chatRequestDto.prompt ?? '',
    );
    const searchResults = await this.redisService.searchVector('my-tech-chatbot', questionEmbedding);
    const documents = searchResults?.documents ?? [];
    const relevantDocs = documents
      .map((doc: { value?: { text?: string } }) => doc?.value?.text ?? '')
      .filter(Boolean)
      .join('\n');
    const systemPrompt = `${relevantDocs}\n\nYou are a helpful assistant. Please answer the question based on the information provided.`;
    const userContent = chatRequestDto.message ?? chatRequestDto.prompt ?? '';

    const response = await axios.post(
      this.OPENAI_API_URL,
      {
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
        stream: true,
      },
      {
        responseType: 'stream',
        headers: {
          Authorization: `Bearer ${this.OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
      },
    );
    return response.data as Readable;
  }

  async initializeRAGIndex(directoryPath: string): Promise<void> {
    try {
      this.logger.log('RAG 인덱스 초기화 시작...');
      // 벡터 인덱스 생성
      await this.redisService.createVectorIndex('my-tech-chatbot');
      this.logger.log('벡터 인덱스 생성 완료');
      
      // 문서 로드 및 인덱싱
      await this.loadAndIndexDocuments(directoryPath);
      this.logger.log('문서 인덱싱 완료');
    } catch (error) {
      this.logger.error('RAG 초기화 중 오류 발생:', error);
      throw new Error('RAG 시스템 초기화 중 오류가 발생했습니다.');
    }
  }
  
  private async loadAndIndexDocuments(directoryPath: string): Promise<void> {
    try {
      // 디렉토리 내의 모든 파일 읽기
      const files = await fs.readdir(directoryPath);
      
      for (const file of files) {
        if (file.endsWith('.txt')) {
          const filePath = path.join(directoryPath, file);
          const content = await fs.readFile(filePath, 'utf-8');
          
          // 문서를 적절한 크기로 분할 (예: 1000자)
          const chunks = this.splitDocument(content, 600);
          
          for (const [index, chunk] of chunks.entries()) {
            // 각 청크에 대한 임베딩 생성
            const embedding = await this.createEmbedding(chunk);
            
            // Redis에 저장
            const docKey = `doc:${path.basename(file, '.txt')}:${index}`;
            await this.redisService.addVectorData(docKey, embedding, chunk);
            
            this.logger.debug(`Indexed chunk ${index + 1}/${chunks.length} of ${file}`);
          }
        }
      }
    } catch (error) {
      this.logger.error('문서 인덱싱 중 오류 발생:', error);
      throw new Error('문서 인덱싱 중 오류가 발생했습니다.');
    }
  }

  private async createEmbedding(text: string): Promise<number[]> {
    try {
      const response = await axios.post(
        'https://api.openai.com/v1/embeddings',
        {
          input: text,
          model: 'text-embedding-ada-002'
        },
        {
          headers: {
            'Authorization': `Bearer ${this.OPENAI_API_KEY}`,
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data.data[0].embedding;
    } catch (error) {
      this.logger.error('임베딩 생성 중 오류 발생:', error);
      throw new Error('임베딩 생성 중 오류가 발생했습니다.');
    }
  }

  private async getChatHistory(conversationId: string): Promise<Array<{ role: string; content: string }>> {
    this.logger.debug(`Fetching chat history - Conversation ID: ${conversationId}`);
    const history = await this.redisService.get(conversationId);
    if (!history) {
      this.logger.debug(`No existing chat history found for conversation ID: ${conversationId}`);
      return [];
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(history);
    } catch {
      return [];
    }
    if (!Array.isArray(parsed)) return [];
    const normalized = parsed
      .filter((m): m is Record<string, unknown> => m != null && typeof m === 'object')
      .map((m) => ({
        role: typeof m.role === 'string' ? m.role : 'user',
        content: typeof m.content === 'string' ? m.content : String(m.message ?? m.content ?? ''),
      }));
    this.logger.debug(`Chat history retrieved - Messages count: ${normalized.length}`);
    return normalized;
  }

  private async saveChatHistory(conversationId: string, chatHistory: Array<{ role: string; content: string }>): Promise<void> {
    this.logger.debug(`Saving chat history - Conversation ID: ${conversationId}, Messages count: ${chatHistory.length}`);
    await this.redisService.set(conversationId, JSON.stringify(chatHistory));
    this.logger.debug(`Chat history saved successfully - Conversation ID: ${conversationId}`);
  }

  private splitDocument(text: string, chunkSize: number): string[] {
    const chunks: string[] = [];
    let currentChunk = '';
    
    // 문장 단위로 분할
    const sentences = text.split(/(?<=[.!?])\s+/);
    
    for (const sentence of sentences) {
      if ((currentChunk + sentence).length <= chunkSize) {
        currentChunk += (currentChunk ? ' ' : '') + sentence;
      } else {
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

  async resetRAGSystem(directoryPath: string): Promise<void> {
    try {
      this.logger.log('RAG 시스템 초기화 시작...');
      
      // 벡터 인덱스 초기화
      await this.redisService.resetVectorIndex('my-tech-chatbot');
      
      // 문서 다시 로드 및 인덱싱
      await this.loadAndIndexDocuments(directoryPath);
      
      this.logger.log('RAG 시스템 초기화 완료');
    } catch (error) {
      this.logger.error('RAG 시스템 초기화 중 오류 발생:', error);
      throw new Error('RAG 시스템 초기화 중 오류가 발생했습니다.');
    }
  }
}
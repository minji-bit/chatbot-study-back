import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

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
    message: { role: string; content: string };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

@Injectable()
export class OpenAIService {
  private readonly logger = new Logger(OpenAIService.name);
  private client: AxiosInstance;

  constructor(private config: ConfigService) {
    const apiKey = this.config.get<string>('OPENAI_API_KEY');
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is not set');
    }
    this.client = axios.create({
      baseURL: 'https://api.openai.com/v1',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });
  }

  async createChatCompletion(
    options: ChatCompletionOptions,
  ): Promise<ChatCompletionResponse> {
    const model = options.model ?? 'gpt-4o-mini';
    const start = Date.now();

    this.logger.log(
      `Request: model=${model}, messages=${options.messages.length}`,
    );

    try {
      const { data } = await this.client.post<ChatCompletionResponse>(
        '/chat/completions',
        {
          model,
          messages: options.messages,
          temperature: options.temperature ?? 0.7,
          max_tokens: options.max_tokens ?? 1024,
        },
      );

      const elapsed = Date.now() - start;
      const usage = data.usage;

      this.logger.log(
        `Response: id=${data.id}, tokens=${usage?.total_tokens ?? '-'}, ${elapsed}ms`,
      );

      return data;
    } catch (error) {
      this.logger.error(
        `Error: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }
}

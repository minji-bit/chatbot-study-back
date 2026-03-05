"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var OpenAIService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenAIService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const axios_1 = __importDefault(require("axios"));
let OpenAIService = OpenAIService_1 = class OpenAIService {
    config;
    logger = new common_1.Logger(OpenAIService_1.name);
    client;
    constructor(config) {
        this.config = config;
        const apiKey = this.config.get('OPENAI_API_KEY');
        if (!apiKey) {
            throw new Error('OPENAI_API_KEY is not set');
        }
        this.client = axios_1.default.create({
            baseURL: 'https://api.openai.com/v1',
            headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
        });
    }
    async createChatCompletion(options) {
        const model = options.model ?? 'gpt-4o-mini';
        const start = Date.now();
        this.logger.log(`Request: model=${model}, messages=${options.messages.length}`);
        try {
            const { data } = await this.client.post('/chat/completions', {
                model,
                messages: options.messages,
                temperature: options.temperature ?? 0.7,
                max_tokens: options.max_tokens ?? 1024,
            });
            const elapsed = Date.now() - start;
            const usage = data.usage;
            this.logger.log(`Response: id=${data.id}, tokens=${usage?.total_tokens ?? '-'}, ${elapsed}ms`);
            return data;
        }
        catch (error) {
            this.logger.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
            throw error;
        }
    }
};
exports.OpenAIService = OpenAIService;
exports.OpenAIService = OpenAIService = OpenAIService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], OpenAIService);
//# sourceMappingURL=openai.service.js.map
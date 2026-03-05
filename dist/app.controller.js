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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppController = void 0;
const common_1 = require("@nestjs/common");
const app_service_1 = require("./app.service");
let AppController = class AppController {
    appService;
    getHello() {
        throw new Error('Method not implemented.');
    }
    constructor(appService) {
        this.appService = appService;
    }
    async onModuleInit() {
        const ragDirectory = 'src/rag';
        await this.appService.initializeRAGIndex(ragDirectory);
    }
    async chat(chatRequest) {
        try {
            const { message, conversationId } = await this.appService.generateText(chatRequest);
            return { success: true, message, conversationId };
        }
        catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            return { success: false, message: msg };
        }
    }
    async generateTextWithRAG(chatRequestBody) {
        const answer = await this.appService.generateTextWithRAG(chatRequestBody);
        const response = { success: true, message: answer };
        return response;
    }
    async streamRAG(chatRequestBody, res) {
        const stream = await this.appService.getRAGStream(chatRequestBody);
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        stream.pipe(res);
    }
    async resetRAG() {
        const ragDirectory = 'src/rag';
        await this.appService.resetRAGSystem(ragDirectory);
        return { message: 'RAG 시스템이 성공적으로 초기화되었습니다.' };
    }
};
exports.AppController = AppController;
__decorate([
    (0, common_1.Post)('chat'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AppController.prototype, "chat", null);
__decorate([
    (0, common_1.Post)('rag'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AppController.prototype, "generateTextWithRAG", null);
__decorate([
    (0, common_1.Post)('rag/stream'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AppController.prototype, "streamRAG", null);
__decorate([
    (0, common_1.Post)('reset-rag'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AppController.prototype, "resetRAG", null);
exports.AppController = AppController = __decorate([
    (0, common_1.Controller)('openai'),
    __metadata("design:paramtypes", [app_service_1.AppService])
], AppController);
//# sourceMappingURL=app.controller.js.map
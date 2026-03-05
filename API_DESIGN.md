# LLM 백엔드 REST API 설계 (NestJS + OpenAI)

## 1. 개요

- **프레임워크**: NestJS
- **LLM 연동**: OpenAI API (GPT-4, GPT-3.5-turbo 등)
- **API 호출 방식**: axios (OpenAI REST API 직접 호출)
- **목적**: QnA, 채팅, 텍스트 생성 등 LLM 기반 REST API 서버

---

## 2. API 엔드포인트 설계

| Method | Endpoint | 설명 |
|--------|----------|------|
| POST | `/api/chat/completions` | 단일 채팅 완성 요청 |

---

## 3. 요청/응답 스키마

### POST `/api/chat/completions`

**Request Body:**
```json
{
  "model": "gpt-4o-mini",
  "messages": [
    { "role": "system", "content": "당신은 친절한 AI 어시스턴트입니다." },
    { "role": "user", "content": "안녕하세요!" }
  ],
  "temperature": 0.7,
  "max_tokens": 1024
}
```

**Response (200 OK):**
```json
{
  "id": "chatcmpl-xxx",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "안녕하세요! 무엇을 도와드릴까요?"
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 20,
    "completion_tokens": 15,
    "total_tokens": 35
  }
}
```

---

## 4. NestJS 모듈 구조

```
src/
├── main.ts
├── app.module.ts
├── config/
│   └── configuration.ts          # 환경 변수 설정
├── common/
│   ├── filters/                  # 예외 필터
│   ├── interceptors/             # 인터셉터
│   └── decorators/               # 커스텀 데코레이터
├── modules/
│   ├── chat/
│   │   ├── chat.module.ts
│   │   ├── chat.controller.ts    # POST /api/chat/completions
│   │   ├── chat.service.ts
│   │   └── dto/
│   │       ├── chat-completion.dto.ts
│   │       └── chat-completion.response.ts
│   └── openai/
│       ├── openai.module.ts      # axios 기반 OpenAI API 클라이언트
│       ├── openai.service.ts     # axios로 OpenAI REST API 호출
│       └── openai.client.ts      # axios 인스턴스 설정 (baseURL, headers)
```

---

## 5. 기술 스택 및 의존성

| 패키지 | 용도 |
|--------|------|
| `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express` | NestJS 코어 |
| `axios` | OpenAI REST API 호출 (chat completions, models 등) |
| `@nestjs/config` | 환경 변수 관리 |
| `class-validator`, `class-transformer` | DTO 유효성 검사 |
| `reflect-metadata` | 데코레이터 메타데이터 |

### 5.1 axios 기반 OpenAI 연동 방식

- **엔드포인트**: `https://api.openai.com/v1`
- **인증**: `Authorization: Bearer {OPENAI_API_KEY}` 헤더
- **호출 경로**: `POST /v1/chat/completions`

---

## 6. 환경 변수

```env
OPENAI_API_KEY=sk-xxx
PORT=3000
NODE_ENV=development
```

---

## 7. 에러 응답 형식

```json
{
  "statusCode": 400,
  "message": "Invalid request",
  "error": "Bad Request"
}
```

| statusCode | 상황 |
|------------|------|
| 400 | 잘못된 요청 (필수 필드 누락, 유효성 오류) |
| 401 | API Key 누락/무효 |
| 429 | Rate limit 초과 |
| 500 | OpenAI API 오류, 내부 서버 오류 |

---

다음 단계로 NestJS 프로젝트 초기화와 위 구조대로 구현을 진행할 수 있습니다.

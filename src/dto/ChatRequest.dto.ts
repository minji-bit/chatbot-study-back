export interface ChatRequest {
  /** 사용자 메시지 (prompt 또는 message 둘 다 허용) */
  prompt?: string;
  message?: string;
  /** 대화 ID - 같은 대화를 이어가려면 동일한 값 전달 */
  timestamp: string;
}
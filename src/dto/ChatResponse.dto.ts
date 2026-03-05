export interface ChatResponse {
  success: boolean;
  message?: string;
  /** 다음 요청 시 같은 대화를 이어가려면 이 값을 timestamp로 보내세요. */
  conversationId?: string;
}
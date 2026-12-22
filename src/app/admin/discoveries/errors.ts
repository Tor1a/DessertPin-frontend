import { AdminApiError } from '@/lib/adminFetch';
import { decisionErrorMessage } from '@/lib/discovery';

// 서버 메시지가 있으면 그것을 우선 보여 준다.
export const errorText = (err: unknown) =>
  err instanceof AdminApiError ? err.message || decisionErrorMessage(err.code) : decisionErrorMessage(undefined);

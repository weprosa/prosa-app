import { useSyncExternalStore } from 'react';

import { getRealtimeStatus, subscribeRealtimeStatus } from '@/lib/realtime/client';
import type { RealtimeStatus } from '@/lib/realtime/protocol';

export {
  getRealtimeStatus,
  startRealtime,
  stopRealtime,
  subscribeRealtime,
} from '@/lib/realtime/client';
export type { ApiChatMessageLike, RealtimeEvent, RealtimeStatus } from '@/lib/realtime/protocol';

export function useRealtimeStatus(): RealtimeStatus {
  return useSyncExternalStore(subscribeRealtimeStatus, getRealtimeStatus, getRealtimeStatus);
}

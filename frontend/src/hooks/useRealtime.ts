import { useContext } from 'react';
import { RealtimeContext, RealtimeContextValue } from '../context/RealtimeContext';

export function useRealtime(): RealtimeContextValue {
  const context = useContext(RealtimeContext);
  if (!context) {
    throw new Error('useRealtime must be used within a RealtimeProvider');
  }
  return context;
}

import React from 'react';
import { RealtimeProvider } from '../context/RealtimeContext';
import { AppLayout } from './AppLayout';

export const ProtectedWorkspace: React.FC = () => {
  return (
    <RealtimeProvider>
      <AppLayout />
    </RealtimeProvider>
  );
};

export default ProtectedWorkspace;

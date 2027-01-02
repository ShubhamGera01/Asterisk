/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Show, SignIn, UserButton } from '@clerk/react';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { AIContractAnalysis } from './screens/AIContractAnalysis';
import { AIContractAssistant } from './screens/AIContractAssistant';
import { ContractRepository } from './screens/ContractRepository';
import { ObligationManagement } from './screens/ObligationManagement';
import { OverviewDashboard } from './screens/OverviewDashboard';
import { SettingsScreen } from './screens/SettingsScreen';
import { UploadContract } from './screens/UploadContract';
import { VersionComparison } from './screens/VersionComparison';

const ActiveScreenView: React.FC = () => {
  const { activeScreen } = useWorkspace();

  switch (activeScreen) {
    case 'overview':
      return <OverviewDashboard />;
    case 'contracts':
      return <ContractRepository />;
    case 'upload':
      return <UploadContract />;
    case 'analysis':
      return <AIContractAnalysis />;
    case 'obligations':
      return <ObligationManagement />;
    case 'compare':
      return <VersionComparison />;
    case 'assistant':
      return <AIContractAssistant />;
    case 'settings':
      return <SettingsScreen />;
    default:
      return <OverviewDashboard />;
  }
};

function AuthenticatedWorkspace() {
  return (
    <WorkspaceProvider>
      <div className="fixed right-4 top-3 z-[100]">
        <UserButton />
      </div>
      <AppShell>
        <ActiveScreenView />
      </AppShell>
    </WorkspaceProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Show when="signed-out">
        <main className="min-h-screen w-full flex items-center justify-center bg-[#080D1A] p-4">
          <SignIn />
        </main>
      </Show>
      <Show when="signed-in">
        <AuthenticatedWorkspace />
      </Show>
    </ErrorBoundary>
  );
}

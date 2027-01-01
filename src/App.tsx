/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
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

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <AppShell>
          <ActiveScreenView />
        </AppShell>
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}

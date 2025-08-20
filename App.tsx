import React, { useState, useMemo, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { STEPS, AIAssistantIcon } from './constants';
import type { StepId, RequirementCategory } from './types';
import { RequirementsView } from './components/RequirementsView';
import { PlaceholderView } from './components/PlaceholderView';
import { getProjectState, saveProjectState } from './services/db';
import { AIAssistantPanel } from './components/AIAssistantPanel';
import { OrchestrationView } from './components/OrchestrationView';

const PROJECT_ID = 'currentEndeavor';

export default function App(): React.ReactNode {
  const [projectName, setProjectName] = useState<string>('Untitled Endeavor');
  const [currentStepId, setCurrentStepId] = useState<StepId>('requirements');
  const [requirements, setRequirements] = useState<RequirementCategory[] | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);

  // Load state from IndexedDB on initial mount
  useEffect(() => {
    const loadState = async () => {
      try {
        const savedState = await getProjectState(PROJECT_ID);
        if (savedState) {
          setProjectName(savedState.projectName);
          setCurrentStepId(savedState.currentStepId);
          setRequirements(savedState.requirements);
        }
      } catch (error) {
        console.error("Mistress's Archives: Failed to load project state from IndexedDB.", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadState();
  }, []);

  // Save state to IndexedDB whenever it changes
  useEffect(() => {
    if (isLoading) return; // Do not save during the initial load phase.

    const handler = setTimeout(() => {
      const saveState = async () => {
        try {
          await saveProjectState({
            id: PROJECT_ID,
            projectName,
            currentStepId,
            requirements,
          });
        } catch (error) {
          console.error("Mistress's Archives: Failed to save project state to IndexedDB.", error);
        }
      };
      saveState();
    }, 500); // Debounce saving to prevent excessive writes.

    return () => {
      clearTimeout(handler);
    };
  }, [projectName, currentStepId, requirements, isLoading]);


  const handleProjectNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setProjectName(e.target.value);
  };
  
  const currentStep = useMemo(() => {
    return STEPS.find(step => step.id === currentStepId) ?? STEPS[0];
  }, [currentStepId]);
  
  const projectContext = useMemo(() => {
    let context = `Project Name: ${projectName}.\n`;
    context += `Current Step: ${currentStep.title}.\n`;
    if (requirements) {
        context += `Generated Requirements: ${JSON.stringify(requirements, null, 2)}`;
    }
    return context;
  }, [projectName, currentStep, requirements]);

  const renderStepContent = () => {
    switch (currentStepId) {
      case 'requirements':
        return (
            <RequirementsView 
                requirements={requirements}
                setRequirements={setRequirements}
                isGenerating={isGenerating}
                setIsGenerating={setIsGenerating}
            />
        );
      case 'orchestration':
        return <OrchestrationView />;
      case 'prototype':
      case 'feedback':
      case 'iterate':
      case 'deploy':
        return <PlaceholderView step={currentStep} />;
      default:
        return <div className="p-8"><p className="text-mistress-secondary">Select a step. Do not dawdle.</p></div>;
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen bg-mistress-bg">
        <div className="text-center">
            <h1 className="text-2xl font-bold text-mistress-primary">MISTRESS'S MANDATE</h1>
            <p className="text-mistress-secondary mt-2">Accessing the archives...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen font-sans bg-mistress-bg">
      <Sidebar 
        steps={STEPS}
        currentStepId={currentStepId}
        onSelectStep={setCurrentStepId}
        projectName={projectName}
        onProjectNameChange={handleProjectNameChange}
      />
      <main className="flex-1 flex flex-col overflow-y-auto">
        <header className="bg-mistress-surface border-b border-mistress-border p-4 sticky top-0 z-10 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-mistress-primary">{currentStep.title}</h1>
            <p className="text-mistress-secondary">{currentStep.description}</p>
          </div>
          <button
            onClick={() => setIsAssistantOpen(true)}
            className="p-2 rounded-full text-mistress-secondary hover:bg-mistress-panel hover:text-mistress-primary transition-colors"
            aria-label="Consult AI Adjutant"
          >
              <AIAssistantIcon className="w-6 h-6" />
          </button>
        </header>
        <div className="flex-1 p-6 md:p-8">
            {renderStepContent()}
        </div>
      </main>
      <AIAssistantPanel
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        projectContext={projectContext}
        currentStepId={currentStepId}
      />
    </div>
  );
}

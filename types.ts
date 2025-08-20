import type React from 'react';

export type StepId = 'requirements' | 'prototype' | 'feedback' | 'iterate' | 'deploy' | 'orchestration';

export interface Step {
  id: StepId;
  title: string;
  description: string;
  icon: React.ReactElement<{ className?: string }>;
}

export interface Requirement {
    title: string;
    description: string;
}

export interface RequirementCategory {
    category: string;
    items: Requirement[];
}

// NOTE: The 'Competitor' type is defined implicitly by the Gemini schema but is
// standardized into the 'Requirement' type by the geminiService before being used in the app state.
export interface Competitor {
    name: string;
    analysis: string;
}

export interface ProjectState {
    id: string;
    projectName: string;
    currentStepId: StepId;
    requirements: RequirementCategory[] | null;
}

export interface AIPersona {
  name: string;
  role: string;
  persona: {
    description: string;
    tone: string;
  };
  superpowers: string[];
}

export interface ChatMessage {
    sender: 'user' | 'ai';
    text: string;
    personaName?: string;
}

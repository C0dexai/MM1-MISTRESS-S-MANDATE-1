import React from 'react';
import type { Step, StepId } from '../types';

interface SidebarProps {
  steps: Step[];
  currentStepId: StepId;
  onSelectStep: (id: StepId) => void;
  projectName: string;
  onProjectNameChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function Sidebar({ steps, currentStepId, onSelectStep, projectName, onProjectNameChange }: SidebarProps): React.ReactNode {
  return (
    <aside className="w-64 bg-mistress-panel text-mistress-primary flex flex-col flex-shrink-0 h-full border-r border-mistress-border">
      <div className="p-4 border-b border-mistress-border">
        <h2 className="text-sm font-semibold text-mistress-secondary uppercase tracking-wider mb-2">Project Mandate</h2>
        <input
          type="text"
          value={projectName}
          onChange={onProjectNameChange}
          className="w-full bg-mistress-bg border border-mistress-border rounded-md p-2 text-lg font-bold focus:outline-none focus:ring-2 focus:ring-mistress-accent"
          aria-label="Project Name"
        />
      </div>
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {steps.map((step) => (
            <li key={step.id}>
              <button
                onClick={() => onSelectStep(step.id)}
                className={`w-full flex items-center space-x-3 p-2 rounded-md text-left transition-colors duration-200 ${
                  currentStepId === step.id
                    ? 'bg-mistress-accent text-white font-semibold'
                    : 'text-mistress-secondary hover:bg-mistress-surface hover:text-mistress-primary'
                }`}
              >
                {React.cloneElement(step.icon, { className: 'w-5 h-5 flex-shrink-0' })}
                <span className="flex-1">{step.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="p-4 border-t border-mistress-border">
        <p className="text-xs text-mistress-secondary text-center">Discipline is the bridge between goals and accomplishment. Do not falter.</p>
      </div>
    </aside>
  );
}
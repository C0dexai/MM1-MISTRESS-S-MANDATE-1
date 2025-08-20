import React from 'react';
import type { Step } from '../types';

interface PlaceholderViewProps {
  step: Step;
}

export function PlaceholderView({ step }: PlaceholderViewProps): React.ReactNode {
  return (
    <div className="bg-mistress-surface rounded-lg p-8 border border-mistress-border">
      <div className="flex flex-col items-center text-center">
        <div className="mb-4 text-mistress-accent">
          {React.cloneElement(step.icon, { className: 'w-16 h-16' })}
        </div>
        <h3 className="text-2xl font-bold text-mistress-primary mb-2">{step.title}</h3>
        <p className="max-w-md text-mistress-secondary">
          This phase requires your full attention and effort. The functionality for this section is not yet implemented.
          Focus on the task at hand. Prepare your strategy for this step now. Do not wait to be told.
        </p>
      </div>
    </div>
  );
}
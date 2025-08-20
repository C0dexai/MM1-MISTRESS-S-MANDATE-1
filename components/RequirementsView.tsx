
import React, { useState } from 'react';
import { generateRequirementsDocument } from '../services/geminiService';
import type { RequirementCategory } from '../types';

interface RequirementsViewProps {
    requirements: RequirementCategory[] | null;
    setRequirements: React.Dispatch<React.SetStateAction<RequirementCategory[] | null>>;
    isGenerating: boolean;
    setIsGenerating: React.Dispatch<React.SetStateAction<boolean>>;
}

const LoadingSpinner = () => (
    <div className="flex justify-center items-center space-x-2">
        <div className="w-4 h-4 rounded-full animate-pulse bg-mistress-accent"></div>
        <div className="w-4 h-4 rounded-full animate-pulse bg-mistress-accent [animation-delay:200ms]"></div>
        <div className="w-4 h-4 rounded-full animate-pulse bg-mistress-accent [animation-delay:400ms]"></div>
        <span className="ml-3 text-mistress-secondary">Executing...</span>
    </div>
);

export function RequirementsView({ requirements, setRequirements, isGenerating, setIsGenerating }: RequirementsViewProps): React.ReactNode {
    const [projectIdea, setProjectIdea] = useState<string>('');
    const [error, setError] = useState<string | null>(null);

    const handleGenerate = async () => {
        if (!projectIdea.trim()) {
            setError("An idea is required. Do not present me with emptiness.");
            return;
        }
        setError(null);
        setIsGenerating(true);
        setRequirements(null);

        try {
            const result = await generateRequirementsDocument(projectIdea);
            setRequirements(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "An unknown failure occurred. Re-evaluate and try again.");
        } finally {
            setIsGenerating(false);
        }
    };
    
    return (
        <div className="space-y-8">
            <div>
                <label htmlFor="project-idea" className="block text-lg font-semibold text-mistress-primary mb-2">
                    Describe Your Project Concept
                </label>
                <p className="text-sm text-mistress-secondary mb-4">
                    Be concise, yet comprehensive. I expect a clear articulation of your vision. This will form the basis of your requirements.
                </p>
                <textarea
                    id="project-idea"
                    value={projectIdea}
                    onChange={(e) => setProjectIdea(e.target.value)}
                    placeholder="For example: 'A mobile application for tracking personal fitness goals using gamification to motivate users.'"
                    className="w-full h-32 bg-mistress-surface border border-mistress-border rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-mistress-accent placeholder-mistress-secondary/50"
                    disabled={isGenerating}
                    aria-describedby="project-idea-desc"
                />
            </div>

            <div className="flex items-center">
                <button
                    onClick={handleGenerate}
                    disabled={isGenerating || !projectIdea.trim()}
                    className="px-6 py-3 bg-mistress-accent text-white font-bold rounded-md hover:bg-mistress-accent-hover disabled:bg-mistress-panel disabled:text-mistress-secondary disabled:cursor-not-allowed transition-colors duration-200"
                >
                    {isGenerating ? "Generating..." : "Generate Requirements"}
                </button>
                {error && <p className="ml-4 text-red-400" role="alert">{error}</p>}
            </div>

            {isGenerating && <div className="py-4"><LoadingSpinner /></div>}

            {requirements && (
                <div className="space-y-6 animate-fade-in">
                    <h3 className="text-2xl font-bold text-mistress-primary border-b border-mistress-border pb-2">Generated Mandate</h3>
                    {requirements.map((category, index) => (
                        <div key={index} className="bg-mistress-surface rounded-lg p-6">
                            <h4 className="text-xl font-semibold text-mistress-accent mb-4">{category.category}</h4>
                            <ul className="space-y-4">
                                {category.items.map((item, itemIndex) => (
                                     <li key={itemIndex} className="border-l-4 border-mistress-border pl-4">
                                        <strong className="block text-mistress-primary">{item.title}</strong>
                                        <p className="text-mistress-secondary">{item.description}</p>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

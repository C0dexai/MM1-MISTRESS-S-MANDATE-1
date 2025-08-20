import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { CpuIcon, FileJsonIcon, UserCogIcon, WorkflowIcon } from '../constants';

// --- TYPES ---
type AgentID = 'AlphaAgent' | 'BravoAgent' | 'TaskflowAgent';
type StepName = 'parse_prompt' | 'match_registry' | 'create_container' | 'build_ui' | 'setup_services' | 'datastore_integration' | 'finalize_handover';

interface WorkflowStep {
    step: StepName;
    agent: AgentID;
}

interface Agent {
    id: AgentID;
    role: string;
    affinity: string;
    capabilities: string[];
}

interface OrchestrationConfig {
    agents: Agent[];
    workflow: WorkflowStep[];
}

interface HandoverHistoryItem {
    action: string;
    by: AgentID;
    at: string;
    details: Record<string, any>;
}

interface HandoverState {
    container_id: string | null;
    operator: string;
    prompt: string;
    chosen_templates: Record<string, any>;
    history: HandoverHistoryItem[];
}

type OrchestrationLog = {
    id: number;
    timestamp: string;
    message: string;
    agent?: string;
};

// --- MOCK DATA BASED ON SPEC ---
const ORCHESTRATION_CONFIG: OrchestrationConfig = {
    agents: [
        { id: "AlphaAgent", role: "UI/UX specialist", affinity: "Alpha", capabilities: ["Assemble frontend templates", "Apply UI libraries (Tailwind, ShadCN)", "Enhance UX with animations and components"] },
        { id: "BravoAgent", role: "Backend & Ops", affinity: "Bravo", capabilities: ["Provision backend services", "Configure databases", "Integrate datastores"] },
        { id: "TaskflowAgent", role: "Coordinator", affinity: "Both", capabilities: ["Parse user prompts", "Manage containers", "Orchestrate workflow", "Finalize handovers"] }
    ],
    workflow: [
        { step: "parse_prompt", agent: "TaskflowAgent" },
        { step: "match_registry", agent: "TaskflowAgent" },
        { step: "create_container", agent: "TaskflowAgent" },
        { step: "build_ui", agent: "AlphaAgent" },
        { step: "setup_services", agent: "BravoAgent" },
        { step: "datastore_integration", agent: "BravoAgent" },
        { step: "finalize_handover", agent: "TaskflowAgent" }
    ]
};

const INITIAL_PROMPT = "Build a disciplined to-do application with React, Tailwind, and IndexedDB.";

const getInitialHandoverState = (): HandoverState => ({
    container_id: null,
    operator: "Mistress",
    prompt: INITIAL_PROMPT,
    chosen_templates: {},
    history: [],
});

// --- MAIN COMPONENT ---
export function OrchestrationView(): React.ReactNode {
    const [handoverState, setHandoverState] = useState<HandoverState>(getInitialHandoverState);
    const [logs, setLogs] = useState<OrchestrationLog[]>([]);
    const [isOrchestrating, setIsOrchestrating] = useState(false);
    const [currentStepIndex, setCurrentStepIndex] = useState(-1);

    const addLog = useCallback((message: string, agent?: string) => {
        const newLog: OrchestrationLog = {
            id: Date.now() + Math.random(),
            timestamp: new Date().toLocaleTimeString(),
            message,
            agent
        };
        setLogs(prev => [newLog, ...prev.slice(0, 99)]);
    }, []);
    
    useEffect(() => {
        addLog("SYSTEM OPERATOR HANDOVER MODULE initialized. Awaiting orchestration command.");
    }, [addLog]);

    const runOrchestration = async () => {
        if (isOrchestrating) return;
        
        resetOrchestration();
        setIsOrchestrating(true);
        addLog("Orchestration protocol initiated by Operator.");

        // Use a mutable ref for the handover state to update within the loop
        let currentHandoverState = getInitialHandoverState();

        for (let i = 0; i < ORCHESTRATION_CONFIG.workflow.length; i++) {
            setCurrentStepIndex(i);
            const step = ORCHESTRATION_CONFIG.workflow[i];
            
            await new Promise(res => setTimeout(res, 1200));

            let historyEntry: HandoverHistoryItem | null = null;
            let logMessage = "";

            switch(step.step) {
                case 'parse_prompt':
                    logMessage = `Parsing operator prompt: "${currentHandoverState.prompt}"`;
                    historyEntry = { action: 'parse', by: step.agent, at: new Date().toISOString(), details: { status: 'completed', prompt_length: currentHandoverState.prompt.length } };
                    break;
                case 'match_registry':
                    currentHandoverState.chosen_templates = { base: "REACT", ui: ["TAILWIND"], datastore: "IndexedDB" };
                    logMessage = "Matching prompt to template registry. Matched: REACT, TAILWIND, IndexedDB.";
                    historyEntry = { action: 'match', by: step.agent, at: new Date().toISOString(), details: currentHandoverState.chosen_templates };
                    break;
                case 'create_container':
                    currentHandoverState.container_id = `cntr_${Math.random().toString(36).substring(2, 18)}`;
                    logMessage = `Creating secure container. ID: ${currentHandoverState.container_id}`;
                    historyEntry = { action: 'create', by: step.agent, at: new Date().toISOString(), details: { container: "initialized", id: currentHandoverState.container_id } };
                    break;
                case 'build_ui':
                    logMessage = "Assembling frontend templates and applying UI libraries.";
                    historyEntry = { action: 'ui-update', by: step.agent, at: new Date().toISOString(), details: { template_used: "REACT", components_added: ["ToDoList", "GlassCard"], notes: "Applied Tailwind glassmorphism." } };
                    break;
                case 'setup_services':
                    logMessage = "Provisioning backend services via container runtime.";
                    historyEntry = { action: 'service-setup', by: step.agent, at: new Date().toISOString(), details: { service: "NODE_EXPRESS", endpoint: "/api/tasks", notes: "Express server scaffolding created." } };
                    break;
                case 'datastore_integration':
                    logMessage = "Integrating IndexedDB service with backend.";
                    historyEntry = { action: 'datastore-integration', by: step.agent, at: new Date().toISOString(), details: { datastore: "IndexedDB", status: "connected", notes: "Schema initialized." } };
                    break;
                case 'finalize_handover':
                    logMessage = "Finalizing handover. System is ready for the next command cycle.";
                    historyEntry = { action: 'finalize', by: step.agent, at: new Date().toISOString(), details: { status: "complete", next_step: "awaiting_operator" } };
                    break;
            }
            
            addLog(logMessage, step.agent);
            if (historyEntry) {
                currentHandoverState.history.push(historyEntry);
            }
            setHandoverState({ ...currentHandoverState });
        }
        
        await new Promise(res => setTimeout(res, 1000));
        setCurrentStepIndex(ORCHESTRATION_CONFIG.workflow.length); // Mark as complete
        setIsOrchestrating(false);
        addLog("Orchestration protocol complete. System state committed.");
    };

    const resetOrchestration = () => {
        setIsOrchestrating(false);
        setCurrentStepIndex(-1);
        setHandoverState(getInitialHandoverState());
        setLogs([]);
        addLog("System reset to initial state by Operator.");
    };
    
    const { agents, workflow } = ORCHESTRATION_CONFIG;

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="bg-mistress-surface rounded-lg p-6 border border-mistress-border">
                <h3 className="text-2xl font-bold text-mistress-primary mb-2">System Operator Handover Module</h3>
                <p className="text-mistress-secondary mb-4">A modular orchestration specification where every agent is a plug-and-play, context-aware taskflow worker.</p>
                 <div className="flex space-x-4">
                    <button 
                        onClick={runOrchestration}
                        disabled={isOrchestrating}
                        className="px-6 py-3 bg-mistress-accent text-white font-bold rounded-md hover:bg-mistress-accent-hover disabled:bg-mistress-panel disabled:text-mistress-secondary disabled:cursor-not-allowed transition-colors duration-200 flex items-center justify-center gap-2"
                    >
                        <CpuIcon className={`w-5 h-5 ${isOrchestrating ? 'animate-pulse' : ''}`}/> 
                        {isOrchestrating ? 'Executing...' : 'Initiate Orchestration'}
                    </button>
                    <button 
                        onClick={resetOrchestration}
                        disabled={isOrchestrating}
                        className="px-6 py-3 bg-mistress-panel text-mistress-primary font-bold rounded-md hover:bg-mistress-border disabled:opacity-50 transition-colors"
                    >
                        Reset
                    </button>
                 </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 space-y-6">
                    <div>
                        <h3 className="text-xl font-bold text-mistress-primary mb-3 flex items-center gap-2"><WorkflowIcon className="w-6 h-6 text-mistress-accent"/>Orchestration Workflow</h3>
                        <div className="space-y-2">
                            {workflow.map((step, index) => {
                                const isCompleted = currentStepIndex >= index + 1;
                                const isActive = currentStepIndex === index;
                                return (
                                    <div key={step.step} className={`p-3 rounded-md border transition-all duration-300 ${isActive ? 'bg-mistress-accent/20 border-mistress-accent' : isCompleted ? 'bg-mistress-surface/50 border-mistress-border' : 'bg-mistress-surface border-mistress-border'}`}>
                                        <p className={`font-semibold ${isActive ? 'text-mistress-accent' : 'text-mistress-primary'}`}>{index + 1}. {step.step.replace(/_/g, ' ')}</p>
                                        <p className="text-sm text-mistress-secondary">Agent: <span className="font-mono">{step.agent}</span></p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                     <div>
                        <h3 className="text-xl font-bold text-mistress-primary mb-3 flex items-center gap-2"><UserCogIcon className="w-6 h-6 text-mistress-accent"/>Registered Agents</h3>
                        <div className="space-y-3">
                            {agents.map(agent => (
                                <div key={agent.id} className="bg-mistress-surface p-3 rounded-md border border-mistress-border">
                                    <p className="font-bold text-mistress-primary">{agent.id} <span className="text-sm font-normal text-mistress-secondary">- {agent.role}</span></p>
                                    <p className="text-xs text-mistress-secondary mt-1 italic">Capabilities: {agent.capabilities.slice(0,2).join(', ')}...</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="lg:col-span-2">
                    <h3 className="text-xl font-bold text-mistress-primary mb-3 flex items-center gap-2"><FileJsonIcon className="w-6 h-6 text-mistress-accent"/>Handover Context (handover.json)</h3>
                    <div className="bg-mistress-bg rounded-lg border border-mistress-border p-4 h-[36rem] overflow-y-auto">
                        <pre className="text-sm text-mistress-primary whitespace-pre-wrap">{JSON.stringify(handoverState, null, 2)}</pre>
                    </div>
                </div>
            </div>
            
            <div>
                <h3 className="text-xl font-bold text-mistress-primary mb-3">Context Ledger</h3>
                <div className="bg-mistress-surface rounded-lg p-4 border border-mistress-border h-64 overflow-y-auto flex flex-col-reverse">
                    <ul className="space-y-3 font-mono text-sm">
                       {logs.map(log => (
                           <li key={log.id} className="flex gap-3 animate-fade-in">
                               <span className="text-mistress-secondary flex-shrink-0">[{log.timestamp}]</span>
                               <div className="flex-grow">
                                   {log.agent && <span className="font-bold text-mistress-accent mr-2">[{log.agent}]</span>}
                                   <span className="text-mistress-primary whitespace-pre-wrap">{log.message}</span>
                               </div>
                           </li>
                       ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}

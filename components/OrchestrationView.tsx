import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { CpuIcon, FileJsonIcon, UserCogIcon, WorkflowIcon } from '../constants';

// --- TYPES ---
type AgentID = 'AlphaAgent' | 'BravoAgent' | 'TaskflowAgent';
type StepName = string; // Changed to string to allow for user-defined tasks

interface WorkflowStep {
    step: StepName;
    agent: AgentID;
    dependencies: StepName[];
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
const INITIAL_ORCHESTRATION_CONFIG: OrchestrationConfig = {
    agents: [
        { id: "AlphaAgent", role: "UI/UX specialist", affinity: "Alpha", capabilities: ["Assemble frontend templates", "Apply UI libraries (Tailwind, ShadCN)", "Enhance UX with animations and components"] },
        { id: "BravoAgent", role: "Backend & Ops", affinity: "Bravo", capabilities: ["Provision backend services", "Configure databases", "Integrate datastores"] },
        { id: "TaskflowAgent", role: "Coordinator", affinity: "Both", capabilities: ["Parse user prompts", "Manage containers", "Orchestrate workflow", "Finalize handovers"] }
    ],
    workflow: [
        { step: "parse_prompt", agent: "TaskflowAgent", dependencies: [] },
        { step: "match_registry", agent: "TaskflowAgent", dependencies: ["parse_prompt"] },
        { step: "create_container", agent: "TaskflowAgent", dependencies: ["match_registry"] },
        { step: "build_ui", agent: "AlphaAgent", dependencies: ["create_container"] },
        { step: "setup_services", agent: "BravoAgent", dependencies: ["create_container"] },
        { step: "datastore_integration", agent: "BravoAgent", dependencies: ["setup_services"] },
        { step: "finalize_handover", agent: "TaskflowAgent", dependencies: ["build_ui", "datastore_integration"] }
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

// --- DAG Visualization Component ---
const WorkflowGraph: React.FC<{ workflow: WorkflowStep[]; completedSteps: Set<StepName>; activeSteps: Set<StepName>; }> = ({ workflow, completedSteps, activeSteps }) => {
    // Fix: Moved HORIZONTAL_GAP into component scope to be accessible by both useMemo and the returned JSX.
    const HORIZONTAL_GAP = 80;
    const { nodes, edges, width, height } = useMemo(() => {
        if (workflow.length === 0) {
            return { nodes: [], edges: [], width: 400, height: 100 };
        }

        const nodeMap = new Map(workflow.map(step => [step.step, step]));
        const levels = new Map<StepName, number>();
        
        function getLevel(stepName: StepName, path: Set<StepName> = new Set()): number {
            if (path.has(stepName)) { // Circular dependency check
                console.warn(`Circular dependency detected at step: ${stepName}`);
                return 0;
            }
            if (levels.has(stepName)) return levels.get(stepName)!;
            
            const step = nodeMap.get(stepName);
            if (!step || step.dependencies.length === 0) {
                levels.set(stepName, 0);
                return 0;
            }
            
            path.add(stepName);
            const depLevels = step.dependencies.map(dep => getLevel(dep, path));
            path.delete(stepName);

            const level = 1 + Math.max(...depLevels);
            levels.set(stepName, level);
            return level;
        };
        
        workflow.forEach(step => getLevel(step.step));
        
        const nodesByLevel: StepName[][] = [];
        levels.forEach((level, stepName) => {
            if (!nodesByLevel[level]) nodesByLevel[level] = [];
            nodesByLevel[level].push(stepName);
        });
        
        const nodePositions = new Map<StepName, { x: number, y: number }>();
        const NODE_WIDTH = 180, NODE_HEIGHT = 60;
        const VERTICAL_GAP = 40;

        const maxNodesInLevel = Math.max(1, ...nodesByLevel.map(l => l?.length || 0));
        const totalHeight = maxNodesInLevel * (NODE_HEIGHT + VERTICAL_GAP);

        let maxWidth = 0;
        nodesByLevel.forEach((levelNodes, level) => {
            const x = level * (NODE_WIDTH + HORIZONTAL_GAP) + 20;
            maxWidth = Math.max(maxWidth, x + NODE_WIDTH);
            const levelHeight = levelNodes.length * (NODE_HEIGHT + VERTICAL_GAP);
            const startY = (totalHeight - levelHeight) / 2 + 10;

            levelNodes.forEach((stepName, i) => {
                const y = startY + i * (NODE_HEIGHT + VERTICAL_GAP);
                nodePositions.set(stepName, { x, y });
            });
        });
        
        const graphNodes = workflow.map(step => {
            const pos = nodePositions.get(step.step)!;
            return { ...step, ...pos, width: NODE_WIDTH, height: NODE_HEIGHT };
        });

        const graphEdges = workflow.flatMap(step => {
            const toNodePos = nodePositions.get(step.step)!;
            return step.dependencies.map(dep => {
                const fromNodePos = nodePositions.get(dep);
                if (!fromNodePos) return null; // Dependency doesn't exist in graph
                return {
                    id: `${dep}->${step.step}`,
                    from: { x: fromNodePos.x + NODE_WIDTH, y: fromNodePos.y + NODE_HEIGHT / 2 },
                    to: { x: toNodePos.x, y: toNodePos.y + NODE_HEIGHT / 2 }
                };
            }).filter(Boolean);
        });

        return { nodes: graphNodes, edges: graphEdges as any[], width: maxWidth + 40, height: totalHeight + 20 };
    }, [workflow, HORIZONTAL_GAP]);

    return (
        <svg width={width} height={height} style={{ minWidth: width, minHeight: height }}>
            <defs>
                <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="0" refY="3.5" orient="auto">
                    <polygon points="0 0, 10 3.5, 0 7" fill="#4B5563" />
                </marker>
            </defs>
            {edges.map(edge => (
                <path
                    key={edge.id}
                    d={`M ${edge.from.x} ${edge.from.y} C ${edge.from.x + HORIZONTAL_GAP/2} ${edge.from.y}, ${edge.to.x - HORIZONTAL_GAP/2} ${edge.to.y}, ${edge.to.x} ${edge.to.y}`}
                    stroke="#4B5563"
                    strokeWidth="2"
                    fill="none"
                    markerEnd="url(#arrowhead)"
                    className="transition-all duration-300"
                />
            ))}
            {nodes.map(node => {
                const isCompleted = completedSteps.has(node.step);
                const isActive = activeSteps.has(node.step);
                let rectClass = "stroke-mistress-border fill-mistress-surface";
                if (isActive) rectClass = "stroke-mistress-accent fill-mistress-accent/20 animate-pulse";
                if (isCompleted) rectClass = "stroke-green-500 fill-mistress-surface/50";
                
                return (
                    <g key={node.step} transform={`translate(${node.x}, ${node.y})`}>
                        <rect width={node.width} height={node.height} rx="8" className={`transition-all duration-300 ${rectClass}`} />
                        <text x={node.width/2} y={node.height/2 - 8} textAnchor="middle" className="fill-mistress-primary font-semibold text-sm capitalize">
                            {node.step.replace(/_/g, ' ')}
                        </text>
                        <text x={node.width/2} y={node.height/2 + 12} textAnchor="middle" className="fill-mistress-secondary font-mono text-xs">
                           Agent: {node.agent}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
};


// --- MAIN COMPONENT ---
export function OrchestrationView(): React.ReactNode {
    const [orchestrationConfig, setOrchestrationConfig] = useState<OrchestrationConfig>(INITIAL_ORCHESTRATION_CONFIG);
    const [handoverState, setHandoverState] = useState<HandoverState>(getInitialHandoverState);
    const [logs, setLogs] = useState<OrchestrationLog[]>([]);
    const [isOrchestrating, setIsOrchestrating] = useState(false);
    const [completedSteps, setCompletedSteps] = useState<Set<StepName>>(new Set());
    const [activeSteps, setActiveSteps] = useState<Set<StepName>>(new Set());

    // State for the new task form
    const [newTaskName, setNewTaskName] = useState('');
    const [selectedAgent, setSelectedAgent] = useState<AgentID | ''>('');
    const [selectedDependencies, setSelectedDependencies] = useState<StepName[]>([]);
    const [taskCreationError, setTaskCreationError] = useState<string | null>(null);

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

    const handleAddTask = useCallback(() => {
        setTaskCreationError(null);
        if (!newTaskName.trim()) {
            setTaskCreationError("Task name is required.");
            return;
        }
        if (orchestrationConfig.workflow.some(step => step.step.toLowerCase() === newTaskName.trim().toLowerCase())) {
            setTaskCreationError("A task with this name already exists.");
            return;
        }
        if (!selectedAgent) {
            setTaskCreationError("An agent must be assigned.");
            return;
        }

        const newStep: WorkflowStep = {
            step: newTaskName.trim(),
            agent: selectedAgent,
            dependencies: selectedDependencies,
        };

        setOrchestrationConfig(prev => ({
            ...prev,
            workflow: [...prev.workflow, newStep],
        }));
        
        addLog(`Operator defined new task: "${newStep.step}" assigned to ${newStep.agent}.`);

        // Reset form
        setNewTaskName('');
        setSelectedAgent('');
        setSelectedDependencies([]);

    }, [newTaskName, selectedAgent, selectedDependencies, addLog, orchestrationConfig.workflow]);

    const runOrchestration = async () => {
        if (isOrchestrating) return;
        
        // Reset execution state, but keep the current workflow config
        setIsOrchestrating(true);
        setCompletedSteps(new Set());
        setActiveSteps(new Set());
        setHandoverState(getInitialHandoverState());
        setLogs([]);
        addLog("Orchestration protocol initiated by Operator.");

        let localCompleted = new Set<StepName>();
        let currentHandoverState = getInitialHandoverState();

        while (localCompleted.size < orchestrationConfig.workflow.length) {
            const runnableSteps = orchestrationConfig.workflow.filter(
                step => !localCompleted.has(step.step) && step.dependencies.every(dep => localCompleted.has(dep))
            );

            if (runnableSteps.length === 0 && localCompleted.size < orchestrationConfig.workflow.length) {
                addLog("ORCHESTRATION ERROR: Deadlock detected. Verify dependencies and reset.", "SYSTEM");
                break;
            }
            if (runnableSteps.length === 0) break;

            setActiveSteps(new Set(runnableSteps.map(s => s.step)));
            
            await new Promise(res => setTimeout(res, 1500)); // Simulate work

            for (const step of runnableSteps) {
                let historyEntry: HandoverHistoryItem | null = null;
                let logMessage = `Executing custom step "${step.step}".`;

                // Logic for original, hardcoded steps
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
                    default:
                        // Generic log for user-defined tasks
                        historyEntry = { action: 'custom-exec', by: step.agent, at: new Date().toISOString(), details: { task: step.step, status: 'completed'}};
                        break;
                }
                
                addLog(logMessage, step.agent);
                if (historyEntry) {
                    currentHandoverState.history.push(historyEntry);
                }
            }

            setHandoverState({ ...currentHandoverState });
            
            runnableSteps.forEach(step => localCompleted.add(step.step));
            setCompletedSteps(new Set(localCompleted));
            setActiveSteps(new Set());
        }
        
        setIsOrchestrating(false);
        addLog("Orchestration protocol complete. System state committed.");
    };

    const resetOrchestration = (silent: boolean = false) => {
        setIsOrchestrating(false);
        setCompletedSteps(new Set());
        setActiveSteps(new Set());
        setHandoverState(getInitialHandoverState());
        setLogs([]);
        setOrchestrationConfig(INITIAL_ORCHESTRATION_CONFIG); // Reset workflow to default
        if (!silent) {
            addLog("System reset to initial state by Operator.");
        }
    };
    
    const { agents, workflow } = orchestrationConfig;

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="bg-mistress-surface rounded-lg p-6 border border-mistress-border">
                <h3 className="text-2xl font-bold text-mistress-primary mb-2">System Operator Handover Module</h3>
                <p className="text-mistress-secondary mb-4">A modular orchestration specification with dependency-aware task execution, visualized as a Directed Acyclic Graph (DAG).</p>
                 <div className="flex space-x-4">
                    <button 
                        onClick={runOrchestration}
                        disabled={isOrchestrating || workflow.length === 0}
                        className="px-6 py-3 bg-mistress-accent text-white font-bold rounded-md hover:bg-mistress-accent-hover disabled:bg-mistress-panel disabled:text-mistress-secondary disabled:cursor-not-allowed transition-colors duration-200 flex items-center justify-center gap-2"
                    >
                        <CpuIcon className={`w-5 h-5 ${isOrchestrating ? 'animate-spin' : ''}`}/> 
                        {isOrchestrating ? 'Executing...' : 'Initiate Orchestration'}
                    </button>
                    <button 
                        onClick={() => resetOrchestration(false)}
                        disabled={isOrchestrating}
                        className="px-6 py-3 bg-mistress-panel text-mistress-primary font-bold rounded-md hover:bg-mistress-border disabled:opacity-50 transition-colors"
                    >
                        Reset
                    </button>
                 </div>
            </div>

            <div className="bg-mistress-surface rounded-lg p-6 border border-mistress-border">
                <h3 className="text-xl font-bold text-mistress-primary mb-4">Define New Task</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <div>
                        <label htmlFor="task-name" className="block text-sm font-semibold text-mistress-secondary mb-2">Task Name</label>
                        <input
                            id="task-name"
                            type="text"
                            value={newTaskName}
                            onChange={(e) => setNewTaskName(e.target.value)}
                            placeholder="e.g., deploy_staging_env"
                            className="w-full bg-mistress-bg border border-mistress-border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-mistress-accent"
                        />
                    </div>
                     <div>
                        <label htmlFor="agent-select" className="block text-sm font-semibold text-mistress-secondary mb-2">Assigned Agent</label>
                        <select
                            id="agent-select"
                            value={selectedAgent}
                            onChange={(e) => setSelectedAgent(e.target.value as AgentID)}
                            className="w-full bg-mistress-bg border border-mistress-border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-mistress-accent"
                        >
                            <option value="" disabled>Select an agent...</option>
                            {agents.map(agent => (
                                <option key={agent.id} value={agent.id}>{agent.id} ({agent.role})</option>
                            ))}
                        </select>
                    </div>
                     <div className="md:col-span-2">
                        <label htmlFor="dependencies-select" className="block text-sm font-semibold text-mistress-secondary mb-2">Dependencies (Ctrl/Cmd + Click to select multiple)</label>
                        <select
                            id="dependencies-select"
                            multiple
                            value={selectedDependencies}
                            onChange={(e) => setSelectedDependencies(Array.from(e.target.selectedOptions, option => option.value))}
                            className="w-full h-24 bg-mistress-bg border border-mistress-border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-mistress-accent"
                        >
                            {workflow.map(step => (
                                <option key={step.step} value={step.step}>{step.step}</option>
                            ))}
                        </select>
                    </div>
                    <div className="md:col-span-1 flex flex-col">
                        <button
                            onClick={handleAddTask}
                            className="w-full px-4 py-2 bg-mistress-accent text-white font-bold rounded-md hover:bg-mistress-accent-hover disabled:bg-mistress-panel disabled:text-mistress-secondary transition-colors"
                        >
                            Add Task to Workflow
                        </button>
                        {taskCreationError && <p className="mt-2 text-sm text-red-400">{taskCreationError}</p>}
                    </div>
                </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <div>
                        <h3 className="text-xl font-bold text-mistress-primary mb-3 flex items-center gap-2"><WorkflowIcon className="w-6 h-6 text-mistress-accent"/>Orchestration Workflow DAG</h3>
                         <div className="bg-mistress-bg rounded-lg border border-mistress-border p-4 overflow-x-auto">
                            {workflow.length > 0 ? (
                                <WorkflowGraph workflow={workflow} completedSteps={completedSteps} activeSteps={activeSteps} />
                            ) : (
                                <div className="h-40 flex items-center justify-center text-mistress-secondary">
                                    <p>Workflow is empty. Define a new task to begin.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                <div className="lg:col-span-1">
                     <div>
                        <h3 className="text-xl font-bold text-mistress-primary mb-3 flex items-center gap-2"><FileJsonIcon className="w-6 h-6 text-mistress-accent"/>Handover Context</h3>
                        <div className="bg-mistress-bg rounded-lg border border-mistress-border p-4 h-[36rem] overflow-y-auto">
                            <pre className="text-sm text-mistress-primary whitespace-pre-wrap">{JSON.stringify(handoverState, null, 2)}</pre>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
        </div>
    );
}

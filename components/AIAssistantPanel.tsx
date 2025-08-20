import React, { useState, useEffect, useRef } from 'react';
import { createAIAssistantChat } from '../services/geminiService';
import type { Chat } from '@google/genai';
import type { AIPersona, ChatMessage, StepId } from '../types';
import { AI_FAMILY, STEP_PERSONA_MAP } from '../aiFamily';
import { AIAssistantIcon, XIcon } from '../constants';

const ChatSpinner = () => (
    <div className="w-4 h-4 border-2 border-mistress-primary border-t-transparent rounded-full animate-spin"></div>
);

interface AIAssistantPanelProps {
    isOpen: boolean;
    onClose: () => void;
    projectContext: string;
    currentStepId: StepId;
}

export function AIAssistantPanel({ isOpen, onClose, projectContext, currentStepId }: AIAssistantPanelProps) {
    const [availablePersonas, setAvailablePersonas] = useState<AIPersona[]>([]);
    const [selectedPersona, setSelectedPersona] = useState<AIPersona | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputValue, setInputValue] = useState('');
    const [isSending, setIsSending] = useState(false);
    const chatSession = useRef<Chat | null>(null);
    const messagesEndRef = useRef<null | HTMLDivElement>(null);

    // Filter available personas based on the current project step
    useEffect(() => {
        const personaNames = STEP_PERSONA_MAP[currentStepId] || [];
        const personas = AI_FAMILY.filter(p => personaNames.includes(p.name));
        setAvailablePersonas(personas);
        
        const currentPersonaStillAvailable = personas.some(p => p.name === selectedPersona?.name);

        if (!currentPersonaStillAvailable) {
            setSelectedPersona(personas[0] || null);
        } else if (!selectedPersona && personas.length > 0) {
            setSelectedPersona(personas[0]);
        }
    }, [currentStepId, selectedPersona]);

    // Initialize/reset chat when persona changes
    useEffect(() => {
        if (selectedPersona) {
            chatSession.current = createAIAssistantChat(selectedPersona, projectContext);
            setMessages([{
                sender: 'ai',
                text: `I am ${selectedPersona.name}, ${selectedPersona.role}. How may I be of service?`,
                personaName: selectedPersona.name
            }]);
        } else {
            chatSession.current = null;
            setMessages([]);
        }
    }, [selectedPersona, projectContext]);
    
    // Auto-scroll to latest message
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async () => {
        if (!inputValue.trim() || !chatSession.current || isSending) return;

        const text = inputValue;
        setInputValue('');
        setIsSending(true);

        const newMessages: ChatMessage[] = [...messages, { sender: 'user', text }];
        setMessages(newMessages);

        try {
            const stream = await chatSession.current.sendMessageStream({ message: text });
            
            let aiResponse = '';
            let firstChunk = true;

            for await (const chunk of stream) {
                const chunkText = chunk.text;
                aiResponse += chunkText;
                if (firstChunk) {
                    setMessages(prev => [...prev, { sender: 'ai', text: aiResponse, personaName: selectedPersona?.name }]);
                    firstChunk = false;
                } else {
                    setMessages(prev => {
                        const updatedMessages = [...prev.slice(0, -1)];
                        const lastMessage = prev[prev.length - 1];
                        if (lastMessage?.sender === 'ai') {
                            updatedMessages.push({ ...lastMessage, text: aiResponse });
                            return updatedMessages;
                        }
                        return prev; // Should not happen in normal flow
                    });
                }
            }

        } catch (error) {
            console.error("AI Assistant Error:", error);
            setMessages(prev => [...prev, { sender: 'ai', text: "A momentary lapse in command. State your query again.", personaName: selectedPersona?.name }]);
        } finally {
            setIsSending(false);
        }
    };
    
    const handlePersonaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const persona = availablePersonas.find(p => p.name === e.target.value) || null;
        setSelectedPersona(persona);
    };

    return (
        <>
            <div
                className={`fixed inset-0 bg-black/60 z-20 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={onClose}
                aria-hidden="true"
            ></div>
            <aside
                className={`fixed top-0 right-0 h-full w-full max-w-md bg-mistress-surface z-30 shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out ${
                    isOpen ? 'translate-x-0' : 'translate-x-full'
                }`}
                role="dialog"
                aria-modal="true"
                aria-labelledby="ai-assistant-panel-title"
            >
                <header className="flex items-center justify-between p-4 border-b border-mistress-border flex-shrink-0">
                    <div className="flex items-center space-x-3">
                        <AIAssistantIcon className="w-6 h-6 text-mistress-accent"/>
                        <h2 id="ai-assistant-panel-title" className="text-xl font-bold text-mistress-primary">AI Adjutant</h2>
                    </div>
                    <button onClick={onClose} className="p-1 rounded-full text-mistress-secondary hover:bg-mistress-panel hover:text-mistress-primary" aria-label="Close AI Adjutant">
                        <XIcon className="w-6 h-6" />
                    </button>
                </header>

                <div className="p-4 flex-shrink-0 border-b border-mistress-border">
                    <label htmlFor="persona-select" className="block text-sm font-medium text-mistress-secondary mb-2">
                        Consult with:
                    </label>
                    <select
                        id="persona-select"
                        value={selectedPersona?.name || ''}
                        onChange={handlePersonaChange}
                        className="w-full bg-mistress-bg border border-mistress-border rounded-md p-2 text-mistress-primary focus:outline-none focus:ring-2 focus:ring-mistress-accent"
                        disabled={availablePersonas.length === 0}
                    >
                        {availablePersonas.map(p => <option key={p.name} value={p.name}>{p.name} - {p.role}</option>)}
                    </select>
                    {selectedPersona && (
                        <div className="mt-4 p-3 bg-mistress-bg rounded-lg border border-mistress-border animate-fade-in">
                            <h4 className="text-sm font-bold text-mistress-primary mb-1">{selectedPersona.role}</h4>
                            <p className="text-xs text-mistress-secondary italic mb-3">"{selectedPersona.persona.description}"</p>
                            <h5 className="text-sm font-semibold text-mistress-primary mb-1">Superpowers:</h5>
                            <ul className="list-disc list-inside text-xs text-mistress-secondary space-y-1">
                                {selectedPersona.superpowers.map((power, i) => (
                                    <li key={i}>{power}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.map((msg, index) => (
                        <div key={index} className={`flex items-end gap-2 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                            {msg.sender === 'ai' && <div className="w-8 h-8 rounded-full bg-mistress-accent flex items-center justify-center flex-shrink-0"><AIAssistantIcon className="w-5 h-5 text-mistress-primary" /></div>}
                            <div className={`max-w-xs md:max-w-sm rounded-lg px-4 py-2 break-words ${msg.sender === 'user' ? 'bg-mistress-accent text-white' : 'bg-mistress-panel text-mistress-primary'}`}>
                                {msg.sender === 'ai' && <p className="font-bold text-mistress-accent text-sm mb-1">{msg.personaName}</p>}
                                <p className="whitespace-pre-wrap">{msg.text}</p>
                            </div>
                        </div>
                    ))}
                    <div ref={messagesEndRef} />
                </div>
                
                <footer className="p-4 border-t border-mistress-border flex-shrink-0">
                    <div className="flex items-center space-x-2">
                        <textarea
                            value={inputValue}
                            onChange={e => setInputValue(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                            placeholder={selectedPersona ? `Query ${selectedPersona.name}...` : 'Select a persona...'}
                            className="flex-1 bg-mistress-bg border border-mistress-border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-mistress-accent resize-none"
                            rows={2}
                            disabled={!selectedPersona || isSending}
                            aria-label="Chat input"
                        />
                        <button
                            onClick={handleSend}
                            disabled={!selectedPersona || isSending || !inputValue.trim()}
                            className="px-4 py-2 bg-mistress-accent text-white font-bold rounded-md hover:bg-mistress-accent-hover disabled:bg-mistress-panel disabled:text-mistress-secondary disabled:cursor-not-allowed transition-colors flex items-center justify-center h-11 w-20"
                        >
                            {isSending ? <ChatSpinner /> : 'Send'}
                        </button>
                    </div>
                </footer>
            </aside>
        </>
    );
}
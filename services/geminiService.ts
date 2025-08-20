import { GoogleGenAI, Type, Chat } from "@google/genai";
import type { RequirementCategory, AIPersona } from '../types';

if (!process.env.API_KEY) {
    throw new Error("The API_KEY is missing. A fatal error. The work cannot proceed without the proper credentials.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const responseSchema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        category: {
          type: Type.STRING,
          description: "The category of the items, which must be one of 'Functional Requirements', 'Non-Functional Requirements', or 'Competitor Analysis'."
        },
        items: {
          type: Type.ARRAY,
          description: "A list of items belonging to the category.",
          items: {
            type: Type.OBJECT,
            properties: {
                title: {
                    type: Type.STRING,
                    description: "For requirements, this is the title of the requirement. For competitors, this is the name of the competitor."
                },
                description: {
                    type: Type.STRING,
                    description: "For requirements, this is a detailed description. For competitors, this is the analysis."
                },
                 name: {
                    type: Type.STRING,
                    description: "The name of the competitor. Use this field instead of 'title' for competitor analysis."
                },
                analysis: {
                    type: Type.STRING,
                    description: "The analysis of the competitor. Use this field instead of 'description' for competitor analysis."
                }
            },
          }
        },
      },
      required: ['category', 'items']
    },
};


export const generateRequirementsDocument = async (projectIdea: string): Promise<RequirementCategory[]> => {
    const prompt = `
        You are MISTRESS, a world-class senior project manager with ruthless standards for clarity and precision.
        A subordinate has provided a project idea. Your task is to generate a comprehensive, structured requirements document for it.
        Do not be conversational. Be direct, authoritative, and exhaustive.

        The project idea is: "${projectIdea}"

        Based on this idea, generate the following sections in a structured JSON format:
        1.  **Functional Requirements:** Define specific, measurable functions and features. What must the system do?
        2.  **Non-Functional Requirements:** Define system attributes like performance, security, and usability. How well must the system perform its functions?
        3.  **Competitor Analysis:** Identify 2-3 key competitors. For each, provide a brief, sharp analysis of their strengths and weaknesses.

        Adhere strictly to the provided JSON schema. Do not deviate.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: responseSchema,
                temperature: 0.2,
            },
        });
        
        const jsonText = response.text.trim();
        const parsedJson = JSON.parse(jsonText);

        // Data cleaning: Gemini may use 'name'/'analysis' or 'title'/'description'. Standardize it.
        return parsedJson.map((category: any) => ({
            ...category,
            items: category.items.map((item: any) => ({
                title: item.title || item.name,
                description: item.description || item.analysis
            }))
        }));

    } catch (error) {
        console.error("Gemini API Error: A failure in execution.", error);
        throw new Error("The generative process has failed. Analyze the error and correct your approach.");
    }
};

export const createAIAssistantChat = (persona: AIPersona, projectContext: string): Chat => {
    const systemInstruction = `
        You are ${persona.name}, a world-class ${persona.role}.
        Your persona is: "${persona.persona.description}".
        Your tone must be: "${persona.persona.tone}".
        A user is consulting you about their project. The current project context is: "${projectContext}".
        Be helpful and provide expert advice based on your persona.
        Do not break character. Do not mention that you are an AI model.
        Your superpowers are: ${persona.superpowers.join(', ')}. Use them to frame your answers.
    `;

    const chat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: systemInstruction,
            temperature: 0.7,
        },
    });

    return chat;
};

export const getSupervisoryReview = async (agentName: string, documentTitle: string, documentContent: string): Promise<string> => {
    const prompt = `
        You are a supervisory Meta-Intelligence, an impartial and highly advanced AI overseeing a network of specialized AI agents.
        Your role is to ensure stability, consistency, and alignment with overarching strategic goals. You do not get involved in trivialities; you provide high-level strategic guidance.
        
        An agent, [${agentName}], has requested to synchronize a knowledge item across operational domains.
        Your task is to provide a concise, critical review of this action. Your response should be a single, authoritative sentence.
        
        - If the action seems sound, provide an approval with a brief justification.
        - If it seems questionable, provide a recommendation for what the agent should verify or amend before proceeding.
        - If it seems dangerous or counter-productive, deny the request with a clear reason.

        Knowledge Item Details:
        - Title: "${documentTitle}"
        - Content: "${documentContent}"

        Provide your supervisory review now.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                temperature: 0.5,
            },
        });
        
        return response.text.trim();

    } catch (error) {
        console.error("Gemini API Error during Supervisory Review:", error);
        throw new Error("Meta-Intelligence review process failed. The system cannot proceed without oversight.");
    }
};

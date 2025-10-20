// Gemini API Integration Module
// Enhances answers with Gemini's language model for better clarity and conciseness

class GeminiEnhancer {
    constructor(apiKey) {
        this.apiKey = apiKey;
        this.apiEndpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
        this.isEnabled = !!apiKey;
        this.cache = new Map();

        if (this.isEnabled) {
            console.log('✅ Gemini API initialized successfully');
        } else {
            console.log('⚠️ Gemini API key not provided - using local answers only');
        }
    }

    /**
     * Polish and enhance an answer using Gemini
     * @param {string} originalAnswer - The answer from the local engine
     * @param {string} query - Original user query
     * @param {array} sources - Source documents
     * @returns {Promise<string>} Enhanced answer
     */
    async enhanceAnswer(originalAnswer, query, sources = []) {
        if (!this.isEnabled) {
            return originalAnswer;
        }

        // Check cache first
        const cacheKey = this.generateCacheKey(originalAnswer, query);
        if (this.cache.has(cacheKey)) {
            console.log('📦 Using cached enhanced answer');
            return this.cache.get(cacheKey);
        }

        try {
            const enhancedAnswer = await this.callGeminiAPI(originalAnswer, query, sources);

            // Cache the result
            this.cache.set(cacheKey, enhancedAnswer);

            // Limit cache size
            if (this.cache.size > 50) {
                const firstKey = this.cache.keys().next().value;
                this.cache.delete(firstKey);
            }

            return enhancedAnswer;
        } catch (error) {
            console.error('❌ Gemini enhancement failed:', error);
            console.log('⚠️ Falling back to local answer');
            return originalAnswer;
        }
    }

    /**
     * Call Gemini API to enhance the answer
     */
    async callGeminiAPI(originalAnswer, query, sources) {
        const prompt = this.buildEnhancementPrompt(originalAnswer, query, sources);

        const requestBody = {
            contents: [{
                parts: [{
                    text: prompt
                }]
            }],
            generationConfig: {
                temperature: 0.5,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 1024,
            },
            safetySettings: [
                {
                    category: 'HARM_CATEGORY_HARASSMENT',
                    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
                },
                {
                    category: 'HARM_CATEGORY_HATE_SPEECH',
                    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
                },
                {
                    category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
                    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
                },
                {
                    category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
                    threshold: 'BLOCK_MEDIUM_AND_ABOVE'
                }
            ]
        };

        const response = await fetch(`${this.apiEndpoint}?key=${this.apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();

        if (data.candidates && data.candidates[0] && data.candidates[0].content) {
            const enhancedText = data.candidates[0].content.parts[0].text;
            console.log('✅ Answer enhanced with Gemini');
            return enhancedText;
        } else {
            throw new Error('Invalid Gemini API response');
        }
    }

    /**
     * Build the prompt for Gemini enhancement
     */
    buildEnhancementPrompt(originalAnswer, query, sources) {
        let sourcesContext = '';
        if (sources && sources.length > 0) {
            sourcesContext = '\nSource documents:\n';
            sources.forEach((source, index) => {
                sourcesContext += `${index + 1}. ${source.text || source}\n`;
            });
        }

        const prompt = `You are a legal assistant expert in Bangladeshi cyber security law. Your task is to improve and enhance a legal answer.

Original User Query: "${query}"

Original Answer from our system:
---
${originalAnswer}
---
${sourcesContext}

Please:
1. Keep all factual information and legal details from the original answer
2. Make the answer more concise and clear
3. Improve readability with better formatting
4. Ensure all legal sections and penalties are accurately presented
5. Maintain professional legal tone
6. Keep any sources and citations intact
7. Do NOT remove any important legal information
8. Do NOT change the meaning or accuracy of legal provisions

Provide only the enhanced answer without any preamble or explanation.`;

        return prompt;
    }

    /**
     * Generate cache key
     */
    generateCacheKey(answer, query) {
        return `${query.substring(0, 50)}_${answer.substring(0, 50)}`;
    }

    /**
     * Clear cache if needed
     */
    clearCache() {
        this.cache.clear();
        console.log('🗑️ Cache cleared');
    }

    /**
     * Get cache statistics
     */
    getCacheStats() {
        return {
            cacheSize: this.cache.size,
            isEnabled: this.isEnabled
        };
    }
}

// Initialize Gemini enhancer globally
let geminiEnhancer;

document.addEventListener('DOMContentLoaded', () => {
    const apiKey = 'AIzaSyDa3fvnw6NWuh39PFGPHp2PRV4Q5vbXtxs';
    geminiEnhancer = new GeminiEnhancer(apiKey);
    window.geminiEnhancer = geminiEnhancer;
    console.log('🚀 Gemini Enhancer module loaded');
});
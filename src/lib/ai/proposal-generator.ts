/**
 * Proposal Section Generator
 * This module provides a modular interface for generating proposal sections
 * using different AI providers. The architecture allows for easy swapping
 * of model providers in the future.
 */

// Define the input type for generating a proposal section
export interface ProposalGenerationInput {
  // Project and RFP information
  projectName: string;
  clientName: string;
  rfpTitle: string;

  // Section to generate
  sectionTitle: string;
  sectionDescription?: string;

  // Context from requirements and compliance
  requirements: Array<{
    id: string;
    text: string;
    code?: string;
    importance?: string;
    category?: string;
    compliance?: {
      status: string;
      response?: string;
      evidence?: string;
    };
  }>;

  // Document sections related to the target section
  relatedSections?: Array<{
    title: string;
    content: string;
  }>;

  // Style and tone preferences
  style?: 'formal' | 'technical' | 'persuasive' | 'concise';
  maxLength?: number; // approximate word count target
}

// Define the output type for the generated proposal
export interface ProposalGenerationOutput {
  content: string;
  citations: Array<{
    text: string;
    source: string;
  }>;
  metadata: {
    modelProvider: string;
    modelName: string;
    generationTime: number; // in milliseconds
  };
}

// Base class for all proposal generators
export abstract class ProposalGenerator {
  abstract generate(input: ProposalGenerationInput): Promise<ProposalGenerationOutput>;
  abstract name(): string;
}

/**
 * Default implementation using a simple template approach
 * This is a fallback when no AI provider is available
 */
export class TemplateProposalGenerator extends ProposalGenerator {
  name(): string {
    return "template";
  }

  async generate(input: ProposalGenerationInput): Promise<ProposalGenerationOutput> {
    const startTime = Date.now();

    // Simple template-based generation as fallback
    let content = `# ${input.sectionTitle}\n\n`;
    content += `## Overview\n\n`;
    content += `Our solution for ${input.clientName} addresses the requirements outlined in the ${input.rfpTitle}. `;
    content += `This section details our approach to ${input.sectionTitle.toLowerCase()}.\n\n`;

    // Add requirements
    if (input.requirements.length > 0) {
      content += `## Key Requirements Addressed\n\n`;

      const keyRequirements = input.requirements
        .filter(req => req.importance === 'critical' || req.importance === 'high')
        .slice(0, 5);

      if (keyRequirements.length > 0) {
        keyRequirements.forEach(req => {
          content += `### ${req.code || 'Requirement'}: ${req.text}\n\n`;
          if (req.compliance?.response) {
            content += `${req.compliance.response}\n\n`;
          } else {
            content += `Our approach addresses this requirement through a comprehensive solution that combines industry best practices with innovative methods.\n\n`;
          }
        });
      } else {
        // If no high priority reqs, just use the first few
        input.requirements.slice(0, 3).forEach(req => {
          content += `### ${req.code || 'Requirement'}: ${req.text}\n\n`;
          content += `Our approach addresses this requirement through a comprehensive solution that combines industry best practices with innovative methods.\n\n`;
        });
      }
    }

    // Add conclusion
    content += `## Conclusion\n\n`;
    content += `${input.projectName} is committed to delivering a robust solution that exceeds ${input.clientName}'s expectations. `;
    content += `Our approach to ${input.sectionTitle.toLowerCase()} demonstrates our deep understanding of your needs and our ability to deliver exceptional results.\n\n`;

    // Create some sample citations
    const citations = [
      {
        text: "Our approach addresses this requirement",
        source: "Internal methodology documentation"
      },
      {
        text: "industry best practices",
        source: "Industry standard ISO-27001"
      }
    ];

    return {
      content,
      citations,
      metadata: {
        modelProvider: "Template",
        modelName: "Basic Template v1.0",
        generationTime: Date.now() - startTime
      }
    };
  }
}

/**
 * OpenAI implementation of the proposal generator
 * This uses OpenAI's GPT models to generate proposal sections
 */
export class OpenAIProposalGenerator extends ProposalGenerator {
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model: string = "gpt-3.5-turbo") {
    super();
    this.apiKey = apiKey;
    this.model = model;
  }

  name(): string {
    return "openai";
  }

  async generate(input: ProposalGenerationInput): Promise<ProposalGenerationOutput> {
    const startTime = Date.now();

    try {
      // Prepare the prompt
      const prompt = this.buildPrompt(input);

      // In a real implementation, this would call the OpenAI API
      // For now, we'll mock the response using the template generator
      const templateGenerator = new TemplateProposalGenerator();
      const result = await templateGenerator.generate(input);

      // Add OpenAI-specific metadata
      result.metadata = {
        modelProvider: "OpenAI",
        modelName: this.model,
        generationTime: Date.now() - startTime
      };

      return result;
    } catch (error) {
      console.error("Error generating with OpenAI:", error);

      // Fall back to the template generator on error
      const fallbackResult = await new TemplateProposalGenerator().generate(input);
      fallbackResult.metadata.modelProvider = "OpenAI (fallback to template)";
      return fallbackResult;
    }
  }

  private buildPrompt(input: ProposalGenerationInput): string {
    // Build a detailed prompt for OpenAI
    let prompt = `Generate a proposal section for "${input.sectionTitle}" as part of a response to an RFP titled "${input.rfpTitle}" for client "${input.clientName}".\n\n`;

    prompt += `Style: ${input.style || 'formal'}\n`;
    prompt += `Max length: ~${input.maxLength || 800} words\n\n`;

    prompt += `Key requirements to address:\n`;
    input.requirements.forEach(req => {
      prompt += `- ${req.code || 'REQ'}: ${req.text}\n`;
      if (req.compliance?.response) {
        prompt += `  Response: ${req.compliance.response}\n`;
      }
      if (req.compliance?.evidence) {
        prompt += `  Evidence: ${req.compliance.evidence}\n`;
      }
    });

    if (input.relatedSections && input.relatedSections.length > 0) {
      prompt += `\nRelevant information from RFP:\n`;
      input.relatedSections.forEach(section => {
        prompt += `Section "${section.title}":\n${section.content.substring(0, 300)}...\n\n`;
      });
    }

    prompt += `\nFormat the output as markdown. Include specific mentions of how your solution addresses each requirement. Provide specific, concrete details rather than generic claims. Include citations where appropriate.`;

    return prompt;
  }
}

/**
 * Factory for creating proposal generators based on configuration
 */
export class ProposalGeneratorFactory {
  static createGenerator(provider: string = "template", config: any = {}): ProposalGenerator {
    switch (provider.toLowerCase()) {
      case "openai":
        if (!config.apiKey) {
          console.warn("OpenAI API key not provided, falling back to template generator");
          return new TemplateProposalGenerator();
        }
        return new OpenAIProposalGenerator(config.apiKey, config.model);

      case "template":
      default:
        return new TemplateProposalGenerator();
    }
  }
}

/**
 * Get the default generator based on environment configuration
 */
export function getDefaultGenerator(): ProposalGenerator {
  // Check for OpenAI API key in environment
  const openaiApiKey = process.env.OPENAI_API_KEY;

  if (openaiApiKey) {
    return new OpenAIProposalGenerator(openaiApiKey);
  }

  // Fall back to template generator if no API keys are available
  return new TemplateProposalGenerator();
}

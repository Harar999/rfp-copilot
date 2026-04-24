/**
 * Extract requirements from RFP document sections
 *
 * This is a placeholder implementation that looks for common requirement patterns.
 * In a real implementation, this would use more sophisticated algorithms and
 * possibly ML/AI models to identify requirements accurately.
 *
 * TODO:
 * - Implement more robust requirement detection
 * - Use NLP to identify implicit requirements
 * - Add importance/priority classification
 * - Extract metadata like deadlines, dependencies, etc.
 */
export async function extractRequirements(
  sections: { title: string; content: string; section_number?: string }[],
  documentId: string
) {
  try {
    const allRequirements = [];

    // Process each section
    for (const section of sections) {
      // Look for explicitly labeled requirements
      const explicitRequirements = extractExplicitRequirements(section);
      allRequirements.push(...explicitRequirements);

      // Look for implicit requirements (sentences that sound like requirements)
      const implicitRequirements = extractImplicitRequirements(section);
      allRequirements.push(...implicitRequirements);
    }

    return {
      success: true,
      requirements: allRequirements
    };
  } catch (error) {
    console.error('Error extracting requirements:', error);
    return {
      success: false,
      error: error.message || 'Unknown error during requirement extraction',
      requirements: []
    };
  }
}

/**
 * Extract explicitly labeled requirements from a section
 */
function extractExplicitRequirements(section: { title: string; content: string; section_number?: string }) {
  const requirements = [];
  const content = section.content;

  // Pattern 1: REQ-XXX
  const reqPattern = /REQ-\d+:?\s+([^.]+\.?)/g;
  let match;
  while ((match = reqPattern.exec(content)) !== null) {
    const requirementText = match[1].trim();
    const requirementCode = match[0].split(':')[0].trim();

    requirements.push({
      text: requirementText,
      section_id: section.section_number,
      importance: determineImportance(requirementText),
      requirement_code: requirementCode
    });
  }

  // Pattern 2: REQUIREMENT X
  const reqNumberPattern = /REQUIREMENT\s+(\d+):?\s+([^.]+\.?)/gi;
  while ((match = reqNumberPattern.exec(content)) !== null) {
    const requirementCode = `REQ-${match[1].padStart(3, '0')}`;
    const requirementText = match[2].trim();

    requirements.push({
      text: requirementText,
      section_id: section.section_number,
      importance: determineImportance(requirementText),
      requirement_code: requirementCode
    });
  }

  // Pattern 3: Bullet points with requirement language
  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.match(/^[-•*]\s+(The|Vendor|System|Solution|Provider)\s+(must|shall|should|will)/i)) {
      const requirementText = line.substring(line.indexOf(' ') + 1).trim();

      // Generate a requirement code based on the section number and position
      const requirementCode = `REQ-${section.section_number || 'XX'}-${i + 1}`;

      requirements.push({
        text: requirementText,
        section_id: section.section_number,
        importance: determineImportance(requirementText),
        requirement_code: requirementCode
      });
    }
  }

  return requirements;
}

/**
 * Extract implicit requirements (sentences that sound like requirements)
 */
function extractImplicitRequirements(section: { title: string; content: string; section_number?: string }) {
  const requirements = [];
  const content = section.content;

  // Split the content into sentences
  const sentences = content.match(/[^.!?]+[.!?]+/g) || [];

  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i].trim();

    // Look for sentences with requirement language
    if (
      sentence.includes(' must ') ||
      sentence.includes(' shall ') ||
      sentence.includes(' required to ') ||
      sentence.includes(' needs to ') ||
      sentence.includes(' should ') ||
      (sentence.includes(' will ') && isRequirementContext(sentence))
    ) {
      // Skip if it's likely part of an already extracted explicit requirement
      if (
        sentence.includes('REQ-') ||
        sentence.includes('REQUIREMENT ')
      ) {
        continue;
      }

      // Generate a requirement code
      const requirementCode = `IMPL-${section.section_number || 'XX'}-${i + 1}`;

      requirements.push({
        text: sentence,
        section_id: section.section_number,
        importance: determineImportance(sentence),
        requirement_code: requirementCode
      });
    }
  }

  return requirements;
}

/**
 * Determine if a sentence with "will" is likely a requirement
 */
function isRequirementContext(sentence: string): boolean {
  // Check for common subjects that indicate a requirement when used with "will"
  const subjects = [
    'vendor', 'provider', 'system', 'solution', 'contractor', 'application',
    'platform', 'software', 'hardware', 'interface', 'service', 'proposal'
  ];

  const lowerSentence = sentence.toLowerCase();

  for (const subject of subjects) {
    if (lowerSentence.includes(`${subject} will`)) {
      return true;
    }
  }

  return false;
}

/**
 * Determine the importance/priority of a requirement based on its text
 */
function determineImportance(text: string): string {
  const lowerText = text.toLowerCase();

  // Critical requirements
  if (
    lowerText.includes('critical') ||
    lowerText.includes('essential') ||
    lowerText.includes('must') ||
    lowerText.includes('shall') ||
    lowerText.includes('required') ||
    lowerText.includes('mandatory')
  ) {
    return 'critical';
  }

  // High importance
  if (
    lowerText.includes('high priority') ||
    lowerText.includes('important') ||
    lowerText.includes('should')
  ) {
    return 'high';
  }

  // Low importance
  if (
    lowerText.includes('low priority') ||
    lowerText.includes('nice to have') ||
    lowerText.includes('may') ||
    lowerText.includes('optional')
  ) {
    return 'low';
  }

  // Default to medium importance
  return 'medium';
}

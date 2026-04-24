import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs';
import { supabase } from '@/lib/supabase/client';
import { getProject } from '@/app/api/actions/projects';
import { createEvaluation } from '@/app/api/actions/evaluations';

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse the request body
    const body = await request.json();

    // Validate required fields
    if (!body.projectId || !body.sectionId) {
      return NextResponse.json(
        { error: 'Missing required fields: projectId or sectionId' },
        { status: 400 }
      );
    }

    // Verify access to the project
    const project = await getProject(body.projectId);
    if (!project) {
      return NextResponse.json(
        { error: 'Project not found or you do not have access' },
        { status: 403 }
      );
    }

    // Get the proposal section
    const { data: section, error: sectionError } = await supabase
      .from('proposal_sections')
      .select('*')
      .eq('id', body.sectionId)
      .eq('project_id', body.projectId) // Safety check
      .single();

    if (sectionError || !section) {
      return NextResponse.json(
        { error: 'Proposal section not found or does not belong to this project' },
        { status: 404 }
      );
    }

    // Get requirements for the project
    const { data: requirements, error: reqError } = await supabase
      .from('requirements')
      .select(`
        id,
        requirement_text,
        requirement_code,
        importance,
        category,
        compliance_matrix_rows(*)
      `)
      .eq('project_id', body.projectId);

    if (reqError || !requirements) {
      return NextResponse.json(
        { error: 'Failed to fetch requirements' },
        { status: 500 }
      );
    }

    // Score the proposal against requirements
    const result = await scoreProposal(section, requirements);

    // Save the evaluation if requested
    let savedEvaluation = null;

    if (body.saveEvaluation) {
      const evaluationResult = await createEvaluation({
        proposal_section_id: section.id,
        reviewer_id: userId,
        status: 'completed',
        score: result.overallScore,
        feedback: body.evaluationNotes || null,
        is_approved: result.overallScore >= 7, // Auto-approve if score is 7 or higher
        strengths: result.strengths,
        weaknesses: result.weaknesses,
        missing_requirements: result.missingRequirements.map(req => req.id),
        improvement_suggestions: result.improvementSuggestions,
      });

      if (evaluationResult.success) {
        savedEvaluation = evaluationResult.data;
      } else {
        console.error('Failed to save evaluation:', evaluationResult.error);
      }
    }

    // Return the results
    return NextResponse.json({
      success: true,
      result,
      savedEvaluation
    });

  } catch (error) {
    console.error('Error scoring proposal:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * Score a proposal section against requirements
 * This is a simplified implementation that could be enhanced with AI in a real application
 */
async function scoreProposal(section, requirements) {
  // Extract content from the section
  const content = section.content.toLowerCase();

  // Track metrics
  const addressedRequirements = [];
  const missingRequirements = [];
  const partiallyAddressedRequirements = [];
  const strengths = [];
  const weaknesses = [];
  const improvementSuggestions = [];

  // Helper function to check if a requirement is addressed
  const isRequirementAddressed = (requirement) => {
    // Split the requirement text into keywords
    const keywords = requirement.requirement_text
      .toLowerCase()
      .split(/\s+/)
      .filter(word => word.length > 4) // Only consider significant words
      .map(word => word.replace(/[.,;:!?()]/g, '')); // Remove punctuation

    // Count how many keywords are present in the content
    const matchedKeywords = keywords.filter(keyword => content.includes(keyword));

    // Calculate match ratio
    const matchRatio = keywords.length > 0 ? matchedKeywords.length / keywords.length : 0;

    return {
      isFullyAddressed: matchRatio > 0.7,
      isPartiallyAddressed: matchRatio >= 0.3 && matchRatio <= 0.7,
      matchRatio
    };
  };

  // Evaluate each requirement
  requirements.forEach(req => {
    const { isFullyAddressed, isPartiallyAddressed, matchRatio } = isRequirementAddressed(req);

    if (isFullyAddressed) {
      addressedRequirements.push({
        id: req.id,
        text: req.requirement_text,
        code: req.requirement_code,
        importance: req.importance,
        matchRatio
      });
    } else if (isPartiallyAddressed) {
      partiallyAddressedRequirements.push({
        id: req.id,
        text: req.requirement_text,
        code: req.requirement_code,
        importance: req.importance,
        matchRatio
      });

      // Suggest improvement for partially addressed requirements
      improvementSuggestions.push(
        `Enhance coverage of ${req.requirement_code || 'requirement'}: ${req.requirement_text}`
      );
    } else {
      // Only consider critical and high importance requirements as "missing"
      if (req.importance === 'critical' || req.importance === 'high') {
        missingRequirements.push({
          id: req.id,
          text: req.requirement_text,
          code: req.requirement_code,
          importance: req.importance
        });

        // Add to weaknesses if high importance
        weaknesses.push(`Missing critical requirement: ${req.requirement_code || ''} ${req.requirement_text}`);

        // Suggest adding missing requirements
        improvementSuggestions.push(
          `Add content addressing ${req.requirement_code || 'requirement'}: ${req.requirement_text}`
        );
      }
    }
  });

  // Identify strengths
  if (addressedRequirements.filter(r => r.importance === 'critical').length > 0) {
    strengths.push('Addresses critical requirements effectively');
  }

  if (addressedRequirements.length > requirements.length * 0.7) {
    strengths.push('Comprehensive coverage of requirements');
  }

  if (section.content.length > 1000) {
    strengths.push('Provides detailed information');
  }

  // Identify additional weaknesses
  if (missingRequirements.length > requirements.length * 0.3) {
    weaknesses.push('Missing a significant number of requirements');
  }

  if (section.content.length < 500) {
    weaknesses.push('Content may be too brief to fully address requirements');
  }

  // Calculate overall score (scale of 1-10)
  const totalRequirements = requirements.length;
  const fullyAddressedWeight = 1.0;
  const partiallyAddressedWeight = 0.5;

  const effectivelyAddressed =
    (addressedRequirements.length * fullyAddressedWeight) +
    (partiallyAddressedRequirements.length * partiallyAddressedWeight);

  let overallScore = Math.round((effectivelyAddressed / totalRequirements) * 10);

  // Adjust score based on critical requirements
  const criticalRequirements = requirements.filter(r => r.importance === 'critical');
  const addressedCritical = addressedRequirements.filter(r => r.importance === 'critical');

  if (criticalRequirements.length > 0) {
    const criticalCoverage = addressedCritical.length / criticalRequirements.length;

    // Penalize for missing critical requirements
    if (criticalCoverage < 0.5) {
      overallScore = Math.max(1, overallScore - 3);
    } else if (criticalCoverage < 0.8) {
      overallScore = Math.max(1, overallScore - 1);
    }
  }

  // Ensure score is between 1 and 10
  overallScore = Math.max(1, Math.min(10, overallScore));

  return {
    overallScore,
    addressedRequirements,
    partiallyAddressedRequirements,
    missingRequirements,
    strengths,
    weaknesses,
    improvementSuggestions,
    requirementsCoverage: {
      total: totalRequirements,
      addressed: addressedRequirements.length,
      partiallyAddressed: partiallyAddressedRequirements.length,
      missing: missingRequirements.length,
      percentage: Math.round((effectivelyAddressed / totalRequirements) * 100)
    }
  };
}

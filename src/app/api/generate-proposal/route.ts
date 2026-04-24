import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs';
import { getDefaultGenerator, ProposalGenerationInput } from '@/lib/ai/proposal-generator';
import { supabase } from '@/lib/supabase/client';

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
    if (!body.projectId || !body.rfpId || !body.sectionTitle) {
      return NextResponse.json(
        { error: 'Missing required fields: projectId, rfpId, or sectionTitle' },
        { status: 400 }
      );
    }

    // Verify access to the project
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('*')
      .eq('id', body.projectId)
      .single();

    if (projectError || !project) {
      return NextResponse.json(
        { error: 'Project not found or you do not have access' },
        { status: 403 }
      );
    }

    // Verify RFP belongs to the project
    const { data: rfp, error: rfpError } = await supabase
      .from('rfp_documents')
      .select('*')
      .eq('id', body.rfpId)
      .eq('project_id', body.projectId)
      .single();

    if (rfpError || !rfp) {
      return NextResponse.json(
        { error: 'RFP not found or does not belong to this project' },
        { status: 403 }
      );
    }

    // Get requirements and compliance data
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

    if (reqError) {
      console.error('Error fetching requirements:', reqError);
      return NextResponse.json(
        { error: 'Failed to fetch requirements data' },
        { status: 500 }
      );
    }

    // Get relevant document sections if available
    const { data: sections, error: sectionsError } = await supabase
      .from('rfp_sections')
      .select('*')
      .eq('rfp_document_id', body.rfpId);

    if (sectionsError) {
      console.error('Error fetching document sections:', sectionsError);
      // Continue without document sections
    }

    // Prepare the input for the proposal generator
    const generationInput: ProposalGenerationInput = {
      projectName: project.name,
      clientName: project.client_name,
      rfpTitle: rfp.name,
      sectionTitle: body.sectionTitle,
      sectionDescription: body.sectionDescription,

      // Transform requirements data
      requirements: requirements.map(req => ({
        id: req.id,
        text: req.requirement_text,
        code: req.requirement_code,
        importance: req.importance,
        category: req.category,
        compliance: req.compliance_matrix_rows?.[0] ? {
          status: req.compliance_matrix_rows[0].compliance_status,
          response: req.compliance_matrix_rows[0].response_text,
          evidence: req.compliance_matrix_rows[0].evidence_text,
        } : undefined
      })),

      // Add relevant document sections if available
      relatedSections: sections ? sections.map(section => ({
        title: section.title,
        content: section.content
      })) : [],

      // Use provided style or default to formal
      style: (body.style || 'formal') as any,
      maxLength: body.maxLength || 1000
    };

    // Generate the proposal section
    const generator = getDefaultGenerator();
    const result = await generator.generate(generationInput);

    // Save to database if requested
    let savedSection = null;

    if (body.saveToDatabase) {
      // Check if we need to update an existing section or create a new one
      if (body.existingSectionId) {
        // Update existing section
        const { data: updated, error: updateError } = await supabase
          .from('proposal_sections')
          .update({
            title: body.sectionTitle,
            content: result.content,
            updated_at: new Date().toISOString()
          })
          .eq('id', body.existingSectionId)
          .eq('project_id', body.projectId) // Safety check
          .select()
          .single();

        if (updateError) {
          console.error('Error updating proposal section:', updateError);
          // Continue without saving
        } else {
          savedSection = updated;
        }
      } else {
        // Create new section
        const { data: created, error: createError } = await supabase
          .from('proposal_sections')
          .insert({
            project_id: body.projectId,
            title: body.sectionTitle,
            content: result.content,
            status: 'draft',
            version: 1,
            author_id: userId,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (createError) {
          console.error('Error creating proposal section:', createError);
          // Continue without saving
        } else {
          savedSection = created;
        }
      }
    }

    // Return the generated content
    return NextResponse.json({
      success: true,
      generatedSection: {
        content: result.content,
        citations: result.citations,
      },
      metadata: result.metadata,
      savedSection
    });

  } catch (error) {
    console.error('Error generating proposal section:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

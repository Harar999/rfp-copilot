/**
 * Document Export Utilities
 * Provides functions to export proposal sections to PDF and DOCX formats
 */

import { saveAs } from 'file-saver';
import { jsPDF } from 'jspdf';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, BorderStyle, WidthType, AlignmentType } from 'docx';
import { marked } from 'marked';
import { createProcessArtifact } from '@/app/api/actions/process-artifacts';

// Define the export formats
export type ExportFormat = 'pdf' | 'docx' | 'markdown';

// Section data for export
export interface SectionData {
  id: string;
  title: string;
  content: string;
  status?: string;
  version?: number;
  author?: string;
  createdAt?: string;
}

// Project data for export
export interface ProjectData {
  id: string;
  name: string;
  clientName: string;
  description?: string;
}

/**
 * Export proposal sections to the specified format
 * @param format The format to export to (pdf, docx, markdown)
 * @param projectData Project information
 * @param sections Proposal sections to include in the export
 * @param options Additional export options
 * @returns A Promise that resolves when the export is complete
 */
export async function exportProposal(
  format: ExportFormat,
  projectData: ProjectData,
  sections: SectionData[],
  options?: {
    includeMetadata?: boolean;
    includeTableOfContents?: boolean;
    filename?: string;
  }
): Promise<boolean> {
  try {
    // Set default options
    const exportOptions = {
      includeMetadata: true,
      includeTableOfContents: true,
      filename: `${projectData.name} - Proposal`,
      ...options
    };

    // Create an initial process artifact for tracking the export
    await createProcessArtifact({
      project_id: projectData.id,
      artifact_type: 'export',
      parent_entity_id: projectData.id,
      parent_entity_type: 'project',
      name: `Export Started: ${format.toUpperCase()}`,
      description: `Started exporting ${sections.length} sections to ${format.toUpperCase()} format`,
      status: 'processing',
      metadata: {
        project_id: projectData.id,
        format,
        sections_count: sections.length,
        filename: exportOptions.filename,
        export_started: new Date().toISOString()
      }
    });

    // Handle different export formats
    let result = false;
    switch (format) {
      case 'pdf':
        result = await exportToPdf(projectData, sections, exportOptions);
        break;
      case 'docx':
        result = await exportToDocx(projectData, sections, exportOptions);
        break;
      case 'markdown':
        result = await exportToMarkdown(projectData, sections, exportOptions);
        break;
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }

    // Create a completion artifact if export was successful
    if (result) {
      await createProcessArtifact({
        project_id: projectData.id,
        artifact_type: 'export',
        parent_entity_id: projectData.id,
        parent_entity_type: 'project',
        name: `Export Completed: ${format.toUpperCase()}`,
        description: `Successfully exported ${sections.length} sections to ${format.toUpperCase()} format`,
        status: 'completed',
        metadata: {
          project_id: projectData.id,
          format,
          sections_count: sections.length,
          filename: exportOptions.filename,
          export_completed: new Date().toISOString()
        }
      });
    }

    return result;
  } catch (error) {
    console.error('Error exporting proposal:', error);

    // Create a failure artifact
    await createProcessArtifact({
      project_id: projectData.id,
      artifact_type: 'export',
      parent_entity_id: projectData.id,
      parent_entity_type: 'project',
      name: `Export Failed: ${format.toUpperCase()}`,
      description: `Failed to export to ${format.toUpperCase()} format: ${(error as Error).message}`,
      status: 'failed',
      metadata: {
        project_id: projectData.id,
        format,
        sections_count: sections.length,
        error_message: (error as Error).message,
        export_failed: new Date().toISOString()
      }
    });

    throw error;
  }
}

/**
 * Export proposal to PDF format using jsPDF
 */
async function exportToPdf(
  projectData: ProjectData,
  sections: SectionData[],
  options: any
): Promise<boolean> {
  try {
    // Create a new PDF document
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Set up variables for pagination
    let currentPage = 1;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    let yPosition = margin;

    // Add header with project information
    doc.setFontSize(18);
    doc.text(projectData.name, margin, yPosition);
    yPosition += 10;

    doc.setFontSize(12);
    doc.text(`Client: ${projectData.clientName}`, margin, yPosition);
    yPosition += 6;

    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, margin, yPosition);
    yPosition += 10;

    // Add a horizontal line
    doc.setLineWidth(0.5);
    doc.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 10;

    // Add table of contents if requested
    if (options.includeTableOfContents && sections.length > 1) {
      doc.setFontSize(14);
      doc.text("Table of Contents", margin, yPosition);
      yPosition += 10;

      // Add each section to the TOC
      doc.setFontSize(10);
      sections.forEach((section, index) => {
        const sectionTitle = `${index + 1}. ${section.title}`;
        doc.text(sectionTitle, margin, yPosition);
        yPosition += 6;

        // Check if we need a new page
        if (yPosition > pageHeight - margin) {
          doc.addPage();
          yPosition = margin;
          currentPage++;
        }
      });

      yPosition += 10;
    }

    // Process each section
    sections.forEach((section, index) => {
      // Add page break before section (except the first one after TOC)
      if (index > 0 || (options.includeTableOfContents && yPosition > pageHeight / 2)) {
        doc.addPage();
        yPosition = margin;
        currentPage++;
      }

      // Add section title
      doc.setFontSize(16);
      doc.text(section.title, margin, yPosition);
      yPosition += 10;

      // Convert markdown to plain text for PDF
      // Simple approach - in a real app you'd use a more sophisticated markdown-to-pdf converter
      const lines = section.content.split('\n');
      doc.setFontSize(11);

      lines.forEach(line => {
        const formattedLine = line.trim();
        if (!formattedLine) {
          yPosition += 4; // Empty line
          return;
        }

        // Handle heading levels
        if (formattedLine.startsWith('# ')) {
          doc.setFontSize(14);
          doc.text(formattedLine.substring(2), margin, yPosition);
          doc.setFontSize(11);
          yPosition += 8;
        } else if (formattedLine.startsWith('## ')) {
          doc.setFontSize(13);
          doc.text(formattedLine.substring(3), margin, yPosition);
          doc.setFontSize(11);
          yPosition += 7;
        } else if (formattedLine.startsWith('- ')) {
          // Handle bullet points
          doc.text('• ' + formattedLine.substring(2), margin + 5, yPosition);
          yPosition += 6;
        } else {
          // Regular text
          // Handle text that might be too long for one line
          const textLines = doc.splitTextToSize(formattedLine, pageWidth - (2 * margin));
          textLines.forEach((textLine: string) => {
            // Check if we need a new page
            if (yPosition > pageHeight - margin) {
              doc.addPage();
              yPosition = margin;
              currentPage++;
            }

            doc.text(textLine, margin, yPosition);
            yPosition += 6;
          });
        }

        // Check if we need a new page
        if (yPosition > pageHeight - margin) {
          doc.addPage();
          yPosition = margin;
          currentPage++;
        }
      });

      // Add metadata if requested
      if (options.includeMetadata) {
        yPosition += 6;
        doc.setFontSize(9);
        doc.setTextColor(100, 100, 100);

        if (section.author) {
          doc.text(`Author: ${section.author}`, margin, yPosition);
          yPosition += 4;
        }

        if (section.version) {
          doc.text(`Version: ${section.version}`, margin, yPosition);
          yPosition += 4;
        }

        if (section.status) {
          doc.text(`Status: ${section.status}`, margin, yPosition);
          yPosition += 4;
        }

        // Reset text color
        doc.setTextColor(0, 0, 0);
      }
    });

    // Add page numbers to all pages
    for (let i = 1; i <= currentPage; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.text(`Page ${i} of ${currentPage}`, pageWidth - margin, pageHeight - 10);
    }

    // Save the file
    doc.save(`${options.filename}.pdf`);
    return true;
  } catch (error) {
    console.error('Error exporting to PDF:', error);
    throw error;
  }
}

/**
 * Export proposal to DOCX format
 */
async function exportToDocx(
  projectData: ProjectData,
  sections: SectionData[],
  options: any
): Promise<boolean> {
  try {
    // Create a new document
    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          // Title
          new Paragraph({
            text: projectData.name,
            heading: HeadingLevel.TITLE,
            spacing: { after: 200 }
          }),

          // Client information
          new Paragraph({
            children: [
              new TextRun({ text: "Client: ", bold: true }),
              new TextRun(projectData.clientName)
            ],
            spacing: { after: 100 }
          }),

          // Generation date
          new Paragraph({
            children: [
              new TextRun({ text: "Generated on: ", bold: true }),
              new TextRun(new Date().toLocaleDateString())
            ],
            spacing: { after: 300 }
          }),

          // Table of contents if requested
          ...(options.includeTableOfContents && sections.length > 1
            ? [
                new Paragraph({
                  text: "Table of Contents",
                  heading: HeadingLevel.HEADING_1,
                  spacing: { after: 200 }
                }),
                ...buildTableOfContents(sections),
                new Paragraph({ text: "", spacing: { after: 300 } })
              ]
            : []),

          // Section content
          ...sections.flatMap((section, index) => [
            // Section title with page break (except first section)
            new Paragraph({
              text: section.title,
              heading: HeadingLevel.HEADING_1,
              pageBreakBefore: index > 0,
              spacing: { after: 200 }
            }),

            // Section content - convert markdown to paragraphs
            ...convertMarkdownToParagraphs(section.content),

            // Metadata if requested
            ...(options.includeMetadata
              ? [
                  new Paragraph({ text: "", spacing: { after: 100 } }),
                  new Paragraph({
                    children: [
                      ...(section.author ? [
                        new TextRun({ text: "Author: ", bold: true }),
                        new TextRun(section.author),
                        new TextRun(" | ")
                      ] : []),
                      ...(section.version ? [
                        new TextRun({ text: "Version: ", bold: true }),
                        new TextRun(section.version.toString()),
                        new TextRun(" | ")
                      ] : []),
                      ...(section.status ? [
                        new TextRun({ text: "Status: ", bold: true }),
                        new TextRun(section.status)
                      ] : [])
                    ],
                    spacing: { after: 200 }
                  })
                ]
              : [])
          ])
        ]
      }]
    });

    // Generate document buffer
    const buffer = await Packer.toBuffer(doc);

    // Create blob and save
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });

    saveAs(blob, `${options.filename}.docx`);
    return true;
  } catch (error) {
    console.error('Error exporting to DOCX:', error);
    throw error;
  }
}

/**
 * Helper function to build table of contents for DOCX
 */
function buildTableOfContents(sections: SectionData[]) {
  const tableRows = sections.map((section, index) => {
    return new TableRow({
      children: [
        new TableCell({
          width: { size: 10, type: WidthType.PERCENTAGE },
          children: [new Paragraph(`${index + 1}.`)]
        }),
        new TableCell({
          width: { size: 90, type: WidthType.PERCENTAGE },
          children: [new Paragraph(section.title)]
        })
      ]
    });
  });

  return [
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        // Header row
        new TableRow({
          tableHeader: true,
          children: [
            new TableCell({
              width: { size: 10, type: WidthType.PERCENTAGE },
              children: [new Paragraph({ text: "#", bold: true })]
            }),
            new TableCell({
              width: { size: 90, type: WidthType.PERCENTAGE },
              children: [new Paragraph({ text: "Section", bold: true })]
            })
          ]
        }),
        // Content rows
        ...tableRows
      ]
    })
  ];
}

/**
 * Helper function to convert markdown content to DOCX paragraphs
 */
function convertMarkdownToParagraphs(markdown: string) {
  const lines = markdown.split('\n');
  const paragraphs = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (!line) {
      // Empty line
      paragraphs.push(new Paragraph(""));
      continue;
    }

    // Handle headings
    if (line.startsWith('# ')) {
      paragraphs.push(new Paragraph({
        text: line.substring(2),
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 200, after: 100 }
      }));
    } else if (line.startsWith('## ')) {
      paragraphs.push(new Paragraph({
        text: line.substring(3),
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 160, after: 80 }
      }));
    } else if (line.startsWith('### ')) {
      paragraphs.push(new Paragraph({
        text: line.substring(4),
        heading: HeadingLevel.HEADING_3,
        spacing: { before: 140, after: 60 }
      }));
    }
    // Handle bullet points
    else if (line.startsWith('- ')) {
      paragraphs.push(new Paragraph({
        text: line.substring(2),
        bullet: { level: 0 },
        spacing: { before: 80, after: 80 }
      }));
    }
    // Handle bold and italic formatting (simple approach)
    else {
      // This is a simplified approach - a full implementation would parse markdown properly
      paragraphs.push(new Paragraph(line));
    }
  }

  return paragraphs;
}

/**
 * Export proposal to Markdown format
 */
async function exportToMarkdown(
  projectData: ProjectData,
  sections: SectionData[],
  options: any
): Promise<boolean> {
  try {
    const content = generateMarkdownContent(projectData, sections, options);

    // Convert the content to a Blob
    const blob = new Blob([content], { type: 'text/markdown' });

    // Save the file
    saveAs(blob, `${options.filename}.md`);

    return true;
  } catch (error) {
    console.error('Error exporting to Markdown:', error);
    throw error;
  }
}

/**
 * Generate markdown content for the proposal
 */
function generateMarkdownContent(
  projectData: ProjectData,
  sections: SectionData[],
  options: any
): string {
  let content = '';

  // Add title and metadata
  content += `# ${projectData.name}\n\n`;
  content += `**Client:** ${projectData.clientName}\n\n`;

  if (projectData.description) {
    content += `${projectData.description}\n\n`;
  }

  content += `*Generated on ${new Date().toLocaleDateString()}*\n\n`;

  // Add table of contents if requested
  if (options.includeTableOfContents) {
    content += `## Table of Contents\n\n`;

    sections.forEach((section, index) => {
      content += `${index + 1}. [${section.title}](#${section.title.toLowerCase().replace(/\s+/g, '-')})\n`;
    });

    content += `\n`;
  }

  // Add each section
  sections.forEach((section) => {
    content += `## ${section.title}\n\n`;
    content += `${section.content}\n\n`;

    // Add metadata if requested
    if (options.includeMetadata) {
      content += `---\n`;
      if (section.author) {
        content += `Author: ${section.author}\n`;
      }
      if (section.version) {
        content += `Version: ${section.version}\n`;
      }
      if (section.status) {
        content += `Status: ${section.status}\n`;
      }
      if (section.createdAt) {
        content += `Created: ${new Date(section.createdAt).toLocaleDateString()}\n`;
      }
      content += `---\n\n`;
    }
  });

  return content;
}

/**
 * Export a single proposal section
 */
export async function exportProposalSection(
  format: ExportFormat,
  projectData: ProjectData,
  section: SectionData,
  options?: {
    includeMetadata?: boolean;
    filename?: string;
  }
): Promise<boolean> {
  try {
    // Create an initial process artifact for tracking the section export
    await createProcessArtifact({
      project_id: projectData.id,
      artifact_type: 'export',
      parent_entity_id: section.id,
      parent_entity_type: 'proposal_section',
      name: `Section Export Started: ${format.toUpperCase()}`,
      description: `Started exporting section "${section.title}" to ${format.toUpperCase()} format`,
      status: 'processing',
      metadata: {
        project_id: projectData.id,
        section_id: section.id,
        section_title: section.title,
        format,
        filename: options?.filename,
        export_started: new Date().toISOString()
      }
    });

    // Call the main export function
    const result = await exportProposal(
      format,
      projectData,
      [section],
      {
        includeTableOfContents: false,
        ...options
      }
    );

    // Create a completion artifact
    if (result) {
      await createProcessArtifact({
        project_id: projectData.id,
        artifact_type: 'export',
        parent_entity_id: section.id,
        parent_entity_type: 'proposal_section',
        name: `Section Export Completed: ${format.toUpperCase()}`,
        description: `Successfully exported section "${section.title}" to ${format.toUpperCase()} format`,
        status: 'completed',
        metadata: {
          project_id: projectData.id,
          section_id: section.id,
          section_title: section.title,
          format,
          filename: options?.filename,
          export_completed: new Date().toISOString()
        }
      });
    }

    return result;
  } catch (error) {
    // Create a failure artifact
    await createProcessArtifact({
      project_id: projectData.id,
      artifact_type: 'export',
      parent_entity_id: section.id,
      parent_entity_type: 'proposal_section',
      name: `Section Export Failed: ${format.toUpperCase()}`,
      description: `Failed to export section "${section.title}" to ${format.toUpperCase()} format: ${(error as Error).message}`,
      status: 'failed',
      metadata: {
        project_id: projectData.id,
        section_id: section.id,
        section_title: section.title,
        format,
        error_message: (error as Error).message,
        export_failed: new Date().toISOString()
      }
    });

    throw error;
  }
}

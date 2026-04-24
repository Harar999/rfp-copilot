'use client';

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { Loader2, FileCheck, ThumbsUp, ThumbsDown, AlertTriangle } from "lucide-react";
import { createEvaluation } from "@/app/api/actions/evaluations";

interface EvaluationFormProps {
  projectId: string;
  sectionId: string;
  sectionTitle: string;
  onEvaluationComplete?: (evaluationId: string) => void;
}

export function EvaluationForm({
  projectId,
  sectionId,
  sectionTitle,
  onEvaluationComplete
}: EvaluationFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState<any>(null);
  const [evaluationNotes, setEvaluationNotes] = useState('');

  const handleRunEvaluation = async () => {
    setIsEvaluating(true);

    try {
      const response = await fetch('/api/score-proposal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          projectId,
          sectionId
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to evaluate proposal');
      }

      const data = await response.json();
      setEvaluationResult(data.result);

      toast({
        title: "Evaluation complete",
        description: `Scored ${data.result.overallScore}/10`,
      });
    } catch (error) {
      console.error("Error evaluating proposal:", error);
      toast({
        title: "Evaluation failed",
        description: error.message || "Failed to evaluate proposal",
        variant: "destructive"
      });
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleSaveEvaluation = async () => {
    if (!evaluationResult) return;

    setIsSubmitting(true);

    try {
      const result = await createEvaluation({
        proposal_section_id: sectionId,
        reviewer_id: '', // Will be set in the server action
        status: 'completed',
        score: evaluationResult.overallScore,
        feedback: evaluationNotes,
        is_approved: evaluationResult.overallScore >= 7,
        strengths: evaluationResult.strengths,
        weaknesses: evaluationResult.weaknesses,
        missing_requirements: evaluationResult.missingRequirements.map(req => req.id),
        improvement_suggestions: evaluationResult.improvementSuggestions
      });

      if (result.success) {
        toast({
          title: "Evaluation saved",
          description: "Your evaluation has been saved successfully",
        });

        if (onEvaluationComplete) {
          onEvaluationComplete(result.data.id);
        }

        // Refresh the page to show the saved evaluation
        router.refresh();
      } else {
        throw new Error(result.error?.message || "Failed to save evaluation");
      }
    } catch (error) {
      console.error("Error saving evaluation:", error);
      toast({
        title: "Save failed",
        description: error.message || "Failed to save evaluation",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 8) return "text-green-600";
    if (score >= 6) return "text-amber-600";
    return "text-red-600";
  };

  const getScoreLabel = (score) => {
    if (score >= 9) return "Excellent";
    if (score >= 8) return "Very Good";
    if (score >= 7) return "Good";
    if (score >= 6) return "Satisfactory";
    if (score >= 5) return "Needs Improvement";
    return "Poor";
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Evaluate Section: {sectionTitle}</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Score this proposal section against project requirements
        </p>
      </div>

      {!evaluationResult ? (
        <div className="space-y-4">
          <p className="text-sm">
            Run an automated evaluation to assess how well this section addresses the project requirements.
            The evaluation will identify strengths, weaknesses, and missing requirements.
          </p>

          <Button
            onClick={handleRunEvaluation}
            disabled={isEvaluating}
            className="w-full"
          >
            {isEvaluating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Evaluating...
              </>
            ) : (
              <>
                <FileCheck className="mr-2 h-4 w-4" />
                Run Evaluation
              </>
            )}
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Overall Score */}
          <div className="flex items-center justify-center flex-col">
            <div className={`text-4xl font-bold ${getScoreColor(evaluationResult.overallScore)}`}>
              {evaluationResult.overallScore}/10
            </div>
            <div className="text-sm font-medium mt-1">
              {getScoreLabel(evaluationResult.overallScore)}
            </div>
          </div>

          {/* Requirements Coverage */}
          <div className="border rounded-lg p-4 bg-muted/20">
            <h4 className="font-medium mb-2">Requirements Coverage</h4>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm">Overall Coverage</span>
                  <span className="text-sm font-medium">{evaluationResult.requirementsCoverage.percentage}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      evaluationResult.requirementsCoverage.percentage >= 70 ? 'bg-green-500' :
                      evaluationResult.requirementsCoverage.percentage >= 40 ? 'bg-amber-500' :
                      'bg-red-500'
                    }`}
                    style={{ width: `${evaluationResult.requirementsCoverage.percentage}%` }}
                  ></div>
                </div>
              </div>

              <div className="grid grid-cols-3 text-center text-sm">
                <div>
                  <div className="font-medium text-green-600">{evaluationResult.requirementsCoverage.addressed}</div>
                  <div className="text-xs text-muted-foreground">Addressed</div>
                </div>
                <div>
                  <div className="font-medium text-amber-600">{evaluationResult.requirementsCoverage.partiallyAddressed}</div>
                  <div className="text-xs text-muted-foreground">Partial</div>
                </div>
                <div>
                  <div className="font-medium text-red-600">{evaluationResult.requirementsCoverage.missing}</div>
                  <div className="text-xs text-muted-foreground">Missing</div>
                </div>
              </div>
            </div>
          </div>

          {/* Strengths and Weaknesses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Strengths */}
            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <ThumbsUp className="h-4 w-4 text-green-500" />
                <h4 className="font-medium">Strengths</h4>
              </div>

              {evaluationResult.strengths.length === 0 ? (
                <p className="text-sm text-muted-foreground">No strengths identified</p>
              ) : (
                <ul className="space-y-1 text-sm list-disc pl-5">
                  {evaluationResult.strengths.map((strength, index) => (
                    <li key={index}>{strength}</li>
                  ))}
                </ul>
              )}
            </div>

            {/* Weaknesses */}
            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <ThumbsDown className="h-4 w-4 text-red-500" />
                <h4 className="font-medium">Weaknesses</h4>
              </div>

              {evaluationResult.weaknesses.length === 0 ? (
                <p className="text-sm text-muted-foreground">No weaknesses identified</p>
              ) : (
                <ul className="space-y-1 text-sm list-disc pl-5">
                  {evaluationResult.weaknesses.map((weakness, index) => (
                    <li key={index}>{weakness}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Missing Requirements */}
          {evaluationResult.missingRequirements.length > 0 && (
            <div className="border rounded-lg p-4 bg-red-50">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                <h4 className="font-medium">Critical Missing Requirements</h4>
              </div>

              <ul className="space-y-2 text-sm">
                {evaluationResult.missingRequirements.map((req, index) => (
                  <li key={index} className="border-b pb-2 last:border-0 last:pb-0">
                    <div className="font-medium">{req.code || `Requirement ${index + 1}`}</div>
                    <div>{req.text}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Importance: <span className="font-medium capitalize">{req.importance}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Improvement Suggestions */}
          {evaluationResult.improvementSuggestions.length > 0 && (
            <div className="border rounded-lg p-4">
              <h4 className="font-medium mb-3">Suggested Improvements</h4>

              <ul className="space-y-1 text-sm list-disc pl-5">
                {evaluationResult.improvementSuggestions.map((suggestion, index) => (
                  <li key={index}>{suggestion}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Evaluation Notes */}
          <div>
            <label htmlFor="evaluation-notes" className="block text-sm font-medium mb-1">
              Evaluation Notes
            </label>
            <Textarea
              id="evaluation-notes"
              placeholder="Add your own notes about this evaluation..."
              rows={3}
              value={evaluationNotes}
              onChange={(e) => setEvaluationNotes(e.target.value)}
            />
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button
              onClick={handleSaveEvaluation}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  Save Evaluation
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

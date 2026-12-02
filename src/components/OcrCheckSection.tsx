import React, { useState } from 'react';
import { CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { OCR_CHECK_QUESTIONS } from '../data/pcrData';

export const OcrCheckSection: React.FC = () => {
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const answeredCount = Object.keys(answers).length;
  const correctCount = OCR_CHECK_QUESTIONS.reduce((acc, q) => {
    return acc + (answers[q.id] === q.correctIndex ? 1 : 0);
  }, 0);

  const handleSelect = (questionId: string, optionIdx: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleResetQuiz = () => {
    setAnswers({});
  };

  return (
    <section id="ocr-check" className="scroll-mt-20 pt-10 border-t border-slate-200">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1.5">
            OCR A Mark Scheme Alignment · Module 6.1.3 Checkpoint
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Test Your Understanding
          </h2>
        </div>

        <div className="flex items-center gap-4 text-sm text-slate-600 tabular-nums">
          <span>
            Answered:{' '}
            <strong className="font-mono text-slate-900">
              {answeredCount}/{OCR_CHECK_QUESTIONS.length}
            </strong>
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            Correct:{' '}
            <strong className="font-mono text-[#059669]">{correctCount}</strong>
          </span>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={handleResetQuiz}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {OCR_CHECK_QUESTIONS.map((q, qIdx) => {
          const picked = answers[q.id];
          const hasAnswered = picked !== undefined;
          const isCorrect = picked === q.correctIndex;

          return (
            <article
              key={q.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="text-xs font-medium text-slate-500 mb-1.5">
                  Question {qIdx + 1} · {q.topic}
                </div>
                <h3 className="text-sm font-semibold text-slate-900 leading-snug mb-3.5">
                  {q.question}
                </h3>

                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = picked === optIdx;
                    const isRightOption = optIdx === q.correctIndex;

                    let buttonStyle =
                      'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300';

                    if (hasAnswered) {
                      if (isRightOption) {
                        buttonStyle =
                          'bg-emerald-50 border-emerald-300 text-emerald-950 font-medium';
                      } else if (isPicked) {
                        buttonStyle =
                          'bg-red-50 border-red-300 text-red-950 font-medium';
                      } else {
                        buttonStyle = 'bg-white border-slate-200 text-slate-400';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => handleSelect(q.id, optIdx)}
                        className={`w-full text-left px-3.5 py-2.5 text-xs leading-relaxed rounded-lg border transition-colors flex items-start gap-2.5 ${buttonStyle}`}
                      >
                        <span className="font-mono font-semibold shrink-0 mt-0.5">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span className="flex-1">{opt}</span>
                        {hasAnswered && isRightOption && (
                          <CheckCircle2
                            className="w-4 h-4 text-[#059669] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                        {hasAnswered && isPicked && !isRightOption && (
                          <XCircle
                            className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {hasAnswered && (
                <div
                  className={`p-3 rounded-lg border text-xs leading-relaxed ${
                    isCorrect
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  {q.markSchemeExplanation}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};

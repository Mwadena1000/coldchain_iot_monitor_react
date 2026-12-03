/**
 * Unit & Integration Test Suite Runner Modal
 * Interactive execution of the 12 core tests specified in Section 17.
 */

import React, { useState, useEffect } from 'react';
import { CheckCircle2, XCircle, Play, X, ShieldCheck, RefreshCw, AlertTriangle } from 'lucide-react';
import { TestRunnerService, TestResult } from '../../services/testRunnerService';

interface TestRunnerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TestRunnerModal: React.FC<TestRunnerModalProps> = ({ isOpen, onClose }) => {
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [results, setResults] = useState<TestResult[]>([]);
  const [allPassed, setAllPassed] = useState<boolean>(false);
  const [totalDurationMs, setTotalDurationMs] = useState<number>(0);

  const executeTests = async () => {
    setIsRunning(true);
    // Tiny delay for smooth UI transition
    setTimeout(async () => {
      const outcome = await TestRunnerService.runAllTests();
      setResults(outcome.results);
      setAllPassed(outcome.allPassed);
      setTotalDurationMs(outcome.totalDurationMs);
      setIsRunning(false);
    }, 150);
  };

  useEffect(() => {
    if (isOpen && results.length === 0) {
      executeTests();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const passedCount = results.filter(r => r.passed).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-3 md:p-6">
      <div className="w-full max-w-3xl max-h-[90vh] bg-white rounded-xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-white text-slate-900 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400 border border-emerald-500/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-base leading-tight">System Verification & Unit Test Suite</h3>
              <p className="text-xs text-slate-500">Automated verification of Section 17 core specifications</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Results Banner */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3">
            {allPassed ? (
              <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>All {results.length} Unit Tests Passed</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-amber-700 font-semibold text-sm">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <span>{passedCount}/{results.length} Tests Passing</span>
              </div>
            )}
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs font-mono text-slate-500 tabular-nums">Completed in {totalDurationMs} ms</span>
          </div>

          <button
            onClick={executeTests}
            disabled={isRunning}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
            <span>{isRunning ? 'Running...' : 'Re-run Tests'}</span>
          </button>
        </div>

        {/* Test List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {results.map((test) => (
            <div
              key={test.id}
              className={`p-4 rounded-lg border transition-all ${
                test.passed 
                  ? 'bg-slate-50/70 border-slate-200 hover:border-slate-300' 
                  : 'bg-red-50/50 border-red-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  {test.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">
                      {test.id}. {test.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">{test.description}</p>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-slate-400 shrink-0 tabular-nums">
                  {test.executionTimeMs} ms
                </span>
              </div>

              {/* Assertions */}
              <div className="mt-3 pt-2.5 border-t border-slate-200/60 font-mono text-[11px] space-y-1">
                {test.assertions.map((assertion, idx) => {
                  const isPass = assertion.includes('[PASS]');
                  return (
                    <div 
                      key={idx}
                      className={`flex items-center justify-between text-xs px-2 py-0.5 rounded ${
                        isPass ? 'text-slate-700 bg-slate-100/60' : 'text-red-700 bg-red-100/60'
                      }`}
                    >
                      <span>{assertion.replace(' [PASS]', '').replace(' [FAIL]', '')}</span>
                      <span className={`font-bold ml-2 ${isPass ? 'text-emerald-600' : 'text-red-600'}`}>
                        {isPass ? 'PASS' : 'FAIL'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500 shrink-0">
          <span>100% Deterministic Unit Test Verification Suite</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 text-white rounded-md text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            Close Suite
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Shield, Clock, Camera, GalleryVerticalEnd, BarChart3, CheckCircle2, ArrowRight, ArrowLeft, X } from 'lucide-react';
import { playClickSound, playSuccessSound } from '../lib/audio';

interface OnboardingTourProps {
  isOpen: boolean;
  onComplete: () => void;
}

const TOUR_STEPS = [
  {
    title: 'Welcome to ShiftGuard',
    description: 'Your professional companion for shift scheduling, guard patrol tracking, evidence capture, and real-time security industry intelligence.',
    icon: Shield,
    color: 'bg-amber-100 text-amber-700 border-amber-300'
  },
  {
    title: '1. Shifts Management',
    description: 'Create and track your security shifts, calculate hours, record overtime, and monitor estimated earnings easily.',
    icon: Clock,
    color: 'bg-blue-100 text-blue-700 border-blue-300'
  },
  {
    title: '2. Patrol Time & Clock Points',
    description: 'Execute timed checkpoint rounds, trigger loud panic/patrol alarms, and mark checkpoint successes or missed rounds.',
    icon: CheckCircle2,
    color: 'bg-emerald-100 text-emerald-700 border-emerald-300'
  },
  {
    title: '3. Evidence Capture & Gallery',
    description: 'Securely snap incident photos with GPS stamp overlay, upload official security documents, and review your audit gallery.',
    icon: Camera,
    color: 'bg-purple-100 text-purple-700 border-purple-300'
  },
  {
    title: '4. Security Industry Intelligence',
    description: 'Access live regional security news feeds, regulatory updates (PSIRA, SIA, OSHA), and salary intelligence reports.',
    icon: BarChart3,
    color: 'bg-indigo-100 text-indigo-700 border-indigo-300'
  }
];

export function OnboardingTour({ isOpen, onComplete }: OnboardingTourProps) {
  const [currentStep, setCurrentStep] = useState(0);

  if (!isOpen) return null;

  const step = TOUR_STEPS[currentStep];
  const StepIcon = step.icon;

  const handleNext = () => {
    playClickSound();
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      playSuccessSound();
      localStorage.setItem('gpatrol_onboarding_completed', 'true');
      onComplete();
    }
  };

  const handlePrev = () => {
    playClickSound();
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-neutral-200 relative space-y-6">
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold bg-neutral-900 text-white px-2 py-0.5 rounded-md">
              Step {currentStep + 1} of {TOUR_STEPS.length}
            </span>
            <span className="text-xs font-semibold text-neutral-500">Feature Walkthrough</span>
          </div>
          <button
            onClick={() => {
              playClickSound();
              localStorage.setItem('gpatrol_onboarding_completed', 'true');
              onComplete();
            }}
            className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-full hover:bg-neutral-100 transition-colors"
            title="Skip Tour"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Content */}
        <div className="text-center space-y-4 py-2">
          <div className={`w-20 h-20 rounded-3xl mx-auto flex items-center justify-center border-2 shadow-md ${step.color}`}>
            <StepIcon className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-black text-neutral-900">{step.title}</h3>
            <p className="text-xs text-neutral-600 leading-relaxed max-w-xs mx-auto">
              {step.description}
            </p>
          </div>

          {/* Dots Indicator */}
          <div className="flex items-center justify-center gap-1.5 pt-2">
            {TOUR_STEPS.map((_, idx) => (
              <div
                key={idx}
                className={`h-2 rounded-full transition-all ${
                  idx === currentStep ? 'w-6 bg-amber-500' : 'w-2 bg-neutral-200'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 pt-2">
          {currentStep > 0 && (
            <button
              onClick={handlePrev}
              className="flex-1 py-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-bold rounded-2xl text-xs transition-colors flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          )}

          <button
            onClick={handleNext}
            className="flex-2 py-3.5 bg-neutral-900 hover:bg-neutral-800 text-white font-black rounded-2xl text-xs shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2"
          >
            <span>{currentStep === TOUR_STEPS.length - 1 ? 'Get Started' : 'Next Feature'}</span>
            <ArrowRight className="w-4 h-4 text-amber-400" />
          </button>
        </div>
      </div>
    </div>
  );
}

import React from "react";
import CheckIcon from "@mui/icons-material/Check";

interface Step {
  title: string;
  description?: string;
}

interface StepperProps {
  steps: Step[];
  currentStep: number;
  onStepClick?: (stepIndex: number) => void;
}

const Stepper: React.FC<StepperProps> = ({
  steps,
  currentStep,
  onStepClick,
}) => {
  return (
    <div className="relative flex flex-col w-full">
      {/* Inner wrapper for scrollability */}
      <div className="min-w-max flex flex-col w-full overflow-x-auto">
        {/* Progress Line */}
        <div className="absolute top-4 left-10 right-4 flex justify-between items-center z-0">
          {steps.slice(0, -1).map((_, index) => (
            <div key={index} className="flex-1 h-0.5 w-0.5 mx-2">
              <div
                className={`h-full w-full ${
                  index < currentStep - 1 || index === currentStep - 1
                    ? "bg-coreColorOne"
                    : "bg-gray-300"
                }`}
              />
            </div>
          ))}
        </div>

        {/* Steps */}
        <div className="flex justify-between relative z-10 w-full">
          {steps.map((step, index) => {
            const isCompleted = index < currentStep;
            const isCurrent = index === currentStep;

            return (
              <div
                key={index}
                className="flex flex-col items-center text-center cursor-pointer flex-1 min-w-[80px] sm:min-w-[120px] px-2"
                onClick={() => onStepClick?.(index)}
              >
                {/* Step Circle */}
                <div
                  className={`flex items-center justify-center w-7 h-7 rounded-full transition-all
                    ${
                      isCompleted
                        ? "bg-coreColorOne text-white"
                        : isCurrent
                        ? "bg-blue-100 text-coreColorOne"
                        : "bg-white border border-gray-300 text-gray-500"
                    }`}
                >
                  {isCompleted ? (
                    <CheckIcon fontSize="small" />
                  ) : (
                    <span className="text-sm font-medium">{index + 1}</span>
                  )}
                </div>

                {/* Step Labels */}
                <div className="mt-2">
                  <div
                    className={`text-sm font-semibold ${
                      isCompleted
                        ? "text-gray-600"
                        : isCurrent
                        ? "text-coreColorOne"
                        : "text-gray-400"
                    } truncate max-w-[100px] sm:max-w-[160px]`}
                  >
                    {step.title}
                  </div>
                  {step.description && (
                    <div className="text-xs text-gray-400 mt-0.5 truncate max-w-[100px] sm:max-w-[160px]">
                      {step.description}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Stepper;

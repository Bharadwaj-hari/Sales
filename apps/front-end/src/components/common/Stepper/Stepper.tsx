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
    <div className="relative w-full">
      <div className="absolute top-4 left-10 right-4 flex justify-between items-center z-0 ">
        {steps.slice(0, -1).map((_, index) => (
          <div key={index} className="flex-1 h-0.5 mx-2">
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
      <div className="flex justify-between relative z-10">
        {steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;
 
          return (
            <div
              key={index}
              className="flex flex-col items-center text-center cursor-pointer"
              onClick={() => onStepClick?.(index)}
            >
              <div
                className={`flex items-center justify-center w-7 h-7 rounded-full transition-all
                  ${isCompleted
                    ? "bg-[#0080F7] text-white"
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
 
              <div className="mt-2">
                <div
                  className={`text-sm font-semibold ${
                    isCompleted
                      ? "text-gray-600"
                      : isCurrent
                      ? "text-coreColorOne"
                      : "text-gray-400"
                  }`}
                >
                  {step.title}
                </div>
                {step.description && (
                  <div className="text-xs text-gray-400 mt-0.5">
                    {step.description}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
 
export default Stepper;
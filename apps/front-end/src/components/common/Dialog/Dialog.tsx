import React from "react";
import classNames from "classnames";
import DeleteIcon from "../../../assets/icons/Delete.png";
import SuccessIcon from "../../../assets/icons/Success.png";

type DialogType = "delete" | "warning" | "confirm" | "success" | "info" | "update" | "failed";

interface ButtonConfig {
    label: string;
    type?: "default" | "danger" | "primary";
    onClick: () => void;
}

interface DialogProps {
    open: boolean;
    type?: DialogType;
    title: string;
    message: string;
    buttons: ButtonConfig[];
    onClose: () => void;
    onSuccess?: () => void; // ✅ Success callback
}

const iconMap: Record<DialogType, React.ReactNode> = {
    delete: <img src={DeleteIcon} alt="delete" className="h-14 w-14" />,
    success: <img src={SuccessIcon} alt="success" className="h-14 w-14" />,
    warning: (
        <svg className="h-6 w-6 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M4.93 4.93l14.14 14.14M4.93 19.07l14.14-14.14" />
        </svg>
    ),
    confirm: (
        <svg className="h-6 w-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
        </svg>
    ),
    info: (
        <svg className="h-6 w-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01" />
        </svg>
    ),
    update: (
        <svg className="h-6 w-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582M20 20v-5h-.582M4.582 9C6.19 5.94 9.697 4 13.5 4a9 9 0 010 18c-3.803 0-7.31-1.94-8.918-5H4" />
        </svg>
    ),
    failed: (
        <svg className="h-6 w-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
    )
};

const Dialog: React.FC<DialogProps> = ({
    open,
    type = "confirm",
    title,
    message,
    buttons,
    onClose,
    onSuccess,
}) => {
    if (!open) return null;

    return (
        <div className="fixed inset-0  bg-opacity-30 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-5">
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                        <div className=" rounded-full p-2">
                            {iconMap[type]}
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
                            <p className="text-sm text-gray-500">{message}</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-600 bg-gray-100 p-1 w-5 h-5 flex justify-center items-center rounded-full hover:bg-gray-200 text-xl font-bold"
                    >
                        ×
                    </button>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                    {buttons.map((btn, idx) => (
                        <button
                            key={idx}
                            onClick={() => {
                                btn.onClick();
                                if ((btn.type === "primary" || btn.type === "danger") && onSuccess) {
                                    onSuccess();
                                }
                            }}
                            className={classNames(
                                "px-4 py-2 text-sm rounded-md transition",
                                {
                                    "bg-red-700 text-white hover:bg-red-800 font-semibold": btn.type === "danger",
                                    "bg-coreColorOne text-white hover:bg-coreColorTwo font-semibold": btn.type === "primary",
                                    "bg-gray-200 text-gray-700 hover:bg-gray-300 font-semibold": !btn.type || btn.type === "default",
                                }
                            )}
                        >
                            {btn.label}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Dialog;

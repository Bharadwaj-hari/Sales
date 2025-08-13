import React from "react";

type ToastVariant = "error" | "warning" | "info" | "success";
type ToastSize = "big" | "small";

interface ToastProps {
    title?: string;
    body: string;
    size?: ToastSize;
    variant?: ToastVariant;
    onClose?: () => void;
}

const VARIANT_STYLES: Record<ToastVariant, { bg: string; border: string; img: string; }> = {
    error: { bg: "#F7E4E4", border: "#FFA3A6", img: "/src/assets/icons/CrossIcon.svg" },
    warning: { bg: "#F5EDDA", border: "#D6B464", img: "/src/assets/icons/AttentionIcon.svg" },
    info: { bg: "#E9EBF5", border: "#8BADF0", img: "/src/assets/icons/InfoIcon.svg" },
    success: { bg: "#E4F5E2", border: "#18920D", img: "/src/assets/icons/SuccessIcon.svg" },
};

const SIZE_STYLES: Record<ToastSize, { title: string; body: string; px: string; py: string, width: number }> = {
    big: { title: "text-[16px]/[22px] mb-1", body: "text-[14px]", px: "px-[16px]", py: "py-[9px]", width: 24 },
    small: { title: "text-[12px]/[18px]", body: "text-[10px]", px: "px-[16px]", py: "py-[8px]", width: 16 },
};

export const Toast: React.FC<ToastProps> = ({
    title,
    body,
    size = "big",
    variant = "info",
    onClose,
}) => {
    const v = VARIANT_STYLES[variant];
    const s = SIZE_STYLES[size];

    return (
        <div
            className={`rounded-lg border flex items-start gap-3 shadow-md ${s.px} ${s.py} relative`}
            style={{
                background: v.bg,
                borderColor: v.border,
                minWidth: size === "big" ? 320 : 200,
                maxWidth: 400,
            }}
            role="alert"
            aria-live="polite"
        >
            <div className="flex-1">
                <div className="flex flex-row gap-[8px] justify-start items-start">
                    <img
                        src={v.img}
                        alt={v.img}
                        width={s.width}
                        height={s.width}
                        className="inline-block"
                        style={{ display: "block" }}
                    />
                    <div className="flex flex-col">
                        {title &&
                            <div className={`font-semibold ${s.title} text-[#222]`}>{title}
                            </div>}
                        <div className={`${s.body} text-[#444] text-justify`}>
                            {body}
                        </div>
                    </div>
                </div>
            </div>
            {onClose && (
                <button
                    onClick={onClose}
                    className="ml-2 text-[#888] hover:text-black focus:outline-none text-lg font-bold"
                    aria-label="Close"
                    style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        lineHeight: 1,
                        padding: 0,
                    }}
                >
                    <img
                        src="/src/assets/icons/CloseIcon.svg"
                        alt="Close"
                        width={s.width}
                        height={s.width}
                        className="inline-block"
                        style={{ display: "block" }}
                    />
                </button>
            )}
        </div>
    );
};

export default Toast;

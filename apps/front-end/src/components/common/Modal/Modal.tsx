import React, { useEffect, useRef } from 'react';

interface ModalProps {
  isOpen: boolean;
  onRequestClose: () => void;
  title: string;
  subTitle?: string;
  children: React.ReactNode;
  onConfirm: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  position?: 'center' | 'right' | 'left';
}

const Modal: React.FC<ModalProps> = ({
  isOpen,
  onRequestClose,
  title,
  subTitle,
  children,
  onConfirm,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  size = 'lg',
  position = 'center',
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onRequestClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isOpen, onRequestClose]);

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
      onRequestClose();
    }
  };

  const sizeClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  };

  const positionClasses = {
    center: 'items-center justify-center py-10',
    right: 'items-start justify-end',
    left: 'items-start justify-start',
  };

  const modalSlideClasses = {
    center: '',
    right: 'h-full max-h-screen rounded-l-none animate-slide-in-right',
    left: 'h-full max-h-screen rounded-r-none animate-slide-in-left',
  };

  if (!isOpen) return null;

  return (
    <div
      className={`fixed inset-0 z-50 bg-black/50 flex px-0 ${positionClasses[position]}`}
      onClick={handleOverlayClick}
    >
      <div
        ref={modalRef}
        className={`relative w-full bg-white rounded-xl py-2 shadow-xl overflow-visible flex flex-col ${
          position === 'center' ? 'h-auto max-h-screen' : 'h-full'
        } ${sizeClasses[size]} ${modalSlideClasses[position]}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onRequestClose}
          className="absolute top-3 right-3 text-gray-400 bg-gray-100 p-1 rounded-full hover:text-gray-600"
          aria-label="Close"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="flex flex-col gap-2 px-6 pt-6 pb-3">
          <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
          {subTitle && <p className="text-gray-600 text-[12px] mt-[-8px]">{subTitle}</p>}
        </div>

        <div className="p-6 space-y-4 flex-1 overflow-visible relative z-30">
          {children}
        </div>

        <div className="px-6 py-4 font-semibold flex justify-between gap-2">
          <button
            onClick={onRequestClose}
            className="px-4 py-2 w-full text-sm text-gray-700 border-2 border-gray-300 rounded-md hover:bg-gray-100"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className="px-4 w-full py-2 text-sm text-white bg-coreColorOne rounded-md hover:bg-coreColorTwo"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Modal;

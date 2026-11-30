import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft } from 'lucide-react';
import { ModalOptions } from '../store/modalContext';
import { useScrollLock } from '../hooks/useScrollLock';

interface SharedModalProps {
  isOpen: boolean;
  content: React.ReactNode;
  options: ModalOptions;
  onClose: () => void;
  onBack: () => void;
  canGoBack: boolean;
}

const SharedModal: React.FC<SharedModalProps> = ({ 
  isOpen, 
  content, 
  options, 
  onClose,
  onBack,
  canGoBack
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useScrollLock(isOpen, panelRef);

  useEffect(() => {
    if (isOpen && contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [isOpen, content]);

  if (!isOpen) return null;

  const { 
    maxWidth = 'md', 
    showCloseButton = true, 
    closeOnBackdropClick = true,
    ribbonColor
  } = options;

  const maxWidthClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '3xl': 'max-w-3xl',
    '4xl': 'max-w-4xl',
    '5xl': 'max-w-5xl',
    '6xl': 'max-w-6xl',
    '7xl': 'max-w-7xl',
    full: 'max-w-full'
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-hidden overscroll-none">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity touch-none" 
        onClick={closeOnBackdropClick ? onClose : undefined}
      ></div>

      {/* Modal Panel */}
      <div
        ref={panelRef}
        className={`relative z-10 bg-white rounded-2xl shadow-2xl overflow-hidden w-full ${maxWidthClasses[maxWidth]} transform transition-all flex flex-col max-h-[min(90vh,100%)]`}
      >
        {/* Progress Ribbon */}
        {ribbonColor && (
          <div className={`h-1.5 w-full shrink-0 ${ribbonColor} transition-colors duration-500`}></div>
        )}

        {/* Header Actions - Now as a dedicated bar if navigation is present */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-50 bg-white shrink-0 z-20 touch-none">
          <div>
            {canGoBack && (
              <button 
                onClick={onBack} 
                className="p-2 -ml-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-all flex items-center gap-1.5 group"
              >
                <ChevronLeft size={20} className="group-hover:-translate-x-0.5 transition-transform" />
                <span className="text-xs font-bold uppercase tracking-wider">Back</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {showCloseButton && (
              <button 
                onClick={onClose} 
                className="p-2 -mr-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            )}
          </div>
        </div>
        
        <div
          ref={contentRef}
          className="w-full flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar"
        >
          {content}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default SharedModal;

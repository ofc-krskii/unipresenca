import React from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Renders a fullscreen backdrop overlay via a React Portal into document.body
 * so parent layout utilities (such as Tailwind `space-y-*`) never add top margin
 * or clip the fixed overlay.
 */
export const Modal: React.FC<ModalProps> = ({
  children,
  className = 'bg-[#211E46]/45 backdrop-blur-sm p-4',
}) => {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className={`fixed inset-0 z-50 flex items-center justify-center ${className}`}>
      {children}
    </div>,
    document.body,
  );
};

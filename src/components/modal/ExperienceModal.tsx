import { useEffect, type ReactNode } from 'react';

interface ExperienceModalProps {
  open: boolean;
  isStories?: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function ExperienceModal({
  open,
  isStories = false,
  onClose,
  children,
}: ExperienceModalProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`modal-card${isStories ? ' is-stories' : ''}`}
        role="dialog"
        aria-modal="true"
      >
        {children}
      </div>
    </div>
  );
}

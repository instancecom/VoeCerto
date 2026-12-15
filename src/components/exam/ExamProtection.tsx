import { useEffect, useCallback, useState } from 'react';

interface ExamProtectionProps {
  children: React.ReactNode;
}

export function ExamProtection({ children }: ExamProtectionProps) {
  const handleCopyCut = useCallback((e: ClipboardEvent) => {
    e.preventDefault();
  }, []);

  const handleContextMenu = useCallback((e: MouseEvent) => {
    e.preventDefault();
  }, []);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Bloqueia Ctrl+C, Ctrl+X, Ctrl+P, Ctrl+S, F12, PrintScreen
    if (
      (e.ctrlKey && (e.key === 'c' || e.key === 'x' || e.key === 'p' || e.key === 's')) ||
      e.key === 'PrintScreen' ||
      e.key === 'F12'
    ) {
      e.preventDefault();
    }
  }, []);

  useEffect(() => {
    document.addEventListener('copy', handleCopyCut);
    document.addEventListener('cut', handleCopyCut);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('copy', handleCopyCut);
      document.removeEventListener('cut', handleCopyCut);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleCopyCut, handleContextMenu, handleKeyDown]);

  // Desfoca o conteúdo quando a janela perde o foco
  const [blurred, setBlurred] = useState(false);

  useEffect(() => {
    const onBlur = () => setBlurred(true);
    const onFocus = () => setBlurred(false);

    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);

    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  return (
    <div className="relative select-none" style={{ userSelect: 'none' }}>
      {children}
    </div>
  );
}

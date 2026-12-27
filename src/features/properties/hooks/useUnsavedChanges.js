import { useEffect } from 'react';
import { useBlocker } from 'react-router-dom';

export function useUnsavedChanges(shouldBlock) {
  const blocker = useBlocker(shouldBlock);
  const isBlocked = () =>
    typeof shouldBlock === 'function' ? shouldBlock() : shouldBlock;

  useEffect(() => {
    const onBeforeUnload = (event) => {
      if (!isBlocked()) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [shouldBlock]);

  return blocker;
}

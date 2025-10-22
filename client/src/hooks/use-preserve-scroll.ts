import { useEffect, useRef } from 'react';

/**
 * Hook que preserva la posición de scroll cuando cambian los datos de una tabla
 * Útil para evitar que la página se vaya al top cuando se actualizan datos
 */
export function usePreserveScroll(dependencies: any[] = []) {
  const scrollPosition = useRef(0);
  
  useEffect(() => {
    // Guardar posición actual cuando se monta el componente
    scrollPosition.current = window.pageYOffset;
  }, []);
  
  useEffect(() => {
    // Restaurar posición después de cambios en dependencies
    const timeoutId = setTimeout(() => {
      window.scrollTo({
        top: scrollPosition.current,
        behavior: 'instant' // Sin animación para mantener UX fluida
      });
    }, 0);
    
    return () => clearTimeout(timeoutId);
  }, dependencies);
  
  // Función para actualizar manualmente la posición guardada
  const updateScrollPosition = () => {
    scrollPosition.current = window.pageYOffset;
  };
  
  return { updateScrollPosition };
}

/**
 * Hook que previene scroll automático en acciones de tabla
 * Útil para botones que abren modales o ejecutan acciones sin navegación
 */
export function usePreventScrollOnAction() {
  return (callback: () => void) => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    callback();
  };
}
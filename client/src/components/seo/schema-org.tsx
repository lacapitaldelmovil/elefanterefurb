/**
 * SchemaOrg Component
 * Componente para inyectar JSON-LD Schema.org en el documento
 */

import { useEffect } from 'react';

interface SchemaOrgProps {
  schema: any;
}

export function SchemaOrg({ schema }: SchemaOrgProps) {
  useEffect(() => {
    // Crear script con el schema
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify(schema, null, 2);
    
    // Agregar al head
    document.head.appendChild(script);

    // Cleanup: remover script cuando el componente se desmonte
    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, [schema]);

  // Este componente no renderiza nada visible
  return null;
}

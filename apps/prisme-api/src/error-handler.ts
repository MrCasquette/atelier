import { faults } from '@prisme/core';
import { createErrorHandler } from '@repo/http';

// Le gestionnaire est celui de `@repo/http` (ADR-0050), le même qu'Échoppe monte. Prisme n'y apporte
// que la faute de validation de SON vocabulaire.
export const errorHandler = createErrorHandler({ validationFailed: faults.validationFailed });

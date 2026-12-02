import { faults } from '@echoppe/core';
import { createErrorHandler } from '@repo/http';

// Le gestionnaire est celui de `@repo/http` (ADR-0050) : il y a été extrait quand Prisme l'a monté à
// son tour. Ce fichier n'apporte qu'Échoppe — la faute de validation de SON vocabulaire.
export const errorHandler = createErrorHandler({ validationFailed: faults.validationFailed });

import { API_BASE } from './api-base';

// L'adresse publique d'un fichier de la médiathèque : celle que portent les pages (`/assets/:id`).
export const assetUrl = (id: string): string => `${API_BASE}/assets/${id}`;

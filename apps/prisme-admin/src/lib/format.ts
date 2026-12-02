// Dates et heures telles qu'on les lit dans l'administration. Pur.

const DATE_TIME = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDateTime(date: Date | string): string {
  return DATE_TIME.format(new Date(date));
}

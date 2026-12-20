// Configuration de construction.
// Le site web utilise l'API en ligne (OFFLINE = false).
// Les applications Windows / Android sont assemblées avec OFFLINE = true
// par build/assemble.mjs : toutes les données sont alors lues dans data/.
export const OFFLINE = false;
export const DATA_BASE = 'data/';

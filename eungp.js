/* =====================================================================
   Eunomia HR · Gestion du personnel
   L'entrée « Collaborateurs » devient « Gestion du personnel » avec trois
   onglets : Dossiers collaborateurs (écran existant), Gestion
   administrative (procédures expliquées pas à pas : licenciements,
   sanctions, autres ruptures, documents ; courriers pré-remplis à
   imprimer, télécharger ou envoyer) et Procédures en cours (suivi des
   délais légaux). Modèles pédagogiques, à valider par le juriste.
   ===================================================================== */
(function () {
'use strict';
if (window.__GP_LOADED) return; window.__GP_LOADED = true;
const E = () => window.__EUN, S = () => E().S, DB = () => E().DB;
const C = id => DB().collabs.find(c => c.id == id);
const me = () => S().user, isRH = () => !!(S().user && S().user.profil_acces === 'RH_ADMIN');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nm = c => c ? (c.prenom || '') + ' ' + (c.nom || '') : '—';
const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const D = s => new Date(String(s).slice(0, 10) + 'T12:00:00');
const TODAY = () => iso(new Date());
const addD = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
const addM = (s, n) => { const d = D(s); d.setMonth(d.getMonth() + n); return iso(d); };
const frL = s => s ? D(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '…';
const fr = s => s ? D(s).toLocaleDateString('fr-FR') : '—';
const frT = s => s ? new Date(s).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
const eur = n => (+n || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 });
const toast = (m, k) => { try { E().toast(m, k || 'o'); } catch (e) {} };
const save = () => { try { E().save(); } catch (e) {} };
const audit = a => { try { const d = DB(); d.audit = d.audit || []; d.audit.unshift({ at: new Date().toISOString(), by: nm(me()), a }); d.audit = d.audit.slice(0, 300); } catch (e) {} };
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const isA = c => c && c.statut !== 'Sorti' && c.statut !== 'Inactif';
const SVC = { RH: 'Ressources humaines', IT: 'Informatique', COMPTA: 'Comptabilité et finance', COM: 'Commercial', MKT: 'Marketing', LOG: 'Logistique', PROD: 'Production', JUR: 'Juridique', ACH: 'Achats', DG: 'Direction générale', VENTES: 'Ventes' };
const svg = (d, s = 16) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const B = (l, a, id = '', cls = '', x = '') => `<button type="button" class="gp-btn ${cls}" data-gp="${a}"${id !== '' ? ` data-id="${esc(id)}"` : ''} ${x}>${l}</button>`;
const badge = (t, k) => `<span class="gp-b ${k || 'g'}">${esc(t)}</span>`;

/* ---------------- jours ouvrables (lundi à samedi, hors jours fériés) ---------------- */
function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da, 12); }
const FER = {}; function feries(y) { if (FER[y]) return FER[y]; const e = easter(y), add = n => { const d = new Date(e); d.setDate(d.getDate() + n); return iso(d); }; return FER[y] = new Set([y + '-01-01', y + '-05-01', y + '-05-08', y + '-07-14', y + '-08-15', y + '-11-01', y + '-11-11', y + '-12-25', add(1), add(39), add(50)]); }
const ouvrable = s => { const d = D(s); return d.getDay() !== 0 && !feries(d.getFullYear()).has(s); };
function addJO(s, n) { let d = s, k = 0; while (k < n) { d = addD(d, 1); if (ouvrable(d)) k++; } return d; }
const nextOuvrable = s => { let d = s; while (!ouvrable(d)) d = addD(d, 1); return d; };

/* ---------------- données du dossier ---------------- */
const yrs = (a, b) => { if (!a) return 0; const x = D(a), y = D(b || TODAY()); return Math.max(0, (y - x) / 31557600000); };
const isCadre = c => /cadre/i.test(c.niveau_classification || '');
const civ = c => c && (c.genre === 'F' ? 'Madame' : 'Monsieur');
const ancTxt = a => { const y = Math.floor(a), m = Math.floor((a - y) * 12); return (y ? y + ' an' + (y > 1 ? 's' : '') : '') + (y && m ? ' et ' : '') + (m ? m + ' mois' : '') || 'moins d’un mois'; };
function preavis(c, at) { const a = yrs(c.date_embauche, at); if (isCadre(c)) return { m: 3, t: '3 mois (convention Syntec, cadres)' }; if (a >= 2) return { m: 2, t: '2 mois (article L. 1234-1 du Code du travail)' }; if (a >= .5) return { m: 1, t: '1 mois (article L. 1234-1 du Code du travail)' }; return { m: 0, t: 'selon la convention collective ou les usages (ancienneté inférieure à 6 mois)' }; }
function indLegale(c, at) { const a = yrs(c.date_embauche, at), sal = +c.salaire_brut_mensuel || 0; if (a < 8 / 12) return 0; return Math.round((Math.min(a, 10) / 4 + Math.max(0, a - 10) / 3) * sal * 100) / 100; }
const CO = { n: 'EUNOMIA SAS', a1: '12 rue de l’Innovation', a2: '75011 Paris', siret: 'SIRET 912 345 678 00017', sig: 'Anne ROBERT', sigT: 'Directrice des ressources humaines', ville: 'Paris' };

/* ---------------- procédures ---------------- */
const SEC = [['lic', 'Licenciements'], ['san', 'Sanctions disciplinaires'], ['rup', 'Autres ruptures du contrat'], ['doc', 'Documents administratifs']];
const PROC = [
  { id: 'lic_cr', sec: 'lic', t: 'Licenciement pour faute (cause réelle et sérieuse)', s: 'Faute qui rend impossible la poursuite du contrat à terme, sans justifier un départ immédiat.', disc: true, tpl: ['conv_lic', 'lic_cr', 'cert', 'stc'],
    steps: [['Établir les faits', 'Réunir des éléments datés et vérifiables (courriels, témoignages, rapports). Les faits fautifs se prescrivent par 2 mois à compter du jour où l’employeur en a connaissance (L. 1332-4).'], ['Convoquer à l’entretien préalable', 'Lettre recommandée avec avis de réception ou remise en main propre contre décharge, indiquant l’objet, la date, l’heure, le lieu et la possibilité de se faire assister (L. 1232-2).'], ['Respecter le délai', 'L’entretien a lieu au moins 5 jours ouvrables après la présentation de la lettre ou sa remise en main propre.'], ['Mener l’entretien', 'Exposer les motifs envisagés et recueillir les explications du salarié. Aucune décision n’est annoncée pendant l’entretien.'], ['Notifier le licenciement', 'Lettre recommandée avec avis de réception, au moins 2 jours ouvrables après l’entretien (L. 1232-6) et au plus tard 1 mois après (L. 1332-2). Les motifs doivent y être précis.'], ['Préavis et indemnités', 'Préavis (sauf dispense), indemnité légale ou conventionnelle si au moins 8 mois d’ancienneté, indemnité compensatrice de congés payés.'], ['Documents de fin de contrat', 'Certificat de travail, attestation France Travail, reçu pour solde de tout compte.']],
    vig: ['Le salarié peut demander des précisions sur les motifs dans les 15 jours suivant la notification ; l’employeur dispose alors de 15 jours pour répondre (R. 1232-13).', 'Un fait déjà sanctionné ne peut pas fonder un licenciement (pas de double sanction).', 'Vérifier si le salarié est protégé (représentant du personnel) : autorisation de l’inspection du travail requise.'] },
  { id: 'lic_fg', sec: 'lic', t: 'Licenciement pour faute grave', s: 'Faute rendant impossible le maintien du salarié dans l’entreprise, même pendant le préavis.', disc: true, tpl: ['map_cons', 'conv_lic', 'lic_fg', 'cert', 'stc'],
    steps: [['Écarter si nécessaire', 'Mise à pied conservatoire notifiée immédiatement, dans l’attente de la décision.'], ['Convoquer sans tarder', 'La procédure doit être engagée dans un délai restreint après la connaissance des faits, faute de quoi la gravité peut être contestée.'], ['Entretien préalable', 'Au moins 5 jours ouvrables après la présentation de la convocation, avec possibilité d’assistance.'], ['Notifier le licenciement', 'Au moins 2 jours ouvrables et au plus 1 mois après l’entretien, en qualifiant expressément la faute grave.'], ['Conséquences', 'Ni préavis ni indemnité de licenciement ; l’indemnité compensatrice de congés payés reste due. La mise à pied conservatoire n’est pas rémunérée.']],
    vig: ['La charge de la preuve de la faute grave pèse sur l’employeur.', 'Si la faute grave n’est pas retenue au final, la mise à pied conservatoire doit être payée.'] },
  { id: 'lic_fl', sec: 'lic', t: 'Licenciement pour faute lourde', s: 'Faute grave commise avec l’intention de nuire à l’employeur ou à l’entreprise.', disc: true, tpl: ['map_cons', 'conv_lic', 'lic_fl', 'cert', 'stc'],
    steps: [['Caractériser l’intention de nuire', 'La faute lourde suppose une volonté de nuire, au-delà de la gravité des faits.'], ['Mise à pied conservatoire et convocation', 'Mêmes règles que pour la faute grave : 5 jours ouvrables minimum avant l’entretien.'], ['Notification', 'Entre 2 jours ouvrables et 1 mois après l’entretien.'], ['Conséquences', 'Ni préavis ni indemnité de licenciement ; l’indemnité compensatrice de congés payés reste due. La responsabilité pécuniaire du salarié peut être recherchée.']],
    vig: ['Qualification rarement retenue par les juges : réservez-la aux situations où l’intention de nuire est démontrée.'] },
  { id: 'lic_ip', sec: 'lic', t: 'Licenciement pour insuffisance professionnelle', s: 'Incapacité objective et durable à exercer les fonctions, sans caractère fautif.', disc: false, tpl: ['conv_lic', 'lic_ip', 'cert', 'stc'],
    steps: [['Objectiver l’insuffisance', 'Faits précis et vérifiables, objectifs réalistes, comparaison avec le poste ; s’assurer que le salarié a été formé et accompagné.'], ['Convocation et entretien préalable', '5 jours ouvrables minimum entre la présentation de la convocation et l’entretien.'], ['Notification', 'Au moins 2 jours ouvrables après l’entretien. Les règles de prescription disciplinaire (2 mois, 1 mois) ne s’appliquent pas.'], ['Préavis et indemnités', 'Préavis et indemnité de licenciement dus.']],
    vig: ['Ne pas mélanger insuffisance et faute dans la même lettre sans distinguer les griefs.'] },
  { id: 'lic_in', sec: 'lic', t: 'Licenciement pour inaptitude', s: 'Après un avis d’inaptitude du médecin du travail et l’impossibilité de reclasser le salarié.', disc: false, tpl: ['reclass', 'conv_lic', 'lic_in', 'cert', 'stc'],
    steps: [['Avis d’inaptitude', 'Établi par le médecin du travail ; il peut mentionner que tout maintien dans un emploi serait gravement préjudiciable à la santé ou que l’état de santé fait obstacle à tout reclassement.'], ['Recherche de reclassement', 'Postes adaptés aux préconisations du médecin, après consultation du CSE.'], ['Informer par écrit', 'Notifier les motifs qui s’opposent au reclassement avant d’engager la procédure (L. 1226-2-1 et L. 1226-12).'], ['Convocation, entretien, notification', 'Procédure de licenciement pour motif personnel (5 jours ouvrables, puis 2 jours ouvrables).'], ['Reprise du salaire', 'Sans reclassement ni licenciement dans le mois suivant l’avis, le salaire doit être repris (L. 1226-4 et L. 1226-11).'], ['Indemnités', 'Origine non professionnelle : indemnité légale, préavis non exécuté et non payé. Origine professionnelle : indemnité spéciale égale au double de l’indemnité légale et indemnité compensatrice égale au préavis (L. 1226-14).']],
    vig: ['Vérifier l’origine professionnelle ou non de l’inaptitude : elle change les indemnités.'] },
  { id: 'lic_eco', sec: 'lic', t: 'Licenciement pour motif économique (individuel)', s: 'Suppression ou transformation d’emploi liée à des difficultés économiques, des mutations technologiques, une réorganisation ou une cessation d’activité (L. 1233-3).', disc: false, tpl: ['conv_eco', 'lic_eco', 'cert', 'stc'],
    steps: [['Motif et ordre des licenciements', 'Documenter le motif économique et appliquer les critères d’ordre des licenciements.'], ['Recherche de reclassement', 'Proposer les emplois disponibles de même catégorie ou équivalents, ou de catégorie inférieure avec accord.'], ['Convocation et entretien préalable', '5 jours ouvrables minimum ; remise de la documentation sur le contrat de sécurisation professionnelle (CSP) dans les entreprises de moins de 1 000 salariés.'], ['Délai de réflexion CSP', '21 jours pour accepter ou refuser le CSP.'], ['Notification', 'Pas avant 7 jours ouvrables après l’entretien (L. 1233-15) ; information de la DREETS dans les 8 jours (L. 1233-19).'], ['Priorité de réembauche', 'Pendant 1 an, sur demande du salarié (L. 1233-45).']],
    vig: ['Les règles diffèrent pour les licenciements collectifs (consultation du CSE, PSE au-delà de certains seuils).'] },
  { id: 'avert', sec: 'san', t: 'Avertissement', s: 'Sanction mineure : observation écrite sur un comportement fautif.', disc: true, tpl: ['avert'],
    steps: [['Vérifier les faits et la prescription', 'Faits datés, connus depuis moins de 2 mois.'], ['Entretien facultatif', 'L’entretien préalable n’est pas obligatoire pour une sanction sans incidence immédiate sur la présence, la fonction, la carrière ou la rémunération (L. 1332-2). Il reste recommandé.'], ['Notifier par écrit', 'Lettre précisant les griefs, remise en main propre contre décharge ou envoyée en recommandé.'], ['Effet', 'Aucune sanction antérieure de plus de 3 ans ne peut être invoquée à l’appui d’une nouvelle sanction (L. 1332-5).']],
    vig: ['Vérifier que l’avertissement figure dans l’échelle des sanctions du règlement intérieur (obligatoire dès 50 salariés).'] },
  { id: 'blame', sec: 'san', t: 'Blâme', s: 'Réprimande écrite, plus solennelle que l’avertissement, si prévue au règlement intérieur.', disc: true, tpl: ['blame'],
    steps: [['Faits et prescription', 'Moins de 2 mois depuis la connaissance des faits.'], ['Entretien recommandé', 'Non obligatoire si la sanction n’a pas d’incidence sur la situation du salarié.'], ['Notification écrite', 'Motivée, remise contre décharge ou envoyée en recommandé.']], vig: ['Ne sanctionner qu’une fois les mêmes faits.'] },
  { id: 'map_disc', sec: 'san', t: 'Mise à pied disciplinaire', s: 'Suspension du contrat sans rémunération pour une durée déterminée.', disc: true, tpl: ['conv_san', 'map_disc'],
    steps: [['Base réglementaire', 'Sanction prévue au règlement intérieur, qui doit en fixer la durée maximale.'], ['Convocation', 'Entretien préalable obligatoire, convocation précisant l’objet, la date, l’heure, le lieu et l’assistance possible.'], ['Entretien', 'Recueillir les explications du salarié.'], ['Notification', 'Entre 2 jours ouvrables et 1 mois après l’entretien, en précisant les dates de mise à pied.'], ['Paie', 'Retenue sur salaire correspondant aux jours de mise à pied.']], vig: ['Une durée supérieure au maximum prévu par le règlement intérieur rend la sanction irrégulière.'] },
  { id: 'map_cons', sec: 'san', t: 'Mise à pied conservatoire', s: 'Mesure provisoire d’éloignement dans l’attente d’une sanction, en cas de faute présumée grave.', disc: true, tpl: ['map_cons', 'conv_lic'],
    steps: [['Notifier immédiatement', 'Verbalement puis par écrit (remise en main propre contre décharge de préférence).'], ['Engager la procédure sans délai', 'La convocation à l’entretien préalable doit suivre dans un délai très court.'], ['Issue', 'Si la sanction finale n’est ni une faute grave ni une faute lourde, la période de mise à pied doit être payée.']], vig: ['Ce n’est pas une sanction : ne pas la qualifier de « disciplinaire ».'] },
  { id: 'retro', sec: 'san', t: 'Rétrogradation ou mutation disciplinaire', s: 'Sanction qui modifie le contrat : elle suppose l’accord du salarié.', disc: true, tpl: ['conv_san', 'retro'],
    steps: [['Entretien préalable', 'Obligatoire : convocation 5 jours ouvrables avant ou selon le règlement intérieur.'], ['Proposition écrite', 'Informer le salarié qu’il peut refuser la modification de son contrat.'], ['En cas de refus', 'L’employeur peut envisager une autre sanction, y compris un licenciement, après un nouvel entretien préalable.']], vig: ['Imposer la rétrogradation sans accord la rend irrégulière.'] },
  { id: 'rappel', sec: 'san', t: 'Rappel à l’ordre (lettre de recadrage)', s: 'Mise au point non disciplinaire sur les règles ou les attentes.', disc: false, tpl: ['rappel'],
    steps: [['Rester factuel', 'Rappeler la règle, l’attente et l’accompagnement proposé, sans menace de sanction.'], ['Remise', 'Remise en main propre ou par courriel ; conserver une copie au dossier.']], vig: ['Une lettre qui reproche une faute et en tire une conséquence peut être requalifiée en avertissement.'] },
  { id: 'abandon', sec: 'rup', t: 'Abandon de poste (présomption de démission)', s: 'Le salarié qui abandonne volontairement son poste et ne reprend pas le travail après mise en demeure est présumé démissionnaire (L. 1237-1-1).', disc: false, tpl: ['mise_dem'],
    steps: [['Constater l’absence', 'Absence injustifiée, sans nouvelles du salarié.'], ['Mettre en demeure', 'Lettre recommandée avec avis de réception ou remise en main propre, demandant de justifier l’absence et de reprendre le poste dans un délai d’au moins 15 jours (R. 1237-13).'], ['À l’issue du délai', 'Sans reprise ni motif légitime (raisons médicales, droit de retrait, droit de grève, refus d’une instruction illicite, modification du contrat), le salarié est présumé avoir démissionné ; le préavis de démission s’applique.']], vig: ['Si le salarié invoque un motif légitime, la présomption ne joue pas.'] },
  { id: 'essai', sec: 'rup', t: 'Rupture de la période d’essai', s: 'Rupture à l’initiative de l’employeur pendant l’essai, avec un délai de prévenance.', disc: false, tpl: ['essai'],
    steps: [['Vérifier la période d’essai', 'Prévue au contrat, durée et renouvellement conformes (L. 1221-19 à L. 1221-21).'], ['Délai de prévenance', '24 heures en deçà de 8 jours de présence, 48 heures entre 8 jours et 1 mois, 2 semaines après 1 mois, 1 mois après 3 mois (L. 1221-25).'], ['Notification', 'Écrite de préférence, avant la fin de l’essai.']], vig: ['Un motif disciplinaire impose la procédure disciplinaire ; un motif discriminatoire rend la rupture nulle.'] },
  { id: 'rc', sec: 'rup', t: 'Rupture conventionnelle', s: 'Rupture d’un commun accord d’un CDI, homologuée par l’administration.', disc: false, tpl: ['conv_rc'],
    steps: [['Entretien(s)', 'Un ou plusieurs entretiens, avec possibilité d’assistance.'], ['Convention', 'Signée via le téléservice TéléRC : date de fin, indemnité au moins égale à l’indemnité légale.'], ['Rétractation', '15 jours calendaires pour chaque partie.'], ['Homologation', 'Demande à la DREETS, qui dispose de 15 jours ouvrables pour se prononcer ; à défaut, homologation implicite.']], vig: ['Salarié protégé : autorisation de l’inspection du travail.'] },
  { id: 'dem', sec: 'rup', t: 'Démission', s: 'Volonté claire et non équivoque du salarié de rompre son contrat.', disc: false, tpl: ['acc_dem', 'cert', 'stc'],
    steps: [['Réception', 'Accuser réception et confirmer la date de fin de préavis.'], ['Préavis', 'Selon la convention collective (Syntec : 1 à 3 mois selon la catégorie) ; dispense possible.'], ['Fin de contrat', 'Remise des documents de fin de contrat.']], vig: ['Une démission donnée sous le coup de l’émotion ou sous pression peut être contestée.'] },
  { id: 'fin', sec: 'doc', t: 'Documents de fin de contrat', s: 'À remettre au salarié à la fin du contrat, quel qu’en soit le motif.', disc: false, tpl: ['cert', 'stc'],
    steps: [['Certificat de travail', 'Dates d’entrée et de sortie, emplois occupés (D. 1234-6).'], ['Attestation France Travail', 'Transmise par voie dématérialisée (R. 1234-9).'], ['Reçu pour solde de tout compte', 'Inventaire des sommes versées ; il peut être dénoncé dans les 6 mois suivant sa signature (L. 1234-20).']], vig: [] },
  { id: 'visite', sec: 'doc', t: 'Visite médicale de reprise', s: 'Obligatoire après certaines absences, au plus tard 8 jours après la reprise.', disc: false, tpl: ['visite'],
    steps: [['Cas concernés', 'Après un congé de maternité, une maladie professionnelle, un arrêt d’au moins 30 jours pour accident du travail ou d’au moins 60 jours pour maladie ou accident non professionnel (R. 4624-31).'], ['Organisation', 'Saisir le service de prévention et de santé au travail dès que la date de reprise est connue.']], vig: [] },
  { id: 'avenant', sec: 'doc', t: 'Avenant au contrat de travail', s: 'Modification d’un élément du contrat (poste, rémunération, temps de travail) avec l’accord du salarié.', disc: false, tpl: ['avenant'],
    steps: [['Accord du salarié', 'Toute modification d’un élément essentiel du contrat requiert son accord écrit.'], ['Rédaction', 'Préciser l’élément modifié, la date d’effet et la mention que les autres clauses restent inchangées.']], vig: [] }
];

/* ---------------- modèles de courrier ---------------- */
const MODE = { lrar: 'Lettre recommandée avec avis de réception', mp: 'Remise en main propre contre décharge', mail: 'Courrier électronique' };
const TPL = {
  conv_lic: { t: 'Convocation à un entretien préalable à un éventuel licenciement', f: ['dateEnt', 'heure', 'lieu', 'mapc'], mode: 'lrar' },
  conv_san: { t: 'Convocation à un entretien préalable à une sanction disciplinaire', f: ['dateEnt', 'heure', 'lieu', 'faits'], mode: 'lrar' },
  conv_eco: { t: 'Convocation à un entretien préalable à un licenciement pour motif économique', f: ['dateEnt', 'heure', 'lieu'], mode: 'lrar' },
  conv_rc: { t: 'Invitation à un entretien sur une rupture conventionnelle', f: ['dateEnt', 'heure', 'lieu'], mode: 'mp' },
  lic_cr: { t: 'Notification de licenciement pour cause réelle et sérieuse', f: ['dateEnt', 'faits', 'dateFaits', 'expl', 'dispense'], mode: 'lrar' },
  lic_fg: { t: 'Notification de licenciement pour faute grave', f: ['dateEnt', 'faits', 'dateFaits', 'expl', 'mapc'], mode: 'lrar' },
  lic_fl: { t: 'Notification de licenciement pour faute lourde', f: ['dateEnt', 'faits', 'dateFaits', 'expl', 'mapc'], mode: 'lrar' },
  lic_ip: { t: 'Notification de licenciement pour insuffisance professionnelle', f: ['dateEnt', 'faits', 'expl', 'dispense'], mode: 'lrar' },
  lic_in: { t: 'Notification de licenciement pour inaptitude et impossibilité de reclassement', f: ['dateEnt', 'dateAvis', 'origine'], mode: 'lrar' },
  lic_eco: { t: 'Notification de licenciement pour motif économique', f: ['dateEnt', 'motifEco', 'csp'], mode: 'lrar' },
  reclass: { t: 'Information sur l’impossibilité de reclassement', f: ['dateAvis', 'postes'], mode: 'lrar' },
  avert: { t: 'Avertissement', f: ['faits', 'dateFaits'], mode: 'mp' },
  blame: { t: 'Blâme', f: ['faits', 'dateFaits'], mode: 'mp' },
  map_disc: { t: 'Notification de mise à pied disciplinaire', f: ['dateEnt', 'faits', 'dateFaits', 'mapDu', 'mapJours'], mode: 'lrar' },
  map_cons: { t: 'Notification de mise à pied conservatoire', f: ['faits', 'dateFaits'], mode: 'mp' },
  retro: { t: 'Proposition de rétrogradation disciplinaire', f: ['dateEnt', 'faits', 'newPoste', 'newSal'], mode: 'lrar' },
  rappel: { t: 'Rappel des règles applicables', f: ['faits'], mode: 'mp' },
  mise_dem: { t: 'Mise en demeure de justifier votre absence et de reprendre votre poste', f: ['dateAbs', 'delai'], mode: 'lrar' },
  essai: { t: 'Rupture de la période d’essai', f: ['prevenance'], mode: 'mp' },
  acc_dem: { t: 'Accusé de réception de votre démission', f: ['dateDem', 'dispense'], mode: 'mp' },
  cert: { t: 'Certificat de travail', f: ['dateSortie'], mode: 'mp', noObj: true },
  stc: { t: 'Reçu pour solde de tout compte', f: ['dateSortie', 'montant'], mode: 'mp', noObj: true },
  visite: { t: 'Convocation à la visite médicale de reprise', f: ['dateEnt', 'heure', 'lieu'], mode: 'mp' },
  avenant: { t: 'Avenant au contrat de travail', f: ['newPoste', 'newSal', 'dateEffet'], mode: 'mp', noObj: true }
};
const FLD = { dateEnt: ['Date de l’entretien', 'date'], heure: ['Heure', 'time'], lieu: ['Lieu', 'text'], faits: ['Faits reprochés ou situation', 'area'], dateFaits: ['Date des faits', 'date'], expl: ['Explications du salarié lors de l’entretien', 'area'], mapc: ['Mise à pied conservatoire', 'check'], dispense: ['Dispense de préavis', 'check'], dateAvis: ['Date de l’avis d’inaptitude', 'date'], origine: ['Origine de l’inaptitude', 'sel', [['np', 'non professionnelle'], ['pro', 'professionnelle']]], motifEco: ['Motif économique', 'area'], csp: ['Contrat de sécurisation professionnelle proposé', 'check'], postes: ['Recherches de reclassement effectuées', 'area'], mapDu: ['Début de la mise à pied', 'date'], mapJours: ['Durée (jours)', 'number'], newPoste: ['Nouveau poste', 'text'], newSal: ['Nouvelle rémunération brute mensuelle (€)', 'number'], dateAbs: ['Absence depuis le', 'date'], delai: ['Délai accordé (jours, 15 minimum)', 'number'], prevenance: ['Délai de prévenance', 'text'], dateDem: ['Date de réception de la démission', 'date'], dateSortie: ['Date de fin du contrat', 'date'], montant: ['Montant du solde (€)', 'number'], dateEffet: ['Date d’effet', 'date'] };
function defaults(c, tid) {
  const T = TODAY(), sent = nextOuvrable(T), ent = addJO(addD(sent, 1), 5), pre = preavis(c, T), a = yrs(c.date_embauche, T), dpres = a < 8 / 365 ? '24 heures' : a < 1 / 12 ? '48 heures' : a < .25 ? '2 semaines' : '1 mois';
  return { dateEnt: ent, heure: '10:00', lieu: CO.a1 + ', ' + CO.a2 + ' (salle Concorde)', faits: '', dateFaits: addD(T, -7), expl: '', mapc: tid === 'lic_fg' || tid === 'lic_fl', dispense: false, dateAvis: addD(T, -20), origine: 'np', motifEco: '', csp: true, postes: '', mapDu: addJO(T, 3), mapJours: 3, newPoste: c.intitule_poste || '', newSal: c.salaire_brut_mensuel || '', dateAbs: addD(T, -5), delai: 15, prevenance: dpres, dateDem: T, dateSortie: addM(T, pre.m || 1), montant: '', dateEffet: addM(T.slice(0, 7) + '-01', 1) };
}
function body(tid, c, d) {
  const M = civ(c), P = preavis(c, d.dateSortie || TODAY()), ind = indLegale(c, TODAY()), facts = (d.faits || '[décrire précisément les faits : dates, lieux, personnes, conséquences]').trim(), assist = 'Vous pourrez vous faire assister lors de cet entretien par une personne de votre choix appartenant au personnel de l’entreprise.';
  const ent = `l’entretien préalable qui s’est tenu le ${frL(d.dateEnt)}`, expl = d.expl ? ` Les explications que vous nous avez fournies (${d.expl.trim()}) ne nous ont pas permis de modifier notre appréciation des faits.` : ' Les explications recueillies au cours de cet entretien ne nous ont pas permis de modifier notre appréciation des faits.';
  const mapcTxt = d.mapc ? ' Compte tenu de la gravité des faits, nous vous notifions par la présente une mise à pied à titre conservatoire, à effet immédiat, dans l’attente de la décision à intervenir.' : '';
  const L = {
    conv_lic: [`Nous sommes amenés à envisager à votre égard une mesure de licenciement.`, `Conformément aux articles L. 1232-2 et suivants du Code du travail, nous vous convoquons à un entretien préalable qui se tiendra le ${frL(d.dateEnt)} à ${d.heure || '…'}, ${d.lieu || '…'}.${mapcTxt}`, `Au cours de cet entretien, nous vous exposerons les motifs de la décision envisagée et recueillerons vos explications.`, assist],
    conv_san: [`Nous envisageons de prendre à votre égard une sanction disciplinaire${d.faits ? ' en raison des faits suivants : ' + facts : ''}.`, `Nous vous convoquons à un entretien préalable qui se tiendra le ${frL(d.dateEnt)} à ${d.heure || '…'}, ${d.lieu || '…'}, conformément à l’article L. 1332-2 du Code du travail.`, `Au cours de cet entretien, nous vous indiquerons le motif de la sanction envisagée et recueillerons vos explications.`, assist],
    conv_eco: [`Nous sommes amenés à envisager votre licenciement pour motif économique.`, `Nous vous convoquons à un entretien préalable qui se tiendra le ${frL(d.dateEnt)} à ${d.heure || '…'}, ${d.lieu || '…'}. Nous vous exposerons les raisons de la mesure envisagée, les recherches de reclassement effectuées, et vous remettrons la documentation relative au contrat de sécurisation professionnelle.`, assist],
    conv_rc: [`Comme évoqué, nous vous proposons d’échanger sur une éventuelle rupture conventionnelle de votre contrat de travail, dans les conditions prévues aux articles L. 1237-11 et suivants du Code du travail.`, `Nous vous invitons à un entretien le ${frL(d.dateEnt)} à ${d.heure || '…'}, ${d.lieu || '…'}. Vous pouvez vous y faire assister par une personne de votre choix appartenant au personnel de l’entreprise.`, `Cet entretien n’engage aucune des parties : la rupture conventionnelle suppose l’accord libre de chacune d’elles.`],
    lic_cr: [`Nous faisons suite à ${ent}, auquel nous vous avions convoqué(e).`, `Nous vous notifions par la présente votre licenciement pour cause réelle et sérieuse, pour les motifs suivants : ${facts}${d.dateFaits ? ' (faits du ' + frL(d.dateFaits) + ')' : ''}.${expl}`, `Votre préavis, d’une durée de ${P.t}, débutera à la date de première présentation de cette lettre.${d.dispense ? ' Nous vous dispensons de l’exécuter ; il vous sera néanmoins rémunéré.' : ''}`, `Au terme de votre contrat, vous recevrez votre certificat de travail, votre attestation France Travail et votre reçu pour solde de tout compte, comprenant notamment l’indemnité de licenciement${ind ? ' (indemnité légale estimée à ' + eur(ind) + ')' : ''} et l’indemnité compensatrice de congés payés.`, `Vous pouvez, dans les 15 jours suivant la notification de cette lettre, demander des précisions sur les motifs de votre licenciement (article R. 1232-13 du Code du travail).`],
    lic_fg: [`Nous faisons suite à ${ent}, auquel nous vous avions convoqué(e).`, `Nous vous notifions par la présente votre licenciement pour faute grave, pour les motifs suivants : ${facts}${d.dateFaits ? ' (faits du ' + frL(d.dateFaits) + ')' : ''}.${expl}`, `Ces faits rendent impossible votre maintien dans l’entreprise, y compris pendant la durée d’un préavis. Votre licenciement prend donc effet à la date d’envoi de cette lettre, sans préavis ni indemnité de licenciement.${d.mapc ? ' La période de mise à pied conservatoire ne vous sera pas rémunérée.' : ''}`, `Vous percevrez l’indemnité compensatrice de congés payés acquis, et recevrez votre certificat de travail, votre attestation France Travail et votre reçu pour solde de tout compte.`, `Vous pouvez, dans les 15 jours suivant la notification de cette lettre, demander des précisions sur les motifs de votre licenciement (article R. 1232-13 du Code du travail).`],
    lic_fl: [`Nous faisons suite à ${ent}, auquel nous vous avions convoqué(e).`, `Nous vous notifions par la présente votre licenciement pour faute lourde, pour les motifs suivants : ${facts}${d.dateFaits ? ' (faits du ' + frL(d.dateFaits) + ')' : ''}. Ces agissements traduisent une intention de nuire à l’entreprise.${expl}`, `Votre licenciement prend effet à la date d’envoi de cette lettre, sans préavis ni indemnité de licenciement.${d.mapc ? ' La période de mise à pied conservatoire ne vous sera pas rémunérée.' : ''} Vous percevrez l’indemnité compensatrice de congés payés acquis.`, `Vous pouvez, dans les 15 jours suivant la notification de cette lettre, demander des précisions sur les motifs de votre licenciement (article R. 1232-13 du Code du travail).`],
    lic_ip: [`Nous faisons suite à ${ent}, auquel nous vous avions convoqué(e).`, `Nous vous notifions votre licenciement pour insuffisance professionnelle. Malgré l’accompagnement mis en place, nous constatons les insuffisances suivantes dans l’exercice de vos fonctions de ${c.intitule_poste || '…'} : ${facts}.${expl}`, `Votre préavis, d’une durée de ${P.t}, débutera à la date de première présentation de cette lettre.${d.dispense ? ' Nous vous dispensons de l’exécuter ; il vous sera néanmoins rémunéré.' : ''} Vous percevrez l’indemnité de licenciement${ind ? ' (indemnité légale estimée à ' + eur(ind) + ')' : ''}.`, `Vous pouvez, dans les 15 jours suivant la notification de cette lettre, demander des précisions sur les motifs de votre licenciement (article R. 1232-13 du Code du travail).`],
    lic_in: [`Nous faisons suite à ${ent}.`, `Par avis du ${frL(d.dateAvis)}, le médecin du travail vous a déclaré(e) inapte à votre poste de ${c.intitule_poste || '…'}. Nos recherches de reclassement, menées après consultation du comité social et économique, n’ont pas permis de vous proposer un emploi compatible avec ses préconisations, comme nous vous l’avons indiqué par écrit.`, `Nous vous notifions en conséquence votre licenciement pour inaptitude ${d.origine === 'pro' ? 'd’origine professionnelle' : 'd’origine non professionnelle'} et impossibilité de reclassement.`, d.origine === 'pro' ? `Vous percevrez une indemnité spéciale de licenciement égale au double de l’indemnité légale${ind ? ' (soit ' + eur(ind * 2) + ' environ)' : ''} ainsi qu’une indemnité compensatrice d’un montant égal à l’indemnité de préavis (article L. 1226-14 du Code du travail).` : `Votre préavis ne pouvant être exécuté, il ne sera pas rémunéré. Vous percevrez l’indemnité de licenciement${ind ? ' (indemnité légale estimée à ' + eur(ind) + ')' : ''}.`],
    lic_eco: [`Nous faisons suite à l’entretien préalable du ${frL(d.dateEnt)}.`, `Nous vous notifions votre licenciement pour motif économique, en raison de : ${(d.motifEco || '[exposer le motif économique et son incidence sur votre emploi]').trim()}. Cette situation entraîne la suppression de votre poste de ${c.intitule_poste || '…'}.`, `Malgré nos recherches, aucune solution de reclassement n’a pu être trouvée.`, d.csp ? `Nous vous rappelons que vous disposez d’un délai de 21 jours à compter de la remise de la documentation pour adhérer au contrat de sécurisation professionnelle. En cas d’adhésion, votre contrat sera rompu d’un commun accord à l’expiration de ce délai.` : `Votre préavis, d’une durée de ${P.t}, débutera à la date de première présentation de cette lettre.`, `Vous bénéficiez d’une priorité de réembauche pendant un an à compter de la fin de votre contrat, si vous en faites la demande (article L. 1233-45 du Code du travail).`],
    reclass: [`Par avis du ${frL(d.dateAvis)}, le médecin du travail vous a déclaré(e) inapte à votre poste.`, `Nous avons recherché un poste compatible avec ses préconisations, après consultation du comité social et économique : ${(d.postes || '[détailler les postes étudiés et les raisons de leur incompatibilité]').trim()}.`, `Nous sommes au regret de vous informer qu’aucun reclassement n’est possible. Conformément aux articles L. 1226-2-1 et L. 1226-12 du Code du travail, nous vous faisons connaître par écrit les motifs qui s’opposent à votre reclassement.`],
    avert: [`Nous avons constaté les faits suivants${d.dateFaits ? ', le ' + frL(d.dateFaits) : ''} : ${facts}.`, `Ce comportement est contraire à vos obligations professionnelles et aux règles applicables dans l’entreprise.`, `Nous vous notifions en conséquence un avertissement, qui sera versé à votre dossier personnel. Nous vous demandons de veiller à ce que de tels faits ne se reproduisent pas ; à défaut, nous pourrions être amenés à prendre une sanction plus importante.`],
    blame: [`Les faits suivants${d.dateFaits ? ', survenus le ' + frL(d.dateFaits) : ''}, ont été portés à notre connaissance : ${facts}.`, `Nous vous adressons, par la présente, un blâme, conformément à l’échelle des sanctions prévue par le règlement intérieur. Il sera versé à votre dossier personnel.`],
    map_disc: [`Nous faisons suite à ${ent}.`, `En raison des faits suivants${d.dateFaits ? ', survenus le ' + frL(d.dateFaits) : ''} : ${facts}, nous vous notifions une mise à pied disciplinaire de ${d.mapJours || '…'} jour(s), du ${frL(d.mapDu)} au ${frL(addD(d.mapDu || TODAY(), Math.max(0, (+d.mapJours || 1) - 1)))} inclus, conformément au règlement intérieur.`, `Pendant cette période, votre contrat de travail est suspendu et votre rémunération ne vous sera pas versée. Vous reprendrez votre poste à l’issue de la mise à pied.`],
    map_cons: [`En raison des faits suivants${d.dateFaits ? ', survenus le ' + frL(d.dateFaits) : ''} : ${facts}, nous vous notifions votre mise à pied à titre conservatoire, à effet immédiat.`, `Cette mesure n’est pas une sanction : elle est prise dans l’attente de la décision définitive, dans le cadre d’une procédure disciplinaire pouvant aller jusqu’au licenciement. Vous recevrez sans délai une convocation à un entretien préalable.`, `Pendant cette période, vous ne devez pas vous présenter sur votre lieu de travail.`],
    retro: [`Nous faisons suite à ${ent}.`, `En raison des faits suivants : ${facts}, nous envisageons de prononcer à votre encontre une rétrogradation disciplinaire au poste de ${d.newPoste || '…'}${d.newSal ? ', avec une rémunération brute mensuelle de ' + eur(d.newSal) : ''}.`, `Cette mesure modifiant votre contrat de travail, elle ne peut être mise en œuvre qu’avec votre accord. Vous êtes libre de la refuser ; dans ce cas, nous pourrions envisager une autre sanction, après un nouvel entretien préalable.`, `Nous vous remercions de nous faire connaître votre réponse par écrit dans un délai de 15 jours.`],
    rappel: [`Nous souhaitons revenir avec vous sur la situation suivante : ${facts}.`, `Nous vous rappelons les règles applicables et nos attentes à ce sujet. Votre manager et le service des ressources humaines restent à votre disposition pour vous accompagner.`, `Ce courrier n’a pas de caractère disciplinaire.`],
    mise_dem: [`Nous constatons votre absence à votre poste depuis le ${frL(d.dateAbs)}, sans justificatif ni nouvelles de votre part.`, `Conformément à l’article L. 1237-1-1 du Code du travail, nous vous mettons en demeure de justifier votre absence et de reprendre votre poste au plus tard le ${frL(addD(TODAY(), Math.max(15, +d.delai || 15)))}.`, `À défaut de reprise du travail dans ce délai, et sauf motif légitime (raisons médicales, exercice du droit de retrait ou du droit de grève, refus d’exécuter une instruction contraire à la réglementation, modification du contrat de travail à l’initiative de l’employeur), vous serez présumé(e) avoir démissionné à l’expiration de ce délai.`, `Si vous entendez vous prévaloir d’un motif légitime, nous vous remercions de nous l’indiquer dans votre réponse.`],
    essai: [`Nous vous informons de notre décision de mettre fin à votre période d’essai.`, `Conformément à l’article L. 1221-25 du Code du travail, un délai de prévenance de ${d.prevenance || '…'} s’applique à compter de la remise de ce courrier.`, `Vous recevrez à l’issue de votre contrat votre certificat de travail, votre attestation France Travail et votre reçu pour solde de tout compte.`],
    acc_dem: [`Nous accusons réception de votre démission, reçue le ${frL(d.dateDem)}.`, `Votre préavis, d’une durée de ${P.t.replace(/ \(.*\)/, '')}, prendra fin le ${frL(d.dateSortie)}.${d.dispense ? ' À votre demande, nous vous dispensons de l’exécuter : votre contrat prendra fin à la date d’envoi de ce courrier.' : ''}`, `Vous recevrez à l’issue de votre contrat votre certificat de travail, votre attestation France Travail et votre reçu pour solde de tout compte.`],
    cert: [`Nous soussignés ${CO.n}, ${CO.a1}, ${CO.a2}, ${CO.siret}, certifions avoir employé ${M} ${nm(c)}, né(e) le ${frL(c.date_naissance)}, du ${frL(c.date_embauche)} au ${frL(d.dateSortie)}, en qualité de ${c.intitule_poste || '…'} (${c.niveau_classification || ''}).`, `${M} ${(c.nom || '').toUpperCase()} nous quitte libre de tout engagement.`, `Certificat délivré pour servir et valoir ce que de droit.`],
    stc: [`Je soussigné(e) ${M} ${nm(c)}, reconnais avoir reçu de la société ${CO.n}, pour solde de tout compte, la somme de ${d.montant ? eur(d.montant) : '[montant] €'}, en paiement des salaires, accessoires du salaire et indemnités de toute nature dus au titre de l’exécution et de la cessation de mon contrat de travail, ayant pris fin le ${frL(d.dateSortie)}.`, `Le détail des sommes figure sur le bulletin de paie annexé.`, `Ce reçu, établi en double exemplaire dont un m’a été remis, peut être dénoncé dans les 6 mois qui suivent sa signature, délai au-delà duquel il devient libératoire pour l’employeur pour les sommes qui y sont mentionnées (article L. 1234-20 du Code du travail).`],
    visite: [`À la suite de votre absence, vous devez bénéficier d’une visite médicale de reprise auprès du service de prévention et de santé au travail (article R. 4624-31 du Code du travail).`, `Ce rendez-vous est fixé le ${frL(d.dateEnt)} à ${d.heure || '…'}, ${d.lieu || '…'}. Le temps de la visite est considéré comme du temps de travail.`],
    avenant: [`Entre ${CO.n}, ${CO.a1}, ${CO.a2}, représentée par ${CO.sig}, ${CO.sigT}, et ${M} ${nm(c)}, il est convenu ce qui suit.`, `Article 1 : à compter du ${frL(d.dateEffet)}, ${M} ${(c.nom || '').toUpperCase()} occupera le poste de ${d.newPoste || '…'}${d.newSal ? ', moyennant une rémunération brute mensuelle de ' + eur(d.newSal) : ''}.`, `Article 2 : les autres clauses du contrat de travail demeurent inchangées.`, `Fait en deux exemplaires originaux, dont un remis au salarié.`]
  };
  return L[tid] || [];
}

/* ---------------- état ---------------- */
const st = { tab: 'dos', proc: null, tpl: null, cid: null, d: {}, mode: null, q: '', sec: 'lic', caseId: null };
const ensure = () => { const d = DB(); if (!d.gp || typeof d.gp !== 'object') d.gp = { cases: [], letters: [] }; d.gp.cases = d.gp.cases || []; d.gp.letters = d.gp.letters || []; };
const G = () => DB().gp;

/* ---------------- rendu d'une lettre ---------------- */
function letterHTML(tid, c, d, mode, forPrint) {
  const T = TPL[tid], P = body(tid, c, d), M = civ(c), date = TODAY(), m = mode || T.mode, ref = d.ref || '';
  const isDoc = T.noObj;
  return `<div class="gp-letter${forPrint ? ' pr' : ''}">
  <div class="gp-lh"><div><b>${CO.n}</b><br>${CO.a1}<br>${CO.a2}<br><small>${CO.siret}</small></div>${isDoc ? '' : `<div class="gp-to"><b>${M} ${esc(nm(c))}</b><br>${esc(c.adresse || '[adresse]')}<br>${esc(c.ville || '[code postal et ville]')}</div>`}</div>
  <div class="gp-meta">${isDoc ? `<h2 class="gp-dt">${esc(T.t.toUpperCase())}</h2>` : `<div>${esc(CO.ville)}, le ${frL(date)}</div><div><b>${esc(MODE[m])}</b>${m === 'lrar' ? ` n° ${esc(ref || '1A … … … … …')}` : ''}</div><div><b>Objet :</b> ${esc(T.t)}</div>`}</div>
  ${isDoc ? '' : `<p>${M},</p>`}
  ${P.map(x => `<p>${esc(x)}</p>`).join('')}
  ${isDoc ? '' : `<p>Nous vous prions d’agréer, ${M}, l’expression de nos salutations distinguées.</p>`}
  <div class="gp-sig">${tid === 'stc' ? `<div>Fait à ${esc(CO.ville)}, le ${frL(date)}<br><br>Signature du salarié, précédée de la mention « pour solde de tout compte » :<br><br><br></div>` : `<div>${isDoc ? `Fait à ${esc(CO.ville)}, le ${frL(date)}<br>` : ''}<b>${CO.sig}</b><br>${CO.sigT}</div>`}</div>
  ${m === 'mp' && !isDoc ? `<div class="gp-dech">Remis en main propre contre décharge le ……………………<br>Signature du salarié :</div>` : ''}
  </div>`;
}
const LCSS = `.gp-letter{font-family:Georgia,'Times New Roman',serif;font-size:12.5pt;line-height:1.55;color:#111;background:#fff;padding:48px 56px;max-width:800px;margin:0 auto}
.gp-letter p{margin:0 0 12px;text-align:justify}.gp-lh{display:flex;justify-content:space-between;gap:24px;margin-bottom:28px;font-size:11pt}.gp-lh small{color:#555}.gp-to{margin-top:56px;min-width:240px}
.gp-meta{margin-bottom:20px;font-size:11pt;display:flex;flex-direction:column;gap:4px}.gp-dt{font-size:15pt;text-align:center;letter-spacing:.04em;margin:8px 0 18px}
.gp-sig{display:flex;justify-content:flex-end;margin-top:28px}.gp-sig>div{min-width:260px}.gp-dech{margin-top:36px;border-top:1px dashed #999;padding-top:10px;font-size:11pt}
@media print{@page{size:A4;margin:16mm}.gp-letter{padding:0;max-width:none}}`;

/* ---------------- vues ---------------- */
function headTabs() { return `<div class="gp-tabs" role="tablist">${[['dos', 'Dossiers collaborateurs'], ['adm', 'Gestion administrative'], ['cas', 'Procédures en cours']].filter(t => t[0] === 'dos' || isRH()).map(([k, l]) => `<button type="button" role="tab" aria-selected="${st.tab === k}" class="${st.tab === k ? 'on' : ''}" data-gp="tab" data-id="${k}">${esc(l)}${k === 'cas' ? (() => { const n = G().cases.filter(x => x.st !== 'Clôturée').length; return n ? ` <span class="gp-cnt">${n}</span>` : ''; })() : ''}</button>`).join('')}</div>`; }
function admV() {
  if (st.tpl) return editorV();
  if (st.proc) return procV(PROC.find(p => p.id === st.proc));
  const L = PROC.filter(p => p.sec === st.sec && (!st.q || norm(p.t + ' ' + p.s).includes(norm(st.q))));
  return `<div class="gp-intro"><div><b>Gestion administrative</b><span>Chaque procédure est expliquée étape par étape, avec les délais légaux et les courriers à envoyer. Les modèles se remplissent automatiquement avec le dossier du collaborateur, puis s’impriment, se téléchargent ou s’envoient à son adresse. Modèles pédagogiques : faites-les valider par le service juridique et vérifiez votre convention collective et votre règlement intérieur.</span></div></div>
  <div class="gp-bar"><div class="gp-seg">${SEC.map(([k, l]) => `<button type="button" class="${st.sec === k ? 'on' : ''}" data-gp="sec" data-id="${k}">${esc(l)} <small>${PROC.filter(p => p.sec === k).length}</small></button>`).join('')}</div><input data-gpf="q" value="${esc(st.q)}" placeholder="Rechercher une procédure…" aria-label="Rechercher"></div>
  <div class="gp-cards">${L.map(p => `<button type="button" class="gp-card" data-gp="proc" data-id="${p.id}"><span class="gp-ct">${p.disc ? badge('Disciplinaire', 'w') : badge(p.sec === 'lic' ? 'Non disciplinaire' : SEC.find(s => s[0] === p.sec)[1], 'i')}</span><b>${esc(p.t)}</b><small>${esc(p.s)}</small><span class="gp-cf">${p.steps.length} étapes · ${p.tpl.length} modèle(s)</span></button>`).join('')}</div>
  <section class="gp-panel"><h3>Tous les modèles de courrier</h3><div class="gp-tl">${Object.entries(TPL).map(([k, t]) => `<button type="button" class="gp-chip" data-gp="tpl" data-id="${k}">${esc(t.t)}</button>`).join('')}</div></section>`;
}
function delays(p, d) {
  const T = TODAY(), sent = nextOuvrable(T), pres = addD(sent, 1), ent = d && d.dateEnt ? d.dateEnt : addJO(pres, 5);
  const R = [];
  if (p.disc) R.push(['Prescription des faits', d && d.dateFaits ? 'procédure à engager avant le ' + frL(addM(d.dateFaits, 2)) : 'engager la procédure dans les 2 mois suivant la connaissance des faits']);
  if (/^lic|map_disc|retro/.test(p.id)) { R.push(['Entretien préalable', 'au plus tôt le ' + frL(addJO(pres, 5)) + ' si la convocation part le ' + frL(sent)]); R.push(['Notification', p.id === 'lic_eco' ? 'au plus tôt le ' + frL(addJO(ent, 7)) + ' (7 jours ouvrables après l’entretien)' : 'entre le ' + frL(addJO(ent, 2)) + (p.disc ? ' et le ' + frL(addM(ent, 1)) : '') + ' pour un entretien le ' + frL(ent)]); }
  if (p.id === 'abandon') R.push(['Fin du délai de la mise en demeure', 'au plus tôt le ' + frL(addD(T, 15))]);
  if (p.id === 'rc') R.push(['Calendrier indicatif', 'rétractation jusqu’au ' + frL(addD(T, 15)) + ' si signature aujourd’hui, puis instruction de 15 jours ouvrables']);
  return R;
}
function procV(p) {
  const c = C(st.cid), R = delays(p, null);
  return `<div class="gp-bar">${B('← Toutes les procédures', 'back', '', 'ghost')}<span class="gp-sp"></span>${B(svg('M12 5v14M5 12h14', 14) + ' Ouvrir un dossier de procédure', 'newcase', p.id)}</div>
  <div class="gp-pg"><section class="gp-panel"><span class="gp-ct">${p.disc ? badge('Procédure disciplinaire', 'w') : badge(SEC.find(s => s[0] === p.sec)[1], 'i')}</span><h2 class="gp-h2">${esc(p.t)}</h2><p class="gp-mut">${esc(p.s)}</p>
  <ol class="gp-steps">${p.steps.map(([t, x], i) => `<li><span class="gp-sn">${i + 1}</span><div><b>${esc(t)}</b><p>${esc(x)}</p></div></li>`).join('')}</ol>
  ${p.vig.length ? `<div class="gp-vig"><b>Points de vigilance</b><ul>${p.vig.map(v => `<li>${esc(v)}</li>`).join('')}</ul></div>` : ''}</section>
  <div class="gp-side"><section class="gp-panel"><h3>Délais calculés</h3><p class="gp-mut">Jours ouvrables : du lundi au samedi, hors dimanches et jours fériés.</p>${R.length ? `<dl class="gp-dl">${R.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : '<p class="gp-mut">Pas de délai légal particulier.</p>'}</section>
  <section class="gp-panel"><h3>Courriers de la procédure</h3><div class="gp-tl col">${p.tpl.map((k, i) => `<button type="button" class="gp-tpb" data-gp="tpl" data-id="${k}"><span>${i + 1}</span><b>${esc(TPL[k].t)}</b><small>${esc(MODE[TPL[k].mode])}</small></button>`).join('')}</div></section>
  ${c ? `<section class="gp-panel"><h3>Simulation pour ${esc(nm(c))}</h3>${simBox(c, p)}</section>` : `<section class="gp-panel"><h3>Indemnités et préavis</h3><p class="gp-mut">Choisissez un collaborateur dans un courrier pour calculer son préavis et son indemnité légale.</p></section>`}</div></div>`;
}
function simBox(c, p) {
  const a = yrs(c.date_embauche), P = preavis(c), ind = indLegale(c), noInd = p && /lic_fg|lic_fl/.test(p.id), pro = p && p.id === 'lic_in';
  return `<dl class="gp-dl"><dt>Ancienneté</dt><dd>${esc(ancTxt(a))}</dd><dt>Salaire de référence</dt><dd>${eur(c.salaire_brut_mensuel)} brut mensuel</dd><dt>Préavis</dt><dd>${noInd ? 'aucun (faute grave ou lourde)' : esc(P.t)}</dd><dt>Indemnité légale</dt><dd>${noInd ? 'non due' : a < 8 / 12 ? 'non due (moins de 8 mois d’ancienneté)' : eur(ind) + (pro ? ' ; doublée si l’inaptitude est d’origine professionnelle : ' + eur(ind * 2) : '')}</dd></dl><p class="gp-mut">Indemnité légale : 1/4 de mois de salaire par année jusqu’à 10 ans, 1/3 au-delà (R. 1234-2), sur le dernier salaire mensuel du dossier. Vérifier l’indemnité conventionnelle, si elle est plus favorable.</p>`;
}
function editorV() {
  const T = TPL[st.tpl], c = C(st.cid), P = st.proc && PROC.find(p => p.id === st.proc), people = DB().collabs.filter(isA).slice().sort((a, b) => (a.nom || '').localeCompare(b.nom || ''));
  const fld = k => { const [l, t, o] = FLD[k], v = st.d[k]; if (t === 'area') return `<label class="wide"><span>${esc(l)}</span><textarea data-gpf="d:${k}" rows="3">${esc(v || '')}</textarea></label>`; if (t === 'check') return `<label class="ck"><input type="checkbox" data-gpf="d:${k}" ${v ? 'checked' : ''}> ${esc(l)}</label>`; if (t === 'sel') return `<label><span>${esc(l)}</span><select data-gpf="d:${k}">${o.map(([a, b]) => `<option value="${a}"${v === a ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select></label>`; return `<label><span>${esc(l)}</span><input type="${t}" data-gpf="d:${k}" value="${esc(v ?? '')}"></label>`; };
  const warn = [];
  if (c && st.d.dateEnt && /^conv_(lic|san|eco)/.test(st.tpl)) { const min = addJO(addD(nextOuvrable(TODAY()), 1), 5); if (st.d.dateEnt < min) warn.push('Entretien trop proche : avec un envoi aujourd’hui, il ne peut pas avoir lieu avant le ' + frL(min) + ' (5 jours ouvrables après la présentation).'); }
  if (c && st.d.dateEnt && /^lic_|^map_disc|^retro/.test(st.tpl)) { const min = addJO(st.d.dateEnt, st.tpl === 'lic_eco' ? 7 : 2); if (TODAY() < min) warn.push('Notification trop tôt : elle ne peut pas partir avant le ' + frL(min) + '.'); if (P && P.disc && TODAY() > addM(st.d.dateEnt, 1)) warn.push('Plus d’un mois depuis l’entretien : la sanction disciplinaire ne peut plus être notifiée (L. 1332-2).'); }
  if (c && st.d.dateFaits && TPL[st.tpl] && /avert|blame|map_|conv_san|lic_(cr|fg|fl)|retro/.test(st.tpl) && st.d.dateFaits < addM(TODAY(), -2)) warn.push('Faits datant de plus de 2 mois : vérifier la date de connaissance par l’employeur (prescription, L. 1332-4).');
  if (st.tpl === 'mise_dem' && (+st.d.delai || 0) < 15) warn.push('Le délai accordé doit être d’au moins 15 jours (R. 1237-13).');
  if (c && !c.adresse) warn.push('Adresse absente du dossier : complétez-la avant l’envoi.');
  return `<div class="gp-bar">${B('← ' + (st.proc ? 'Retour à la procédure' : 'Toutes les procédures'), 'backtpl', '', 'ghost')}<span class="gp-sp"></span>${c ? B(svg('M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z', 14) + ' Imprimer', 'print', '', 'ghost') + B(svg('M12 3v12M7 10l5 5 5-5M4 19h16', 14) + ' Word', 'word', '', 'ghost') + B(svg('M12 3v12M7 10l5 5 5-5M4 19h16', 14) + ' PDF', 'pdf', '', 'ghost') + B(svg('M22 2L11 13M22 2l-7 20-4-9-9-4z', 14) + ' Envoyer au collaborateur', 'send') : ''}</div>
  <div class="gp-ed"><section class="gp-panel gp-form"><h3>${esc(T.t)}</h3>
  <label class="wide"><span>Collaborateur</span><select data-gpf="cid"><option value="">— Choisir —</option>${people.map(x => `<option value="${x.id}"${st.cid == x.id ? ' selected' : ''}>${esc(nm(x))} · ${esc(x.matricule || '')} · ${esc(x.intitule_poste || '')}</option>`).join('')}</select></label>
  ${c ? `<div class="wide gp-dos"><b>${esc(nm(c))}</b><small>${esc(c.adresse || 'adresse non renseignée')}, ${esc(c.ville || '')}<br>${esc(c.intitule_poste || '')} · ${esc(SVC[c.code_service] || c.code_service || '')} · ${esc(c.type_contrat || '')} · entrée le ${fr(c.date_embauche)} (${esc(ancTxt(yrs(c.date_embauche)))})</small>${B('Ouvrir le dossier', 'fiche', c.id, 'link sm')}</div>
  <label class="wide"><span>Mode d’envoi</span><select data-gpf="mode">${Object.entries(MODE).map(([k, l]) => `<option value="${k}"${(st.mode || T.mode) === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>${(st.mode || T.mode) === 'lrar' ? `<label class="wide"><span>Numéro de recommandé</span><input data-gpf="d:ref" value="${esc(st.d.ref || '')}" placeholder="1A 123 456 7890 1"></label>` : ''}
  ${T.f.map(fld).join('')}${warn.length ? `<div class="wide gp-warn">${warn.map(w => '⚠ ' + esc(w)).join('<br>')}</div>` : ''}${simBox(c, P)}` : '<p class="gp-mut wide">Choisissez un collaborateur : le courrier se remplit avec son dossier (identité, adresse, poste, ancienneté).</p>'}</section>
  <section class="gp-prev">${c ? letterHTML(st.tpl, c, st.d, st.mode) : '<div class="gp-empty">Aperçu du courrier</div>'}</section></div>`;
}
function casV() {
  const L = G().cases.slice().sort((a, b) => (a.st === 'Clôturée') - (b.st === 'Clôturée') || b.at.localeCompare(a.at));
  return `<div class="gp-intro"><div><b>Procédures en cours</b><span>Suivi des dossiers ouverts : étapes, courriers envoyés et prochaines échéances légales.</span></div></div>
  ${L.length ? L.map(x => { const p = PROC.find(q => q.id === x.proc), c = C(x.cid), done = x.done || []; return `<section class="gp-panel gp-case"><div class="gp-ch"><div><b>${esc(p.t)}</b><small>${esc(nm(c))} · ouvert le ${frT(x.at)} par ${esc(x.by)}</small></div>${x.st === 'Clôturée' ? badge('Clôturée', 'g') : badge('En cours', 'w')}</div>
  <ol class="gp-trk">${p.steps.map(([t], i) => `<li class="${done.includes(i) ? 'ok' : ''}"><button type="button" data-gp="stepok" data-id="${x.id}:${i}" ${x.st === 'Clôturée' ? 'disabled' : ''}>${done.includes(i) ? '✓' : i + 1}</button><span>${esc(t)}</span></li>`).join('')}</ol>
  ${(x.letters || []).length ? `<div class="gp-lts">${x.letters.map(l => `<span>${esc(TPL[l.tpl].t)} · ${esc(MODE[l.mode])}${l.ref ? ' n° ' + esc(l.ref) : ''} · ${frT(l.at)}</span>`).join('')}</div>` : ''}
  <div class="gp-ca">${p.tpl.map(k => B(esc(TPL[k].t), 'casetpl', x.id + ':' + k, 'sm ghost')).join('')}${x.st === 'Clôturée' ? '' : B('Clôturer', 'caseclose', x.id, 'sm link')}</div></section>`; }).join('') : '<section class="gp-panel"><p class="gp-mut">Aucune procédure ouverte. Ouvrez-en une depuis la Gestion administrative.</p></section>'}`;
}

/* ---------------- fichiers ---------------- */
const dl = (name, data, mime) => { const b = data instanceof Blob ? data : new Blob([data], { type: mime }); if (window.__EUN_SAVE) window.__EUN_SAVE(name, b); };
const fileBase = () => { const c = C(st.cid); return (TPL[st.tpl].t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').slice(0, 50) + '_' + (c ? (c.nom || '').normalize('NFD').replace(/[̀-ͯ]/g, '') : '') + '_' + TODAY()).replace(/_+/g, '_'); };
const docHTML = (inner, title) => `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{margin:0;background:#fff}${LCSS}</style></head><body>${inner}</body></html>`;
function printLetter() {
  const c = C(st.cid); if (!c) return; const html = docHTML(letterHTML(st.tpl, c, st.d, st.mode, true), TPL[st.tpl].t);
  let f = document.getElementById('gp-print'); if (f) f.remove(); f = document.createElement('iframe'); f.id = 'gp-print'; f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  const w = f.contentWindow; w.document.open(); w.document.write(html); w.document.close();
  setTimeout(() => { try { w.focus(); w.print(); } catch (e) { toast('Impression bloquée par le navigateur : utilisez le téléchargement PDF ou Word.', 'w'); } }, 250);
}
function pdfLetter() {
  const X = window.__EUN_DECK, c = C(st.cid); if (!X || !X.pdf || !c) return null;
  const T = TPL[st.tpl], P = body(st.tpl, c, st.d), M = civ(c), m = st.mode || T.mode, E2 = X.E, PW = 595, PH = 842, ML = 64, CW = PW - 2 * ML, pages = []; let pg, y;
  const np = () => { pg = { bg: '#FFFFFF', els: [] }; pages.push(pg); y = 56; };
  const t = (x, yy, w, txt, o) => pg.els.push(E2.text(x, yy, w, 14, String(txt), Object.assign({ s: 10.5, c: '#111111', v: 't', wrap: false }, o || {})));
  const wrap = (txt, s, w) => { const out = []; String(txt).split('\n').forEach(par => { let line = ''; par.split(' ').forEach(wd => { const tt = line ? line + ' ' + wd : wd; if (X.tw(tt, s) > w && line) { out.push(line); line = wd; } else line = tt; }); out.push(line); }); return out; };
  const para = (txt, o = {}) => { const s = o.s || 10.5, lh = s * 1.45; wrap(txt, s, CW).forEach(l => { if (y + lh > PH - 60) np(); t(ML, y, CW, l, Object.assign({ s }, o)); y += lh; }); y += o.gap ?? 8; };
  np();
  t(ML, y, 240, CO.n, { b: true, s: 11 }); [CO.a1, CO.a2, CO.siret].forEach((l, i) => t(ML, y + 14 + i * 13, 240, l, { s: 9.5, c: '#444444' }));
  if (!T.noObj) { const rx = PW - ML - 220; t(rx, y + 52, 220, M + ' ' + nm(c), { b: true }); t(rx, y + 66, 220, c.adresse || '[adresse]'); t(rx, y + 80, 220, c.ville || '[ville]'); y += 120; t(ML, y, CW, CO.ville + ', le ' + frL(TODAY())); y += 16; t(ML, y, CW, MODE[m] + (m === 'lrar' ? ' n° ' + (st.d.ref || '1A … … …') : ''), { b: true }); y += 16; para('Objet : ' + T.t, { b: true, gap: 14 }); para(M + ',', { gap: 10 }); }
  else { y += 70; t(ML, y, CW, T.t.toUpperCase(), { b: true, s: 14, a: 'c' }); y += 34; }
  P.forEach(x => para(x));
  if (!T.noObj) para('Nous vous prions d’agréer, ' + M + ', l’expression de nos salutations distinguées.', { gap: 24 }); else para('Fait à ' + CO.ville + ', le ' + frL(TODAY()), { gap: 18 });
  if (y > PH - 140) np();
  if (st.tpl === 'stc') { para('Signature du salarié, précédée de la mention « pour solde de tout compte » :', { gap: 40 }); }
  t(PW - ML - 220, y, 220, CO.sig, { b: true }); t(PW - ML - 220, y + 14, 220, CO.sigT); y += 50;
  if (m === 'mp' && !T.noObj) { pg.els.push(E2.line(ML, y, PW - ML, y, '#999999', .6)); y += 10; t(ML, y, CW, 'Remis en main propre contre décharge le ……………………   Signature du salarié :'); }
  return X.pdf(pages, { w: PW, h: PH });
}
function wordLetter() { const c = C(st.cid); if (!c) return; const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(TPL[st.tpl].t)}</title><style>${LCSS}</style></head><body>${letterHTML(st.tpl, c, st.d, st.mode, true)}</body></html>`; dl(fileBase() + '.doc', '﻿' + html, 'application/msword'); }

/* ---------------- actions ---------------- */
const rerender = () => { try { E().render(); } catch (e) { paint(); } };
function openTpl(k, cid) { st.tpl = k; if (cid) st.cid = +cid; const c = C(st.cid); st.d = c ? defaults(c, k) : {}; st.mode = null; }
function act(a, id) {
  switch (a) {
    case 'tab': st.tab = id; st.tpl = null; st.proc = null; rerender(); break;
    case 'sec': st.sec = id; paint(); break;
    case 'proc': st.proc = id; st.tpl = null; paint(); top(); break;
    case 'back': st.proc = null; paint(); break;
    case 'tpl': openTpl(id); paint(); top(); break;
    case 'backtpl': st.tpl = null; if (st.caseId) { st.tab = 'cas'; st.caseId = null; } paint(); break;
    case 'fiche': try { E().go('fiche', +id); } catch (e) {} break;
    case 'print': printLetter(); logLetter('Imprimé'); break;
    case 'word': wordLetter(); logLetter('Téléchargé (Word)'); break;
    case 'pdf': { const b = pdfLetter(); if (b) { dl(fileBase() + '.pdf', b, 'application/pdf'); logLetter('Téléchargé (PDF)'); } break; }
    case 'send': { const c = C(st.cid); if (!c) return; if (!c.adresse && (st.mode || TPL[st.tpl].mode) !== 'mail') return toast('Adresse absente du dossier : complétez-la avant l’envoi.', 'n'); const m = st.mode || TPL[st.tpl].mode; logLetter(m === 'lrar' ? 'Envoyé en recommandé' : m === 'mail' ? 'Envoyé par courriel à ' + (c.email || '') : 'Remis en main propre', true); toast(m === 'lrar' ? 'Courrier envoyé en recommandé avec avis de réception à ' + (c.adresse || '') + ', ' + (c.ville || '') + ' (simulation) ; copie versée au dossier.' : m === 'mail' ? 'Courrier envoyé par courriel à ' + (c.email || '') + ' (simulation).' : 'Courrier enregistré comme remis en main propre ; imprimez-le pour la décharge.'); paint(); break; }
    case 'newcase': { if (!st.cid) { st.pendingCase = id; return toast('Choisissez d’abord le collaborateur dans le premier courrier de la procédure.', 'i'), openTpl(PROC.find(p => p.id === id).tpl[0]), paint(); } createCase(id, st.cid); break; }
    case 'stepok': { const [cid, i] = id.split(':'), x = G().cases.find(z => z.id === cid); if (!x) return; x.done = x.done || []; const k = x.done.indexOf(+i); if (k >= 0) x.done.splice(k, 1); else x.done.push(+i); save(); paint(); break; }
    case 'casetpl': { const [cid, k] = id.split(':'), x = G().cases.find(z => z.id === cid); if (!x) return; st.caseId = cid; st.tab = 'adm'; st.proc = x.proc; openTpl(k, x.cid); rerender(); break; }
    case 'caseclose': { const x = G().cases.find(z => z.id === id); if (!x) return; x.st = 'Clôturée'; audit('Procédure clôturée : ' + PROC.find(p => p.id === x.proc).t + ' (' + nm(C(x.cid)) + ')'); save(); paint(); break; }
  }
}
function createCase(pid, cid) { const x = { id: uid('k'), proc: pid, cid: +cid, at: new Date().toISOString(), by: nm(me()), st: 'En cours', done: [], letters: [] }; G().cases.push(x); audit('Procédure ouverte : ' + PROC.find(p => p.id === pid).t + ' (' + nm(C(cid)) + ')'); save(); toast('Dossier de procédure ouvert : suivez-le dans « Procédures en cours ».'); st.caseId = x.id; return x; }
function logLetter(how, sent) {
  const c = C(st.cid); if (!c) return; const m = st.mode || TPL[st.tpl].mode, rec = { tpl: st.tpl, mode: m, ref: st.d.ref || '', at: new Date().toISOString(), by: nm(me()), how };
  G().letters.unshift(Object.assign({ cid: c.id }, rec)); G().letters = G().letters.slice(0, 300);
  if (sent) { let x = st.caseId && G().cases.find(z => z.id === st.caseId); if (!x && st.pendingCase) { x = createCase(st.pendingCase, c.id); st.pendingCase = null; } if (x) { x.letters = x.letters || []; x.letters.push(rec); } try { c.docs = c.docs || []; c.docs.unshift({ id: uid('d'), nom: TPL[st.tpl].t + ' (' + new Date().toLocaleDateString('fr-FR') + ').pdf', type: 'Courrier RH', date: TODAY(), by: nm(me()), confidentiel: true }); } catch (e) {} }
  audit('Courrier « ' + TPL[st.tpl].t + ' » · ' + how + ' · ' + nm(c)); save();
}
const top = () => { try { const h = document.getElementById('gp-host'); if (h) h.scrollIntoView({ block: 'start' }); } catch (e) {} };
function field(el) {
  const k = el.getAttribute('data-gpf'), v = el.type === 'checkbox' ? el.checked : el.value;
  if (k === 'q') { st.q = v; const pos = el.selectionStart; paint(); const n = document.querySelector('#gp-host [data-gpf="q"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } return; }
  if (k === 'cid') { st.cid = v ? +v : null; const c = C(st.cid); st.d = c ? Object.assign(defaults(c, st.tpl), { faits: st.d.faits || '' }) : {}; paint(); return; }
  if (k === 'mode') { st.mode = v; paint(); return; }
  if (k.startsWith('d:')) { st.d[k.slice(2)] = v; const prev = document.querySelector('#gp-host .gp-prev'), c = C(st.cid); if ((el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type === 'text')) && prev && c) { prev.innerHTML = letterHTML(st.tpl, c, st.d, st.mode); return; } paint(); }
}
document.addEventListener('click', e => { const t = e.target.closest('[data-gp]'); if (!t || !t.closest('#gp-host, .gp-tabs')) return; e.preventDefault(); try { act(t.getAttribute('data-gp'), t.getAttribute('data-id') || ''); } catch (err) { console.error('[GP]', err); toast('Une erreur est survenue.', 'n'); } });
document.addEventListener('input', e => { const t = e.target.closest && e.target.closest('[data-gpf]'); if (t && t.closest('#gp-host') && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && ['text', 'search'].includes(t.type)))) field(t); });
document.addEventListener('change', e => { const t = e.target.closest && e.target.closest('[data-gpf]'); if (t && t.closest('#gp-host') && (t.tagName === 'SELECT' || ['checkbox', 'date', 'time', 'number'].includes(t.type))) field(t); });

/* ---------------- greffe sur l'écran « Collaborateurs » ---------------- */
function paint() { const h = document.getElementById('gp-host'); if (!h) return; h.innerHTML = `<div class="gp">${st.tab === 'adm' ? admV() : casV()}</div>`; }
function rename() { try { const N = E().NAV, n = N.find(x => x[0] === 'collabs'); if (n && n[1] !== 'Gestion du personnel') n[1] = 'Gestion du personnel'; } catch (e) {} }
function onRender() {
  try {
    if (!E() || !S() || !S().user) return; rename();
    if (S().view !== 'collabs') return;
    const main = document.querySelector('main.content') || document.querySelector('main'); if (!main) return;
    ensureCss(); ensure();
    if (!isRH() && st.tab !== 'dos') st.tab = 'dos';
    let tabs = main.querySelector('.gp-tabs'); if (tabs) tabs.remove();
    main.insertAdjacentHTML('afterbegin', `<div class="gp-head"><div class="gp-ey">Personnel</div><div class="gp-h1">Gestion du personnel</div>${headTabs()}</div>`);
    const head = main.querySelector('.gp-head'); const old = main.querySelectorAll('.gp-head'); if (old.length > 1) old.forEach((x, i) => { if (i) x.remove(); });
    let host = main.querySelector('#gp-host');
    if (st.tab === 'dos') { if (host) host.remove(); [...main.children].forEach(n => { if (n !== head) n.style.display = ''; }); return; }
    [...main.children].forEach(n => { if (n !== head && n.id !== 'gp-host') n.style.display = 'none'; });
    if (!host) { host = document.createElement('div'); host.id = 'gp-host'; head.after(host); }
    paint();
  } catch (err) { console.error('[GP]', err); }
}
window.addEventListener('eun:render', onRender);
if (window.__EUN) setTimeout(onRender, 0);
window.__GP_API = { PROC, TPL, addJO, preavis, indLegale, open: (tab, proc) => { st.tab = tab || 'adm'; st.proc = proc || null; try { E().go('collabs'); } catch (e) {} } };

function ensureCss() {
  if (document.getElementById('gp-css')) return;
  const s = document.createElement('style'); s.id = 'gp-css'; s.textContent = `
.gp-head{margin:0 0 14px}.gp-ey{font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#1F63C6}.gp-h1{font-size:24px;font-weight:800;color:#102A43;margin:2px 0 10px}
.gp-tabs{display:flex;gap:2px;border-bottom:1px solid #D8E3F0;overflow-x:auto}.gp-tabs button{border:0;background:none;padding:10px 14px;font:600 14px inherit;font-family:inherit;color:#52667F;cursor:pointer;border-bottom:3px solid transparent;white-space:nowrap}.gp-tabs button.on{color:#1F63C6;border-bottom-color:#E0A526}.gp-cnt{font-size:11px;background:#B42318;color:#fff;border-radius:9px;padding:0 6px}
#gp-host .gp{--a:#1F63C6;--ink:#102A43;--mut:#52667F;--ln:#D8E3F0;color:var(--ink);display:flex;flex-direction:column;gap:14px}#gp-host *{box-sizing:border-box}
#gp-host .gp-intro{background:#F5F8FD;border:1px solid #E1EAF6;border-radius:12px;padding:14px 16px}#gp-host .gp-intro>div{display:flex;flex-direction:column;gap:4px}#gp-host .gp-intro b{font-size:15.5px}#gp-host .gp-intro span{font-size:13px;color:var(--mut);line-height:1.5}
#gp-host .gp-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap}#gp-host .gp-sp{flex:1}#gp-host .gp-bar>input{height:38px;border:1px solid var(--ln);border-radius:9px;padding:0 12px;font:inherit;font-size:13px;min-width:240px;flex:1;max-width:360px}
#gp-host .gp-seg{display:inline-flex;border:1px solid var(--ln);border-radius:10px;overflow:hidden;background:#fff;flex-wrap:wrap}#gp-host .gp-seg button{border:0;background:#fff;padding:9px 14px;font:600 13px inherit;font-family:inherit;cursor:pointer;color:var(--ink)}#gp-host .gp-seg button+button{border-left:1px solid var(--ln)}#gp-host .gp-seg button.on{background:#EEF4FD;color:var(--a)}#gp-host .gp-seg small{color:var(--mut);font-weight:500}
#gp-host .gp-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}#gp-host .gp-card{display:flex;flex-direction:column;gap:6px;text-align:left;border:1px solid var(--ln);background:#fff;border-radius:12px;padding:14px 16px;cursor:pointer;font:inherit;color:inherit}#gp-host .gp-card:hover{border-color:#9DBCE8;box-shadow:0 4px 14px rgba(16,42,67,.07)}#gp-host .gp-card b{font-size:14.5px}#gp-host .gp-card small{font-size:12.5px;color:var(--mut);line-height:1.45}#gp-host .gp-cf{font-size:11.5px;color:var(--a);font-weight:600;margin-top:auto}
#gp-host .gp-b{display:inline-flex;font-size:11px;font-weight:700;border-radius:6px;padding:2px 8px;background:#EEF2F6;color:#475569;width:max-content}#gp-host .gp-b.w{background:#FEF3E2;color:#B45309}#gp-host .gp-b.i{background:#E6F1FB;color:#1F63C6}#gp-host .gp-b.o{background:#E7F6EC;color:#15803D}
#gp-host .gp-panel{background:#fff;border:1px solid var(--ln);border-radius:12px;padding:16px 18px;min-width:0}#gp-host .gp-panel h3{margin:0 0 10px;font-size:14.5px}#gp-host .gp-h2{font-size:20px;margin:8px 0 4px}#gp-host .gp-mut{color:var(--mut);font-size:12.5px;margin:0 0 8px;line-height:1.5}
#gp-host .gp-tl{display:flex;flex-wrap:wrap;gap:6px}#gp-host .gp-tl.col{flex-direction:column}#gp-host .gp-chip{border:1px solid var(--ln);background:#fff;border-radius:999px;padding:6px 12px;font:500 12.5px inherit;font-family:inherit;cursor:pointer;color:var(--ink)}#gp-host .gp-chip:hover{border-color:var(--a);color:var(--a)}
#gp-host .gp-tpb{display:grid;grid-template-columns:26px 1fr;gap:2px 10px;text-align:left;border:1px solid var(--ln);background:#fff;border-radius:10px;padding:9px 11px;cursor:pointer;font:inherit;color:inherit}#gp-host .gp-tpb span{grid-row:span 2;width:26px;height:26px;border-radius:50%;background:#EEF4FD;color:var(--a);display:grid;place-items:center;font-weight:700;font-size:12px}#gp-host .gp-tpb b{font-size:13px}#gp-host .gp-tpb small{font-size:11.5px;color:var(--mut)}#gp-host .gp-tpb:hover{border-color:var(--a)}
#gp-host .gp-pg{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:14px;align-items:start}#gp-host .gp-side{display:flex;flex-direction:column;gap:14px}
#gp-host .gp-steps{list-style:none;margin:14px 0 0;padding:0;display:flex;flex-direction:column}#gp-host .gp-steps li{display:flex;gap:12px;padding-bottom:14px;position:relative}#gp-host .gp-steps li:not(:last-child)::before{content:"";position:absolute;left:13px;top:28px;bottom:0;width:2px;background:var(--ln)}#gp-host .gp-sn{flex:none;width:28px;height:28px;border-radius:50%;background:var(--a);color:#fff;display:grid;place-items:center;font-weight:700;font-size:13px;z-index:1}#gp-host .gp-steps b{font-size:14px}#gp-host .gp-steps p{margin:3px 0 0;font-size:13px;color:#33475B;line-height:1.5}
#gp-host .gp-vig{background:#FEF6E7;border:1px solid #F6D9A8;border-radius:10px;padding:10px 14px;font-size:13px;color:#6B4300}#gp-host .gp-vig ul{margin:6px 0 0;padding-left:18px}#gp-host .gp-vig li{margin:3px 0}
#gp-host .gp-dl{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;margin:0 0 8px;font-size:13px}#gp-host .gp-dl dt{color:var(--mut)}#gp-host .gp-dl dd{margin:0;font-weight:600}
#gp-host .gp-btn{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 14px;border-radius:9px;border:1px solid var(--a);background:var(--a);color:#fff;font:600 13px inherit;font-family:inherit;cursor:pointer;white-space:nowrap}#gp-host .gp-btn.ghost{background:#fff;color:var(--a);border-color:var(--ln)}#gp-host .gp-btn.sm{min-height:30px;padding:0 10px;font-size:12px}#gp-host .gp-btn.link{border:0;background:none;color:var(--a);min-height:0;padding:0 4px}
#gp-host .gp-ed{display:grid;grid-template-columns:minmax(0,400px) minmax(0,1fr);gap:14px;align-items:start}
#gp-host .gp-form{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px;position:sticky;top:70px;max-height:calc(100dvh - 90px);overflow:auto}#gp-host .gp-form h3{grid-column:1/-1}#gp-host .gp-form label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:600}#gp-host .gp-form .wide{grid-column:1/-1}#gp-host .gp-form label.ck{flex-direction:row;align-items:center;gap:8px;font-weight:500;grid-column:1/-1}
#gp-host .gp-form input,#gp-host .gp-form select,#gp-host .gp-form textarea{border:1px solid var(--ln);border-radius:8px;padding:0 9px;font:inherit;font-size:13px;font-weight:400;height:36px;background:#fff}#gp-host .gp-form textarea{height:auto;padding:8px 9px;resize:vertical}#gp-host .gp-form input[type=checkbox]{height:auto;width:17px;height:17px}#gp-host .gp-form .gp-dl,#gp-host .gp-form>.gp-mut{grid-column:1/-1}
#gp-host .gp-dos{background:#F5F8FD;border-radius:9px;padding:9px 11px;display:flex;flex-direction:column;gap:3px}#gp-host .gp-dos small{font-size:12px;color:var(--mut);line-height:1.45}
#gp-host .gp-warn{background:#FDECEC;border:1px solid #F2B8B8;color:#8F1D15;border-radius:9px;padding:8px 11px;font-size:12.5px;line-height:1.5}
#gp-host .gp-prev{background:#E9EDF2;border-radius:12px;padding:18px;min-width:0;overflow:auto}#gp-host .gp-prev .gp-letter{box-shadow:0 8px 24px rgba(16,42,67,.12)}#gp-host .gp-empty{background:#fff;border-radius:8px;padding:80px 20px;text-align:center;color:var(--mut)}
${LCSS.replace(/\.gp-/g, '#gp-host .gp-').replace(/@media print\{[^}]*\}[^}]*\}/, '')}
#gp-host .gp-case .gp-ch{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}#gp-host .gp-case .gp-ch>div{display:flex;flex-direction:column}#gp-host .gp-case small{font-size:12px;color:var(--mut)}
#gp-host .gp-trk{list-style:none;margin:12px 0;padding:0;display:flex;flex-wrap:wrap;gap:6px 14px}#gp-host .gp-trk li{display:flex;align-items:center;gap:6px;font-size:12.5px}#gp-host .gp-trk button{width:26px;height:26px;border-radius:50%;border:2px solid var(--ln);background:#fff;font:700 11.5px inherit;font-family:inherit;cursor:pointer;color:var(--mut)}#gp-host .gp-trk li.ok button{background:#15803D;border-color:#15803D;color:#fff}
#gp-host .gp-lts{display:flex;flex-direction:column;gap:3px;font-size:12px;color:#14532D;background:#F0FAF3;border-radius:8px;padding:8px 10px;margin-bottom:8px}#gp-host .gp-ca{display:flex;flex-wrap:wrap;gap:6px}
@media (max-width:1100px){#gp-host .gp-pg,#gp-host .gp-ed{grid-template-columns:1fr}#gp-host .gp-form{position:static;max-height:none}#gp-host .gp-letter{padding:28px 24px}}
`; document.head.appendChild(s);
}
})();

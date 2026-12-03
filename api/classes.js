// API établissement (Phase 0) : routeur d'actions sur les tables classes/class_members.
// Tout passe par la clé service (RLS deny-anon). Logique pure dans _class-logic.
const { aggregateClass, detectAlerts, studentSummary, dailySeries, canActAsTeacher, canManageClass, canAdministerClass, canActAsAdmin, institutionProfSummary,
  essayTypeDef, sanitizeEssayContent, validateEssaySubmission, validateEssayBrief, essayWritingSignals, sanitizeEssayStats,
  moduleMastery, studentModuleProgress, GOAL_LIMITS, parseGoalInput, effectiveClassGoals,
  CLASS_SETTINGS, parseClassSetting, classSettingsOf, effectiveClassSettings, assignmentTargets, assignmentVisibleTo, assignmentDone, allTests } = require('./_class-logic');
const sessions = require('./_sessions');
const { buildClassFeed, FEED_DAYS } = require('./_class-feed');
const { hashPassword, safeEqual } = require('./_auth');
const { setCorsOrigin } = require('./_cors');

const crypto = require('crypto');
function sha256hex(s) { return crypto.createHash('sha256').update(s, 'utf8').digest('hex'); }
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY;
// Secret de signature des certificats (réutilise le secret OAuth déjà en
// place, OAUTH_STATE_SECRET, configurée sur Vercel). Ne retombe plus sur
// SUPABASE_SECRET_KEY : cette clé donne un accès total à la base et ne doit
// pas doubler comme clé HMAC d'un endpoint public (certVerify).
const CERT_SECRET = process.env.OAUTH_STATE_SECRET || 'dev-cert';
const CERT_MIN_WPM = 20, CERT_MIN_ACC = 90, CERT_MIN_GAZE = 90;
// Longueur de CERT_TEXT (index.html) — garde-fou anti-forge, même principe
// que minPlausibleMs() dans api/games.js (Boss/Duel) : un appel direct à cet
// endpoint peut déclarer n'importe quel wpm/acc sans avoir réellement tapé,
// donc on rejette au moins les résultats incompatibles avec le temps minimum
// physiquement nécessaire pour taper ce texte, même à une vitesse largement
// au-delà des records humains réels.
const CERT_TEXT_LENGTH = 337;
const CERT_MAX_PLAUSIBLE_WPM = 300;
function certMinPlausibleMs() {
  return Math.round(CERT_TEXT_LENGTH / ((CERT_MAX_PLAUSIBLE_WPM * 5) / 60000));
}

function levelFor(wpm) {
  if (wpm >= 55) return 'Expert';
  if (wpm >= 40) return 'Avancé';
  if (wpm >= 25) return 'Intermédiaire';
  return 'Débutant';
}
function certSign(o) {
  const payload = `cert|${o.code}|${o.userId}|${o.w || ''}|${o.v || ''}|${o.name}`;
  return crypto.createHmac('sha256', CERT_SECRET).update(payload).digest('hex').slice(0, 32);
}
function certPublic(c) {
  return {
    code: c.code, fullName: c.full_name, level: c.level,
    writtenWpm: c.written_wpm, vocalWpm: c.vocal_wpm,
    writtenGaze: c.written_gaze, vocalGaze: c.vocal_gaze,
    issuedAt: c.issued_at, updatedAt: c.updated_at,
  };
}

async function sb(path, opts = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1${path}`, {
    ...opts,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(opts.headers || {}),
    },
  });
  const text = await r.text();
  return { ok: r.ok, status: r.status, data: text ? JSON.parse(text) : null };
}

async function userFromToken(token) {
  if (!token) return null;
  return sessions.userByToken(sb, token, 'id,username,plan,role,institution_id,class_join_failed_attempts,class_join_locked_until');
}

/* ── Plusieurs profs par classe (table class_teachers) ──
   Tant que la migration n'est pas passée, la table n'existe pas : chaque
   helper détecte l'échec de la requête et retombe sur classes.teacher_id. ── */
async function linkTeacher(classId, teacherId) {
  return sb('/class_teachers', {
    method: 'POST',
    headers: { Prefer: 'return=minimal,resolution=ignore-duplicates' },
    body: JSON.stringify({ class_id: classId, teacher_id: teacherId }),
  });
}

// Classes visibles pour un enseignant : celles de son établissement (admin)
// ou celles où il figure parmi les profs.
async function listTeacherClasses(user, { archived = false, select = '*', order = '' } = {}) {
  const tail = `&archived=eq.${archived}&select=${select}${order ? '&order=' + order : ''}`;
  let filter = `teacher_id=eq.${user.id}`;
  if (user.role === 'admin' && user.institution_id) {
    filter = `institution_id=eq.${user.institution_id}`;
  } else {
    const lk = await sb(`/class_teachers?teacher_id=eq.${encodeURIComponent(user.id)}&select=class_id`);
    if (lk.ok && Array.isArray(lk.data)) {
      const ids = lk.data.map((x) => x.class_id);
      if (!ids.length) return [];
      filter = `id=in.(${ids.map(encodeURIComponent).join(',')})`;
    }
  }
  const r = await sb(`/classes?${filter}${tail}`);
  if (!r.ok || !Array.isArray(r.data)) throw new Error('classes ' + r.status + ': ' + JSON.stringify(r.data));
  return r.data;
}

// Map classId -> [{ id, username, archived }] des profs de chaque classe
// (comptes enseignants uniquement, jamais l'établissement).
async function teachersByClass(classes) {
  const map = {};
  classes.forEach((c) => { map[c.id] = []; });
  if (!classes.length) return map;
  const ids = classes.map((c) => encodeURIComponent(c.id)).join(',');
  const lk = await sb(`/class_teachers?class_id=in.(${ids})&select=class_id,users(id,username,role,archived)`);
  if (lk.ok && Array.isArray(lk.data)) {
    lk.data.forEach((row) => {
      const u = row.users;
      if (u && u.role === 'prof' && map[row.class_id]) map[row.class_id].push({ id: u.id, username: u.username, archived: !!u.archived });
    });
    return map;
  }
  // Repli avant migration : le prof unique historique.
  const tids = [...new Set(classes.map((c) => c.teacher_id).filter(Boolean))];
  if (tids.length) {
    const ur = await sb(`/users?id=in.(${tids.map(encodeURIComponent).join(',')})&role=eq.prof&select=id,username,archived`);
    const byId = {};
    (ur.data || []).forEach((u) => { byId[u.id] = { id: u.id, username: u.username, archived: !!u.archived }; });
    classes.forEach((c) => { if (byId[c.teacher_id]) map[c.id].push(byId[c.teacher_id]); });
  }
  return map;
}

function genInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c = '';
  for (let i = 0; i < 6; i++) c += chars[Math.floor(Math.random() * chars.length)];
  return c;
}

// Découpe une liste en paquets (une URL PostgREST trop longue est refusée : ~40 caractères par uuid).
function chunks(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

// Récupère les progress.data de plusieurs élèves, par paquets envoyés en parallèle.
async function fetchProgressMap(studentIds) {
  const ids = [...new Set(studentIds)];
  if (!ids.length) return {};
  const map = {};
  const parts = await Promise.all(chunks(ids, 120).map((part) => sb(`/progress?user_id=in.(${part.map(encodeURIComponent).join(',')})&select=user_id,data`)));
  for (const r of parts) {
    if (!r.ok) throw new Error('progress ' + r.status + ': ' + JSON.stringify(r.data));
    (r.data || []).forEach((row) => { map[row.user_id] = row.data || {}; });
  }
  return map;
}

// Membres de plusieurs classes en quelques requêtes : { classId: [membres] } (même forme que membersOf).
async function membersOfMany(classIds) {
  const map = {};
  classIds.forEach((id) => { map[id] = []; });
  if (!classIds.length) return map;
  const parts = await Promise.all(chunks(classIds, 80).map((part) => sb(`/class_members?class_id=in.(${part.map(encodeURIComponent).join(',')})&select=class_id,student_id,joined_at,users(id,username,full_name)`)));
  for (const r of parts) {
    if (!r.ok || !Array.isArray(r.data)) throw new Error('membersOfMany ' + r.status + ': ' + JSON.stringify(r.data));
    r.data.forEach((m) => { (map[m.class_id] = map[m.class_id] || []).push({ student_id: m.student_id, joined_at: m.joined_at, username: m.users ? m.users.username : '?', fullName: m.users ? m.users.full_name : null }); });
  }
  return map;
}

async function membersOf(classId) {
  const r = await sb(`/class_members?class_id=eq.${encodeURIComponent(classId)}&select=student_id,joined_at,users(id,username,full_name)`);
  if (!r.ok || !Array.isArray(r.data)) throw new Error('membersOf ' + r.status + ': ' + JSON.stringify(r.data));
  return r.data.map((m) => ({ student_id: m.student_id, joined_at: m.joined_at, username: m.users ? m.users.username : '?', fullName: m.users ? m.users.full_name : null }));
}

/* ── Journal des entrées et sorties de classe (table class_member_events) ──
   Avant, un élève retiré d'une classe disparaissait sans trace : ni qui, ni quand, ni moyen de
   revenir en arrière (« il était dans ma classe, il n'y apparaît plus »). Chaque ajout ou retrait
   est maintenant noté ; l'historique de la classe l'affiche, avec « Remettre dans la classe ».
   Jamais bloquant : tant que la table manque (migration pas passée), on n'écrit simplement rien. */
async function logMemberEvents(rows) {
  if (!rows || !rows.length) return;
  try {
    const r = await sb('/class_member_events', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(rows) });
    if (!r.ok) console.warn('class_member_events non écrit', r.status);
  } catch (e) { console.warn('class_member_events ignoré', e && e.message); }
}

// Entrées et sorties des `days` derniers jours d'une classe, avec les noms (élève et auteur).
async function memberEventsFor(classId, sinceMs) {
  try {
    const r = await sb(`/class_member_events?class_id=eq.${encodeURIComponent(classId)}&created_at=gt.${new Date(sinceMs).toISOString()}&select=id,student_id,actor_id,action,source,created_at&order=created_at.desc&limit=100`);
    if (!r.ok || !Array.isArray(r.data) || !r.data.length) return [];
    const ids = [...new Set(r.data.flatMap((e) => [e.student_id, e.actor_id]).filter(Boolean))];
    const ur = ids.length ? await sb(`/users?id=in.(${ids.map(encodeURIComponent).join(',')})&select=id,username,full_name,role`) : { data: [] };
    const byId = {};
    (Array.isArray(ur.data) ? ur.data : []).forEach((u) => { byId[u.id] = u; });
    return r.data.map((e) => ({ ...e, student: byId[e.student_id] || null, actor: byId[e.actor_id] || null }));
  } catch { return []; }
}

/* ── Cockpit : construit l'aperçu (classes + agrégats + alertes + courbe) pour
   un ensemble de classes donné. Réutilisé par le cockpit prof et la vue prof
   côté établissement. ── */
async function buildOverview(classes, now) {
  const allData = [];
  const out = [];
  // Deux à trois requêtes au total, au lieu de deux par classe à la suite (lenteur, voire délai
  // dépassé et tableau de bord vide pour un prof ou un établissement avec beaucoup de classes).
  const membersBy = await membersOfMany(classes.map((c) => c.id));
  const pmap = await fetchProgressMap(Object.values(membersBy).flat().map((m) => m.student_id));
  for (const cls of classes) {
    const members = membersBy[cls.id] || [];
    const datas = members.map((m) => pmap[m.student_id] || {});
    allData.push(...datas);
    const agg = aggregateClass(datas, now);
    const alerts = detectAlerts(members.map((m) => ({ username: m.username, data: pmap[m.student_id] || {} })), now);
    out.push({ id: cls.id, name: cls.name, inviteCode: cls.invite_code, memberCount: members.length, agg, alerts });
  }
  return { classes: out, global: aggregateClass(allData, now), series: dailySeries(allData, now) };
}

/* ── Cockpit : toutes les classes du prof (ou de l'établissement) + agrégats ── */
async function teacherOverview(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  if (!canActAsTeacher(user)) return res.status(403).json({ error: 'Réservé aux comptes enseignant.' });

  const teacherClasses = await listTeacherClasses(user, { select: '*', order: 'created_at.asc' });

  const overview = await buildOverview(teacherClasses, Date.now());

  // Un prof (pas seulement l'admin établissement) doit pouvoir voir les
  // places restantes et l'échéance de licence, sans quoi il ne le découvre
  // qu'au moment où une inscription échoue.
  if (user.institution_id) {
    // self_onboarded : espace d'essai ouvert par l'établissement lui-même (voir
    // api/institutions.js). Si la migration n'est pas encore passée, la colonne
    // n'existe pas : on relit sans elle plutôt que de casser le tableau de bord.
    let instR = await sb(`/institutions?id=eq.${user.institution_id}&select=name,seat_count,license_expires_at,self_onboarded`);
    if (!instR.ok) instR = await sb(`/institutions?id=eq.${user.institution_id}&select=name,seat_count,license_expires_at`);
    const institution = instR.data && instR.data[0];
    if (institution) {
      const seatsUsedR = await sb(`/users?institution_id=eq.${user.institution_id}&role=eq.eleve&archived=eq.false&select=id`);
      overview.institution = {
        name: institution.name,
        seatCount: institution.seat_count,
        seatsUsed: Array.isArray(seatsUsedR.data) ? seatsUsedR.data.length : 0,
        licenseExpiresAt: institution.license_expires_at,
        selfOnboarded: !!institution.self_onboarded,
      };
    }
  }

  return res.json(overview);
}

async function classCreate(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  // Seul le compte établissement crée les classes, pour ses profs (teacherIds, tous de son établissement).
  // Un prof reçoit ses classes de l'établissement : il ne peut plus en créer lui-même.
  if (!canActAsAdmin(user)) return res.status(403).json({ error: 'Les classes sont créées par l\'établissement.' });
  const name = (req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Nom de classe requis.' });

  const checked = await validateTeacherIds(user, req.body.teacherIds);
  if (checked.error) return res.status(400).json({ error: checked.error });
  const teacherIds = checked.ids;
  let created = null;
  for (let i = 0; i < 5; i++) {
    const r = await sb('/classes', {
      method: 'POST',
      body: JSON.stringify({ name, teacher_id: teacherIds[0] || user.id, institution_id: user.institution_id || null, invite_code: genInviteCode() }),
    });
    if (r.ok && r.data && r.data[0]) { created = r.data[0]; break; }
  }
  if (!created) return res.status(500).json({ error: 'Création impossible.' });
  for (const tid of teacherIds) await linkTeacher(created.id, tid);
  return res.json({ id: created.id, name: created.name, inviteCode: created.invite_code, memberCount: 0 });
}

// administer : renommer / archiver / restaurer (voir canAdministerClass).
async function loadClassForManage(user, classId, { administer = false } = {}) {
  const r = await sb(`/classes?id=eq.${encodeURIComponent(classId)}&select=*`);
  const cls = r.data && r.data[0];
  if (!cls) return { error: 'Classe introuvable.', status: 404 };
  const lk = await sb(`/class_teachers?class_id=eq.${cls.id}&select=teacher_id`);
  if (lk.ok && Array.isArray(lk.data)) cls.teacher_ids = lk.data.map((x) => x.teacher_id);
  if (!canManageClass(user, cls)) return { error: 'Accès refusé.', status: 403 };
  if (administer && !canAdministerClass(user, cls)) return { error: 'Accès refusé.', status: 403 };
  return { cls };
}

// Vérifie une liste de profs à affecter à une classe : tous doivent être des
// comptes enseignants actifs du même établissement que l'admin.
async function validateTeacherIds(admin, rawIds) {
  const ids = [...new Set(Array.isArray(rawIds) ? rawIds.filter((x) => typeof x === 'string' && x) : [])];
  if (!ids.length) return { ids: [] };
  const r = await sb(`/users?id=in.(${ids.map(encodeURIComponent).join(',')})&select=id,role,institution_id,archived`);
  const rows = Array.isArray(r.data) ? r.data : [];
  const ok = rows.filter((u) => u.role === 'prof' && u.institution_id === admin.institution_id && !u.archived);
  if (ok.length !== ids.length) return { error: 'Professeur introuvable dans ton établissement.' };
  return { ids };
}

async function classRename(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const name = (req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Nom requis.' });
  const { cls, error, status } = await loadClassForManage(user, req.body.classId, { administer: true });
  if (error) return res.status(status).json({ error });
  await sb(`/classes?id=eq.${cls.id}`, { method: 'PATCH', body: JSON.stringify({ name }) });
  return res.json({ ok: true });
}

// Objectifs de leçon de la classe (vitesse minimale, erreurs maximales) : seul un
// prof de la classe (ou l'établissement) les règle ; l'élève ne les modifie plus.
// null (ou champ vide) remet la valeur par défaut (20 mpm, 8 erreurs).
async function classGoalsSet(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  if (!canActAsTeacher(user)) return res.status(403).json({ error: 'Réservé aux comptes enseignant.' });
  const wpm = parseGoalInput(req.body.minWpm === undefined ? null : req.body.minWpm, GOAL_LIMITS.minWpm);
  const err = parseGoalInput(req.body.maxErrors === undefined ? null : req.body.maxErrors, GOAL_LIMITS.maxErrors);
  if (!wpm.ok) return res.status(400).json({ error: `La vitesse minimale doit être un entier entre ${GOAL_LIMITS.minWpm[0]} et ${GOAL_LIMITS.minWpm[1]} mpm.` });
  if (!err.ok) return res.status(400).json({ error: `Le nombre d'erreurs maximal doit être un entier entre ${GOAL_LIMITS.maxErrors[0]} et ${GOAL_LIMITS.maxErrors[1]}.` });
  const { cls, error, status } = await loadClassForManage(user, req.body.classId);
  if (error) return res.status(status).json({ error });
  const r = await sb(`/classes?id=eq.${cls.id}`, { method: 'PATCH', body: JSON.stringify({ goal_wpm: wpm.value, goal_errors: err.value }) });
  if (!r.ok) return res.status(503).json({ error: "Les objectifs de classe ne sont pas encore activés (mise à jour de la base en attente). Réessaie dans un instant." });
  const goals = effectiveClassGoals([{ goal_wpm: wpm.value, goal_errors: err.value }]);
  goals.custom = wpm.value !== null || err.value !== null;
  return res.json({ ok: true, goals });
}

// Élève : objectifs effectifs de ses classes (null s'il n'est dans aucune classe,
// auquel cas il règle lui-même ses objectifs comme avant).
async function myGoals(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const r = await sb(`/class_members?student_id=eq.${encodeURIComponent(user.id)}&select=classes(*)`);
  if (!r.ok || !Array.isArray(r.data)) throw new Error('myGoals ' + r.status);
  const rows = r.data.map((m) => m.classes);
  return res.json({ goals: effectiveClassGoals(rows), settings: effectiveClassSettings(rows) });
}

// Réglages pédagogiques de la classe (normes typographiques…) : seul un prof de la classe (ou l'établissement) les règle.
// Mise à jour partielle : seuls les réglages présents dans `settings` sont modifiés ; null remet la valeur par défaut.
async function classSettingsSet(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  if (!canActAsTeacher(user)) return res.status(403).json({ error: 'Réservé aux comptes enseignant.' });
  const input = req.body.settings && typeof req.body.settings === 'object' ? req.body.settings : {};
  const patch = {};
  for (const key of Object.keys(input)) { // parseClassSetting refuse toute clé hors CLASS_SETTINGS (dont __proto__)
    const p = parseClassSetting(key, input[key]);
    if (!p.ok) return res.status(400).json({ error: 'Réglage invalide : ' + String(key).slice(0, 40) + '.' });
    patch[CLASS_SETTINGS[key].col] = p.value;
  }
  if (!Object.keys(patch).length) return res.status(400).json({ error: 'Aucun réglage à enregistrer.' });
  const { cls, error, status } = await loadClassForManage(user, req.body.classId);
  if (error) return res.status(status).json({ error });
  const r = await sb(`/classes?id=eq.${cls.id}`, { method: 'PATCH', body: JSON.stringify(patch) });
  if (!r.ok) return res.status(503).json({ error: "Ce réglage n'est pas encore activé (mise à jour de la base en attente). Réessaie dans un instant." });
  return res.json({ ok: true, settings: classSettingsOf({ ...cls, ...patch }) });
}

async function classArchive(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const { cls, error, status } = await loadClassForManage(user, req.body.classId, { administer: true });
  if (error) return res.status(status).json({ error });
  await sb(`/classes?id=eq.${cls.id}`, { method: 'PATCH', body: JSON.stringify({ archived: true }) });
  return res.json({ ok: true });
}

// Une classe archivée n'est qu'un simple drapeau (voir classArchive) : la
// restaurer est donc juste l'inverse, pas une vraie suppression à annuler.
async function classRestore(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const { cls, error, status } = await loadClassForManage(user, req.body.classId, { administer: true });
  if (error) return res.status(status).json({ error });
  await sb(`/classes?id=eq.${cls.id}`, { method: 'PATCH', body: JSON.stringify({ archived: false }) });
  return res.json({ ok: true });
}

async function archivedClasses(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  if (!canActAsTeacher(user)) return res.status(403).json({ error: 'Réservé aux comptes enseignant.' });
  const classes = await listTeacherClasses(user, { archived: true, select: 'id,name', order: 'created_at.desc' });
  return res.json({ classes: classes.map((c) => ({ id: c.id, name: c.name })) });
}

async function classDetail(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const { cls, error, status } = await loadClassForManage(user, req.body.classId);
  if (error) return res.status(status).json({ error });
  const members = await membersOf(cls.id);
  const pmap = await fetchProgressMap(members.map((m) => m.student_id));
  const now = Date.now();
  const datas = members.map((m) => pmap[m.student_id] || {});
  // Mêmes alertes "inactif"/"bloqué" que le tableau de bord et la vue admin —
  // pour que le prof les voie aussi dans la liste de ses propres élèves, pas
  // seulement à l'accueil.
  const { inactive, stuck } = detectAlerts(members.map((m, i) => ({ username: m.username, data: datas[i] })), now);
  const inactiveNames = new Set(inactive.map((a) => a.username));
  const stuckNames = new Set(stuck.map((a) => a.username));
  const students = members
    .map((m, i) => ({
      studentId: m.student_id,
      username: m.username,
      fullName: m.fullName,
      joinedAt: m.joined_at,
      ...studentSummary(datas[i], now),
      alertInactive: inactiveNames.has(m.username),
      alertStuck: stuckNames.has(m.username),
      modulesProgress: studentModuleProgress(datas[i].lessons, classSettingsOf(cls).homeRow),
    }))
    // Élèves à surveiller en premier (bloqué avant inactif), le reste garde son ordre.
    .sort((a, b) => alertRank(a) - alertRank(b));

  // Maîtrise par module (curriculum) sur l'ensemble de la classe, et le
  // "point faible collectif" — le module le moins maîtrisé parmi ceux que la
  // classe a réellement entamés (on exclut les modules à 0%, pas encore
  // atteints, qui ne sont pas un point faible mais juste "pas encore vu").
  const modules = moduleMastery(datas.map((d) => d.lessons), classSettingsOf(cls).homeRow); // méthode AZER-UIOP : modules 1-2 en leçons ar*/am*
  const started = modules.filter((m) => m.avgPct > 0 && m.avgPct < 100);
  // "en retard sur le reste de la classe" n'a de sens que s'il y a au moins un
  // autre module entamé à comparer : avec un seul module démarré, ce module
  // EST tout le progrès de la classe, il n'est "en retard" sur rien.
  const weakest = started.length >= 2 ? started.reduce((a, b) => (b.avgPct < a.avgPct ? b : a)) : null;

  const goals = effectiveClassGoals([cls]);
  goals.custom = Number.isInteger(cls.goal_wpm) || Number.isInteger(cls.goal_errors);
  const feed = await classFeedFor(cls, members, pmap, goals, now);
  return res.json({ id: cls.id, name: cls.name, inviteCode: cls.invite_code, students, agg: aggregateClass(datas, now), modules, weakestModule: weakest, goals, settings: classSettingsOf(cls), feed });
}
function alertRank(s) { return s.alertStuck ? 0 : s.alertInactive ? 1 : 2; }

// Historique de la classe (fil d'activité) : reconstitué à partir des progressions et des devoirs,
// sans table d'événements (voir _class-feed.js). Une panne ici ne doit pas casser la vue classe.
async function classFeedFor(cls, members, pmap, goals, now) {
  try {
    const aR = await sb(`/assignments?class_id=eq.${cls.id}&select=*`);
    const memberEvents = await memberEventsFor(cls.id, now - FEED_DAYS * 24 * 60 * 60 * 1000);
    return buildClassFeed({ members, dataById: pmap, assignments: Array.isArray(aR.data) ? aR.data : [], goals, now, memberEvents });
  } catch (e) {
    console.error('classFeedFor:', e);
    return [];
  }
}

// Rafraîchissement du fil pendant que le prof regarde la classe (sondage toutes les 30 s par
// index.html, seulement onglet visible). Pas de temps réel Supabase : l'authentification du site
// n'est pas celle de Supabase (jetons maison, RLS qui refuse tout au rôle anon), et les
// progressions sont un gros jsonb par élève, qu'il faudrait exposer au navigateur.
async function classFeed(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const { cls, error, status } = await loadClassForManage(user, req.body.classId);
  if (error) return res.status(status).json({ error });
  const members = await membersOf(cls.id);
  const pmap = await fetchProgressMap(members.map((m) => m.student_id));
  const now = Date.now();
  const feed = await classFeedFor(cls, members, pmap, effectiveClassGoals([cls]), now);
  return res.json({ feed, now });
}

// Retire un élève de SA classe (désinscription), sans toucher à son compte ni
// à sa progression — contrairement à une suppression de compte (réservée à KeyPace),
// qui supprime le compte entier. L'élève peut revenir avec le code de classe.
async function classRemoveStudent(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const { cls, error, status } = await loadClassForManage(user, req.body.classId);
  if (error) return res.status(status).json({ error });
  const studentId = req.body.studentId;
  if (!studentId) return res.status(400).json({ error: 'Élève manquant.' });
  const del = await sb(`/class_members?class_id=eq.${cls.id}&student_id=eq.${encodeURIComponent(studentId)}`, { method: 'DELETE' });
  const row = Array.isArray(del.data) ? del.data[0] : null;
  if (row) await logMemberEvents([{ class_id: cls.id, student_id: row.student_id, actor_id: user.id, action: 'remove', source: 'teacher', joined_at: row.joined_at || null }]);
  return res.json({ ok: true, removed: !!row });
}

// Annule un retrait : remet l'élève dans la classe, avec sa date d'arrivée d'origine. Seulement
// pour un élève dont le retrait de CETTE classe est noté dans le journal (pas un moyen d'ajouter
// n'importe quel compte), et qui appartient toujours au même établissement que la classe.
async function classRestoreStudent(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  if (!canActAsTeacher(user)) return res.status(403).json({ error: 'Réservé aux comptes enseignant.' });
  const { cls, error, status } = await loadClassForManage(user, req.body.classId);
  if (error) return res.status(status).json({ error });
  if (cls.archived) return res.status(400).json({ error: 'Cette classe est archivée.' });
  const studentId = req.body.studentId;
  if (!studentId) return res.status(400).json({ error: 'Élève manquant.' });
  const ev = await sb(`/class_member_events?class_id=eq.${cls.id}&student_id=eq.${encodeURIComponent(studentId)}&action=eq.remove&select=joined_at&order=created_at.desc&limit=1`);
  if (!ev.ok) return res.status(503).json({ error: "L'annulation n'est pas encore activée (mise à jour de la base en attente)." });
  const last = Array.isArray(ev.data) ? ev.data[0] : null;
  if (!last) return res.status(404).json({ error: "Aucun retrait de cet élève n'est noté pour cette classe." });
  const sR = await sb(`/users?id=eq.${encodeURIComponent(studentId)}&select=id,role,institution_id,archived`);
  const st = sR.data && sR.data[0];
  if (!st || st.role !== 'eleve' || st.archived || (cls.institution_id && st.institution_id !== cls.institution_id)) {
    return res.status(404).json({ error: "Cet élève ne peut plus être remis dans la classe (compte supprimé, archivé ou d'un autre établissement)." });
  }
  const ins = await sb('/class_members', {
    method: 'POST',
    headers: { Prefer: 'return=representation,resolution=ignore-duplicates' },
    body: JSON.stringify({ class_id: cls.id, student_id: st.id, ...(last.joined_at ? { joined_at: last.joined_at } : {}) }),
  });
  if (!ins.ok) return res.status(500).json({ error: 'Impossible de remettre cet élève dans la classe.' });
  if (Array.isArray(ins.data) && ins.data.length) await logMemberEvents([{ class_id: cls.id, student_id: st.id, actor_id: user.id, action: 'add', source: 'restore' }]);
  return res.json({ ok: true });
}

/* ── Détail d'un élève (pour le prof qui gère la classe) ── */
async function studentDetail(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  if (!canActAsTeacher(user)) return res.status(403).json({ error: 'Réservé aux comptes enseignant.' });
  const { cls, error, status } = await loadClassForManage(user, req.body.classId);
  if (error) return res.status(status).json({ error });
  const studentId = req.body.studentId;
  if (!studentId) return res.status(400).json({ error: 'Élève manquant.' });
  const mem = await sb(`/class_members?class_id=eq.${cls.id}&student_id=eq.${encodeURIComponent(studentId)}&select=student_id,joined_at,users(username,full_name)`);
  const m = mem.data && mem.data[0];
  if (!m) return res.status(404).json({ error: 'Élève introuvable dans cette classe.' });
  const pr = await sb(`/progress?user_id=eq.${encodeURIComponent(studentId)}&select=data`);
  const data = (pr.data && pr.data[0] && pr.data[0].data) || {};
  const tests = allTests(data); // tous les cours, du plus ancien au plus récent
  // Essais rendus par cet élève dans cette classe — pour y accéder directement
  // depuis sa fiche, sans devoir se souvenir de quel devoir il s'agissait.
  const classAsgR = await sb(`/assignments?class_id=eq.${cls.id}&mode=eq.essay&select=id,title`);
  const classEssays = Array.isArray(classAsgR.data) ? classAsgR.data : [];
  const titleById = {};
  classEssays.forEach((a) => { titleById[a.id] = a.title; });
  let essays = [];
  if (classEssays.length) {
    const ids = classEssays.map((a) => a.id).join(',');
    const essaysR = await sb(`/essay_submissions?student_id=eq.${encodeURIComponent(studentId)}&assignment_id=in.(${ids})&select=assignment_id,word_count,updated_at,teacher_comment,teacher_grade`);
    essays = (Array.isArray(essaysR.data) ? essaysR.data : []).map((s) => ({
      assignmentId: s.assignment_id,
      title: titleById[s.assignment_id] || '',
      words: s.word_count,
      updatedAt: s.updated_at,
      graded: !!(s.teacher_comment || s.teacher_grade),
    })).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }
  return res.json({
    username: m.users ? m.users.username : '?',
    fullName: m.users ? m.users.full_name : null,
    joinedAt: m.joined_at,
    summary: studentSummary(data, Date.now()),
    history: tests.slice(-30),
    keyStats: data.keyStats || null,
    essays,
  });
}

/* ── Élève : rejoindre une classe par code ── */
async function joinByCode(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Connecte-toi pour rejoindre une classe.' });
  // Anti-bruteforce sur le code (même mécanique que le login : 5 échecs →
  // verrou temporaire) — un code fait 6 caractères sur un alphabet de 32,
  // ça reste devinable en boucle par un script sans cette limite.
  if (user.class_join_locked_until && new Date(user.class_join_locked_until) > new Date()) {
    return res.status(429).json({ error: 'Trop de tentatives de code invalide. Réessaie dans quelques minutes.' });
  }
  const code = (req.body.code || '').toUpperCase().trim();
  if (!code) return res.status(400).json({ error: 'Code requis.' });
  const r = await sb(`/classes?invite_code=eq.${encodeURIComponent(code)}&archived=eq.false&select=id,name,institution_id`);
  const cls = r.data && r.data[0];
  // Rejoindre une classe par code est réservé aux élèves rattachés à un
  // établissement, et uniquement pour une classe de CE même établissement —
  // sinon le code seul suffirait à faire entrer n'importe quel compte
  // KeyPace (même sans lien avec l'école) dans la classe et lui donner accès
  // aux devoirs. Les classes de profs indépendants (institution_id null) ne
  // sont donc plus rejoignables par code du tout — un prof indépendant qui
  // veut des élèves doit demander à KeyPace de créer leurs comptes.
  const joinable = cls && cls.institution_id && cls.institution_id === user.institution_id;
  if (!joinable) {
    // Incrément par compare-and-swap (même raison qu'ailleurs : PostgREST n'a
    // pas d'incrément atomique natif) — sans ça, plusieurs tentatives de code
    // envoyées en parallèle par le même compte lisent toutes le même compteur
    // avant qu'aucune n'ait écrit, et le verrou à 5 essais n'est jamais atteint.
    let base = user;
    for (let i = 0; i < 4; i++) {
      const attempts = (base.class_join_failed_attempts || 0) + 1;
      const patch = { class_join_failed_attempts: attempts };
      if (attempts >= 5) { patch.class_join_locked_until = new Date(Date.now() + 15 * 60 * 1000).toISOString(); patch.class_join_failed_attempts = 0; }
      const cas = await sb(`/users?id=eq.${user.id}&class_join_failed_attempts=eq.${base.class_join_failed_attempts || 0}`, { method: 'PATCH', body: JSON.stringify(patch) });
      if (cas.ok && cas.data && cas.data.length) break;
      const fresh = await sb(`/users?id=eq.${user.id}&select=class_join_failed_attempts,class_join_locked_until`);
      base = (fresh.data && fresh.data[0]) || base;
    }
    if (cls && !cls.institution_id) return res.status(403).json({ error: 'Cette classe ne fait pas partie d\'un établissement — elle ne peut pas être rejointe par code.' });
    if (cls) return res.status(403).json({ error: "Ce code appartient à une classe d'un autre établissement que le tien." });
    return res.status(404).json({ error: 'Code de classe invalide.' });
  }
  if (user.class_join_failed_attempts) await sb(`/users?id=eq.${user.id}`, { method: 'PATCH', body: JSON.stringify({ class_join_failed_attempts: 0 }) });
  if (req.body.preview) return res.json({ className: cls.name });

  const exists = await sb(`/class_members?class_id=eq.${cls.id}&student_id=eq.${user.id}&select=id`);
  if (!(exists.data && exists.data[0])) {
    const ins = await sb('/class_members', { method: 'POST', headers: { Prefer: 'return=representation,resolution=ignore-duplicates' }, body: JSON.stringify({ class_id: cls.id, student_id: user.id }) });
    // Avant, le résultat n'était pas vérifié : l'élève lisait « classe rejointe » même si l'inscription
    // avait échoué, et le prof ne le voyait jamais apparaître.
    if (!ins.ok) {
      const again = await sb(`/class_members?class_id=eq.${cls.id}&student_id=eq.${user.id}&select=id`);
      if (!(again.ok && again.data && again.data[0])) return res.status(500).json({ error: "L'inscription dans la classe a échoué. Réessaie dans un instant." });
    } else if (Array.isArray(ins.data) && ins.data.length) {
      await logMemberEvents([{ class_id: cls.id, student_id: user.id, actor_id: user.id, action: 'add', source: 'join-code' }]);
    }
  }
  return res.json({ ok: true, className: cls.name });
}

/* ── Élève : lister les classes que j'ai rejointes ── */
async function myClasses(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const r = await sb(`/class_members?student_id=eq.${encodeURIComponent(user.id)}&select=joined_at,classes(id,name,invite_code,archived)&order=joined_at.desc`);
  const rows = Array.isArray(r.data) ? r.data : [];
  const classes = rows
    .filter((m) => m.classes && !m.classes.archived)
    .map((m) => ({ id: m.classes.id, name: m.classes.name, inviteCode: m.classes.invite_code, joinedAt: m.joined_at }));
  return res.json({ classes });
}

/* ── Devoirs / exercices assignés ── */
// Modules du cours (Expert) assignables comme devoir. Un devoir « module » a mode='module' et
// lesson_id = clé du module ; il est fait quand l'élève a terminé toutes les parties du module
// (marque assignmentsDone['mod:<clé>'] posée par moduleDone(), jamais par le client).
const MODULE_KEYS = ['mail', 'cv', 'mdp', 'lettre', 'adresse', 'signature', 'raccourcis', 'raccourcisav'];
// assignmentDone (devoir fait ou non) : logique pure, dans _class-logic.js.

async function assignmentCreate(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  if (!canActAsTeacher(user)) return res.status(403).json({ error: 'Réservé aux comptes enseignant.' });
  const { cls, error, status } = await loadClassForManage(user, req.body.classId);
  if (error) return res.status(status).json({ error });
  const title = (req.body.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Titre requis.' });
  const isEssay = req.body.mode === 'essay';
  const customText = (isEssay || req.body.mode === 'module') ? null : ((req.body.customText || '').trim() || null);
  const isModule = !isEssay && req.body.mode === 'module';
  if (isModule && !MODULE_KEYS.includes(req.body.lessonId)) return res.status(400).json({ error: 'Module inconnu.' });
  const mode = isEssay ? 'essay' : isModule ? 'module' : (customText ? (req.body.mode === 'vocal' ? 'vocal' : 'written') : null);
  // Une transcription garde son audio source ; les autres essais n'en ont pas.
  const audioUrl = ((mode === 'vocal' || (isEssay && req.body.essayType === 'transcription')) && req.body.audioUrl) ? req.body.audioUrl : null;
  // Consignes d'essai : validées à part (logique pure, testable).
  let essayCols = {};
  if (isEssay) {
    const ev = validateEssayBrief(req.body);
    if (!ev.ok) return res.status(400).json({ error: ev.error });
    essayCols = ev.value;
  }
  // Devoir individuel (remédiation) : l'élève doit être membre de la classe ; un essai reste un devoir de classe.
  let studentId = null;
  if (req.body.studentId) {
    if (isEssay) return res.status(400).json({ error: 'Un essai se donne à toute la classe.' });
    const mem = await sb(`/class_members?class_id=eq.${cls.id}&student_id=eq.${encodeURIComponent(req.body.studentId)}&select=student_id`);
    if (!mem.ok || !Array.isArray(mem.data) || !mem.data[0]) return res.status(400).json({ error: "Cet élève n'est pas dans la classe." });
    studentId = mem.data[0].student_id;
  }
  const row = {
    class_id: cls.id,
    ...(studentId ? { student_id: studentId } : {}), // colonne écrite seulement si utilisée : un devoir de classe ne dépend pas de la migration
    lesson_id: req.body.lessonId || null,
    title,
    target_wpm: isModule ? null : (req.body.targetWpm ? parseInt(req.body.targetWpm, 10) : null),
    due_date: req.body.dueDate || null,
    custom_text: customText,
    mode,
    audio_url: audioUrl,
    ...essayCols,
  };
  const r = await sb('/assignments', { method: 'POST', body: JSON.stringify(row) });
  if (!r.ok || !r.data || !r.data[0]) return res.status(500).json({ error: 'Création impossible.' });
  return res.json({ id: r.data[0].id });
}

async function assignmentList(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const { cls, error, status } = await loadClassForManage(user, req.body.classId);
  if (error) return res.status(status).json({ error });
  const aR = await sb(`/assignments?class_id=eq.${cls.id}&select=*&order=created_at.desc`);
  const assignments = Array.isArray(aR.data) ? aR.data : [];
  const members = await membersOf(cls.id);
  const pmap = await fetchProgressMap(members.map((m) => m.student_id));
  const out = assignments.map((a) => { const targets = assignmentTargets(a, members); const who = a.student_id ? targets[0] : null; return {
    id: a.id,
    lessonId: a.lesson_id,
    title: a.title,
    targetWpm: a.target_wpm,
    dueDate: a.due_date,
    customText: a.custom_text || null,
    mode: a.mode || null,
    audioUrl: a.audio_url || null,
    studentId: a.student_id || null,
    studentName: who ? (who.fullName || who.username) : null,
    essayType: a.essay_type || null,
    essayBrief: a.essay_brief || null,
    minWords: a.min_words || null,
    maxWords: a.max_words || null,
    createdAt: a.created_at,
    total: targets.length,
    doneCount: targets.filter((m) => assignmentDone(pmap[m.student_id] || {}, a)).length,
  }; });
  return res.json({ assignments: out });
}

// "Aujourd'hui" : ce qui mérite l'attention du prof, agrégé sur toutes ses
// classes (les alertes inactif/bloqué existent déjà par classe côté client
// via teacher-overview — pas besoin de les recalculer ici, seulement ce qui
// concerne les devoirs : copies non notées et élèves n'ayant pas rendu).
async function teacherToday(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  if (!canActAsTeacher(user)) return res.status(403).json({ error: 'Réservé aux comptes enseignant.' });
  const classes = await listTeacherClasses(user, { select: 'id,name' });

  const notSubmitted = [];
  const ungradedItems = [];
  let ungradedCount = 0;

  // Requêtes groupées (membres, devoirs, copies, progressions) au lieu d'une série par classe et par devoir.
  const classIds = classes.map((c) => c.id);
  const membersBy = await membersOfMany(classIds);
  const asgParts = await Promise.all(chunks(classIds, 80).map((part) => sb(`/assignments?class_id=in.(${part.map(encodeURIComponent).join(',')})&select=*`)));
  const allAsg = asgParts.flatMap((r) => (Array.isArray(r.data) ? r.data : []));
  const essayIds = allAsg.filter((a) => a.mode === 'essay').map((a) => a.id);
  const subParts = await Promise.all(chunks(essayIds, 120).map((part) => sb(`/essay_submissions?assignment_id=in.(${part.join(',')})&select=assignment_id,teacher_comment,teacher_grade`)));
  const subsBy = {};
  subParts.forEach((r) => (Array.isArray(r.data) ? r.data : []).forEach((x) => { (subsBy[x.assignment_id] = subsBy[x.assignment_id] || []).push(x); }));
  const needProgress = allAsg.some((a) => a.mode !== 'essay');
  const pmapAll = needProgress ? await fetchProgressMap(Object.values(membersBy).flat().map((m) => m.student_id)) : {};
  for (const cls of classes) {
    const members = membersBy[cls.id] || [];
    if (!members.length) continue;
    const total = members.length;
    const assignments = allAsg.filter((a) => a.class_id === cls.id);
    if (!assignments.length) continue;
    const pmap = pmapAll;
    for (const a of assignments) {
      if (a.mode === 'essay') {
        const subs = subsBy[a.id] || [];
        const ungraded = subs.filter((s) => !s.teacher_comment && !s.teacher_grade).length;
        if (ungraded > 0) { ungradedItems.push({ assignmentId: a.id, title: a.title, className: cls.name, count: ungraded }); ungradedCount += ungraded; }
        const missing = total - subs.length;
        if (missing > 0) notSubmitted.push({ assignmentId: a.id, title: a.title, className: cls.name, missing });
      } else {
        const targets = assignmentTargets(a, members);
        const doneCount = targets.filter((m) => assignmentDone(pmap[m.student_id] || {}, a)).length;
        const missing = targets.length - doneCount;
        if (missing > 0) notSubmitted.push({ assignmentId: a.id, title: a.title, className: cls.name, missing });
      }
    }
  }
  notSubmitted.sort((a, b) => b.missing - a.missing);
  ungradedItems.sort((a, b) => b.count - a.count);
  return res.json({ ungradedCount, ungradedItems: ungradedItems.slice(0, 6), notSubmitted: notSubmitted.slice(0, 6) });
}

// Détail par élève d'un devoir NON-essai (les essais ont déjà essayList/essayDetail,
// avec les signaux anti-triche en plus) — qui a fait le devoir, qui non.
async function assignmentDetail(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const aR = await sb(`/assignments?id=eq.${encodeURIComponent(req.body.assignmentId)}&select=*`);
  const a = aR.data && aR.data[0];
  if (!a) return res.status(404).json({ error: 'Devoir introuvable.' });
  const { cls, error, status } = await loadClassForManage(user, a.class_id);
  if (error) return res.status(status).json({ error });
  const members = await membersOf(cls.id);
  const pmap = await fetchProgressMap(members.map((m) => m.student_id));
  // La vitesse réellement atteinte est déjà stockée (lessons[].bestWpm ou
  // assignmentsDone[].wpm) mais n'était jamais renvoyée : le prof voyait
  // seulement "fait" / "pas encore", jamais si l'objectif de vitesse fixé sur
  // le devoir était atteint ou juste "rendu" à une vitesse plus basse.
  const rows = assignmentTargets(a, members)
    .map((m) => {
      const data = pmap[m.student_id] || {};
      let wpm = null;
      if (a.lesson_id) {
        const rec = (data.lessons || {})[a.lesson_id];
        wpm = rec ? rec.bestWpm : null;
      } else if (a.custom_text) {
        const rec = (data.assignmentsDone || {})[a.id];
        wpm = rec ? rec.wpm : null;
      }
      // fullName : la page du devoir affiche le nom de l'élève, comme le reste de l'espace prof (repli : l'identifiant).
      return { studentId: m.student_id, username: m.username, fullName: m.fullName || null, done: assignmentDone(data, a), wpm };
    })
    .sort((x, y) => Number(x.done) - Number(y.done) || (x.fullName || x.username).localeCompare(y.fullName || y.username, 'fr'));
  return res.json({
    assignment: { id: a.id, title: a.title, targetWpm: a.target_wpm, dueDate: a.due_date, studentId: a.student_id || null },
    rows,
  });
}

// Modifie un devoir existant (titre, échéance, et les champs propres à son
// mode déjà fixé à la création) — sans passer par supprimer + retaper.
// Le mode/type n'est volontairement pas modifiable : un devoir essai garde
// son essay_type, un devoir texte/leçon garde son lessonId. Si le type lui-
// même est à revoir, supprimer et recréer reste la bonne solution.
async function assignmentUpdate(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const aR = await sb(`/assignments?id=eq.${encodeURIComponent(req.body.assignmentId)}&select=*`);
  const a = aR.data && aR.data[0];
  if (!a) return res.status(404).json({ error: 'Devoir introuvable.' });
  const { error, status } = await loadClassForManage(user, a.class_id);
  if (error) return res.status(status).json({ error });

  const title = (req.body.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Titre requis.' });
  const row = { title, due_date: req.body.dueDate || null };

  if (a.mode === 'essay') {
    const ev = validateEssayBrief({ essayType: a.essay_type, essayBrief: req.body.essayBrief, minWords: req.body.minWords, maxWords: req.body.maxWords });
    if (!ev.ok) return res.status(400).json({ error: ev.error });
    Object.assign(row, ev.value);
  } else if (a.custom_text) {
    const customText = (req.body.customText || '').trim();
    if (!customText) return res.status(400).json({ error: 'Saisis le texte à taper.' });
    row.custom_text = customText;
    row.target_wpm = req.body.targetWpm ? parseInt(req.body.targetWpm, 10) : null;
  } else {
    row.target_wpm = req.body.targetWpm ? parseInt(req.body.targetWpm, 10) : null;
  }

  await sb(`/assignments?id=eq.${a.id}`, { method: 'PATCH', body: JSON.stringify(row) });
  return res.json({ ok: true });
}

async function assignmentDelete(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const aR = await sb(`/assignments?id=eq.${encodeURIComponent(req.body.assignmentId)}&select=*`);
  const a = aR.data && aR.data[0];
  if (!a) return res.status(404).json({ error: 'Devoir introuvable.' });
  const { error, status } = await loadClassForManage(user, a.class_id);
  if (error) return res.status(status).json({ error });
  // Supprimer l'audio du storage si présent
  if (a.audio_url) {
    const match = a.audio_url.match(/dictation-audio\/(.+)$/);
    if (match) {
      await fetch(`${SUPABASE_URL}/storage/v1/object/dictation-audio/${match[1]}`, {
        method: 'DELETE',
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
      }).catch(() => {});
    }
  }
  await sb(`/assignments?id=eq.${a.id}`, { method: 'DELETE' });
  return res.json({ ok: true });
}

async function myAssignments(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const memR = await sb(`/class_members?student_id=eq.${encodeURIComponent(user.id)}&select=class_id,classes(name,archived)`);
  // Classe archivée : ses devoirs ne sont plus proposés (avant, l'élève les voyait encore alors
  // que la classe avait disparu de sa liste et de celle du prof).
  const mems = (Array.isArray(memR.data) ? memR.data : []).filter((m) => !(m.classes && m.classes.archived));
  const classMap = {};
  mems.forEach((m) => { classMap[m.class_id] = m.classes ? m.classes.name : ''; });
  const ids = Object.keys(classMap);
  if (!ids.length) return res.json({ assignments: [] });
  const aR = await sb(`/assignments?class_id=in.(${ids.join(',')})&select=*&order=created_at.desc`);
  const assignments = (Array.isArray(aR.data) ? aR.data : []).filter((a) => assignmentVisibleTo(a, user.id)); // devoir individuel d'un autre élève : invisible
  const pr = await sb(`/progress?user_id=eq.${encodeURIComponent(user.id)}&select=data`);
  const data = (pr.data && pr.data[0] && pr.data[0].data) || {};
  const out = assignments.map((a) => ({
    id: a.id,
    classId: a.class_id,
    lessonId: a.lesson_id,
    title: a.title,
    targetWpm: a.target_wpm,
    dueDate: a.due_date,
    customText: a.custom_text || null,
    mode: a.mode || null,
    audioUrl: a.audio_url || null,
    className: classMap[a.class_id] || '',
    personal: !!a.student_id,
    done: assignmentDone(data, a),
  }));
  return res.json({ assignments: out });
}

// Prof : rappel à un élève qui n'a pas encore fait un devoir (table student_reminders).
// Un seul rappel en attente par élève et par devoir : un second clic ne crée pas de doublon.
async function remindStudent(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  if (!canActAsTeacher(user)) return res.status(403).json({ error: 'Réservé aux comptes enseignant.' });
  const aR = await sb(`/assignments?id=eq.${encodeURIComponent(req.body.assignmentId)}&select=*`);
  const a = aR.data && aR.data[0];
  if (!a) return res.status(404).json({ error: 'Devoir introuvable.' });
  const { cls, error, status } = await loadClassForManage(user, a.class_id);
  if (error) return res.status(status).json({ error });
  const studentId = req.body.studentId;
  if (!studentId) return res.status(400).json({ error: 'Élève manquant.' });
  const members = await membersOf(cls.id);
  if (!assignmentTargets(a, members).some((m) => m.student_id === studentId)) {
    return res.status(400).json({ error: "Ce devoir ne concerne pas cet élève." });
  }
  const pending = await sb(`/student_reminders?student_id=eq.${encodeURIComponent(studentId)}&assignment_id=eq.${a.id}&seen_at=is.null&select=id`);
  if (pending.ok && Array.isArray(pending.data) && pending.data.length) return res.json({ ok: true, alreadyPending: true });
  const r = await sb('/student_reminders', { method: 'POST', body: JSON.stringify({ student_id: studentId, teacher_id: user.id, assignment_id: a.id }) });
  if (!r.ok) return res.status(500).json({ error: "Rappel impossible à enregistrer." });
  return res.json({ ok: true, alreadyPending: false });
}

// Élève : rappels en attente, renvoyés une seule fois (marqués vus dans la foulée).
// Un rappel sur un devoir fait entre-temps est marqué vu sans être affiché.
async function remindersCheck(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const r = await sb(`/student_reminders?student_id=eq.${encodeURIComponent(user.id)}&seen_at=is.null&select=id,assignment_id,assignments(*)&order=created_at.asc`);
  const rows = (r.ok && Array.isArray(r.data)) ? r.data : [];
  if (!rows.length) return res.json({ reminders: [] });
  await sb(`/student_reminders?id=in.(${rows.map((x) => x.id).join(',')})`, { method: 'PATCH', body: JSON.stringify({ seen_at: new Date().toISOString() }) });
  const pr = await sb(`/progress?user_id=eq.${encodeURIComponent(user.id)}&select=data`);
  const data = (pr.data && pr.data[0] && pr.data[0].data) || {};
  const seen = new Set();
  const reminders = [];
  for (const x of rows) {
    const a = x.assignments;
    if (!a || seen.has(a.id) || !assignmentVisibleTo(a, user.id) || assignmentDone(data, a)) continue;
    seen.add(a.id);
    reminders.push({ assignmentId: a.id, assignmentTitle: a.title });
  }
  return res.json({ reminders });
}

// Élève : un module vient d'être terminé (toutes les parties). Marque posée côté serveur,
// par compare-and-swap comme essaySubmit(), pour ne pas écraser un save-progress concurrent.
async function moduleDone(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const key = req.body.moduleKey;
  if (!MODULE_KEYS.includes(key)) return res.status(400).json({ error: 'Module inconnu.' });
  const r = await markAssignmentDone(user.id, 'mod:' + key, { module: true });
  if (r.ok) return res.json({ ok: true });
  return res.status(500).json({ error: 'Enregistrement impossible.' });
}

// Pose une marque « devoir fait » dans progress.data, côté serveur (essai rendu, module
// terminé). Compare-and-swap sur `rev`, le même compteur que save-progress : avant, ces
// écritures se basaient sur updated_at et n'incrémentaient pas `rev`, si bien qu'une
// sauvegarde du client lue juste avant pouvait les écraser sans s'en apercevoir.
// Ne remplace jamais une marque déjà posée.
async function markAssignmentDone(userId, key, mark) {
  const uid = encodeURIComponent(userId);
  for (let i = 0; i < 5; i++) {
    const pr = await sb(`/progress?user_id=eq.${uid}&select=data,rev,updated_at`);
    const row = pr.data && pr.data[0];
    const data = (row && row.data) || {};
    data.assignmentsDone = data.assignmentsDone || {};
    if (data.assignmentsDone[key]) return { ok: true };
    data.assignmentsDone[key] = { t: Date.now(), ...mark };
    if (!row) {
      const c = await sb('/progress', { method: 'POST', body: JSON.stringify({ user_id: userId, data }) });
      if (c.ok) return { ok: true };
      continue;
    }
    const hasRev = typeof row.rev === 'number';
    const filter = hasRev ? `&rev=eq.${row.rev}` : (row.updated_at ? `&updated_at=eq.${encodeURIComponent(row.updated_at)}` : '');
    const w = await sb(`/progress?user_id=eq.${uid}${filter}`, {
      method: 'PATCH',
      body: JSON.stringify({ data, updated_at: new Date().toISOString(), ...(hasRev ? { rev: row.rev + 1 } : {}) }),
    });
    if (w.ok && w.data && w.data.length) return { ok: true };
  }
  return { ok: false };
}

/* ── Migration des classes jsonb (ancien modèle) vers les tables ── */
async function migrateSelf(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });

  const pr = await sb(`/progress?user_id=eq.${user.id}&select=data`);
  const data = (pr.data && pr.data[0] && pr.data[0].data) || {};
  const legacyClasses = Array.isArray(data.classes) ? data.classes : [];

  // Jamais de promotion depuis `progress.data` : ce blob est écrit par le
  // client (save-progress), donc `role` et `classes` y sont falsifiables. Le
  // rôle ne vient que de users.role ; ici on migre seulement les anciennes
  // classes d'un compte déjà prof ou admin.
  if (!canActAsTeacher(user)) return res.json({ migrated: 0, role: user.role });

  // Évite de re-migrer si des classes existent déjà en table pour ce prof.
  const existing = await sb(`/classes?teacher_id=eq.${user.id}&select=id`);
  if (existing.data && existing.data.length) return res.json({ migrated: 0, role: user.role, alreadyMigrated: true });

  let migrated = 0;
  for (const lc of legacyClasses) {
    const cr = await sb('/classes', {
      method: 'POST',
      body: JSON.stringify({ name: lc.name || 'Classe', teacher_id: user.id, institution_id: user.institution_id || null, invite_code: genInviteCode() }),
    });
    const cls = cr.data && cr.data[0];
    if (!cls) continue;
    await linkTeacher(cls.id, user.id);
    migrated++;
    for (const st of lc.students || []) {
      if (!st.username) continue;
      const su = await sb(`/users?username=eq.${encodeURIComponent(st.username)}&select=id`);
      const sid = su.data && su.data[0] && su.data[0].id;
      if (sid) await sb('/class_members', { method: 'POST', body: JSON.stringify({ class_id: cls.id, student_id: sid }) });
    }
  }
  return res.json({ migrated, role: user.role });
}

/* ────────────────────────────────────────────────────────────────
   Phase 3 : compte établissement (role 'admin').
   Gère ses profs et voit ses élèves déclinés par professeur.
   ──────────────────────────────────────────────────────────────── */

// Charge l'admin depuis le token et vérifie le rôle établissement.
async function adminFromToken(token) {
  const user = await userFromToken(token);
  if (!user) return { error: 'Session invalide.', status: 401 };
  if (!canActAsAdmin(user)) return { error: 'Réservé aux comptes établissement.', status: 403 };
  return { user };
}

// Vue d'ensemble établissement : infos institution + résumé par prof + agrégat global.
async function adminOverview(req, res) {
  const { user, error, status } = await adminFromToken(req.body.token);
  if (error) return res.status(status).json({ error });

  const instR = await sb(`/institutions?id=eq.${user.institution_id}&select=id,name,slug,seat_count,license_expires_at,created_at`);
  const institution = (instR.data && instR.data[0]) || null;

  // Sièges consommés = élèves rattachés (même règle que le contrôle à
  // l'inscription dans register.js) — invisible jusqu'ici dans le dashboard.
  const seatsUsedR = await sb(`/users?institution_id=eq.${user.institution_id}&role=eq.eleve&archived=eq.false&select=id`);
  const seatsUsed = Array.isArray(seatsUsedR.data) ? seatsUsedR.data.length : 0;

  const profsR = await sb(`/users?institution_id=eq.${user.institution_id}&role=eq.prof&archived=eq.false&select=id,username&order=username.asc`);
  const profs = Array.isArray(profsR.data) ? profsR.data : [];

  const clsR = await sb(`/classes?institution_id=eq.${user.institution_id}&archived=eq.false&select=id,name,teacher_id`);
  const classes = Array.isArray(clsR.data) ? clsR.data : [];
  const tmap = await teachersByClass(classes);

  const now = Date.now();
  const allData = [];
  // Vue "directeur" : chaque classe individuellement (décrochage classe par
  // classe) et alertes remontées à l'échelle de l'école, taguées par classe +
  // profs. Une classe peut avoir plusieurs profs : elle est calculée une seule
  // fois puis créditée à chacun d'eux.
  const classBreakdown = [];
  const allAlerts = [];
  const dataByClass = {};
  let unassignedClasses = 0;
  const membersBy = await membersOfMany(classes.map((c) => c.id));
  const pmap = await fetchProgressMap(Object.values(membersBy).flat().map((m) => m.student_id));
  for (const c of classes) {
    const activeProfs = (tmap[c.id] || []).filter((t) => !t.archived);
    const profNames = activeProfs.map((t) => t.username);
    if (!activeProfs.length) unassignedClasses++;
    const members = membersBy[c.id] || [];
    const classStudents = members.map((m) => ({ username: m.username, data: pmap[m.student_id] || {} }));
    dataByClass[c.id] = classStudents.map((st) => st.data);
    classStudents.forEach((st) => allData.push(st.data));
    const agg = aggregateClass(dataByClass[c.id], now);
    const profLabel = profNames.length ? profNames.join(', ') : 'Sans professeur';
    classBreakdown.push({ classId: c.id, className: c.name, profUsername: profLabel, profUsernames: profNames, ...agg });
    const { inactive, stuck } = detectAlerts(classStudents, now);
    inactive.forEach((a) => allAlerts.push({ type: 'inactive', username: a.username, days: a.days, severity: a.days, className: c.name, profUsername: profLabel }));
    stuck.forEach((a) => allAlerts.push({ type: 'stuck', username: a.username, sessions: a.sessions, severity: a.sessions, className: c.name, profUsername: profLabel }));
  }
  const profEntries = profs.map((p) => {
    const mine = classes.filter((c) => (tmap[c.id] || []).some((t) => t.id === p.id));
    return { profId: p.id, username: p.username, classCount: mine.length, studentsData: mine.flatMap((c) => dataByClass[c.id] || []) };
  });
  // Classes les moins actives d'abord (les plus utiles à repérer), alertes
  // les plus sévères d'abord, plafonnées pour rester lisibles sur un dashboard.
  classBreakdown.sort((a, b) => a.activeThisWeek - b.activeThisWeek);
  allAlerts.sort((a, b) => b.severity - a.severity);

  return res.json({
    institution,
    seatsUsed,
    profs: institutionProfSummary(profEntries, now),
    global: aggregateClass(allData, now),
    series: dailySeries(allData, now),
    classes: classBreakdown,
    alerts: allAlerts.slice(0, 8),
    alertsTotal: allAlerts.length,
    unassignedClasses,
  });
}

// Détail d'un prof (ses classes + agrégats), pour l'établissement.
async function profDetail(req, res) {
  const { user, error, status } = await adminFromToken(req.body.token);
  if (error) return res.status(status).json({ error });
  const profId = req.body.profId;
  if (!profId) return res.status(400).json({ error: 'Professeur manquant.' });

  const pR = await sb(`/users?id=eq.${encodeURIComponent(profId)}&select=id,username,role,institution_id`);
  const prof = pR.data && pR.data[0];
  if (!prof || prof.institution_id !== user.institution_id || prof.role !== 'prof') return res.status(404).json({ error: 'Professeur introuvable.' });

  const profClasses = await listTeacherClasses(prof, { select: '*', order: 'created_at.asc' });
  const overview = await buildOverview(profClasses, Date.now());
  return res.json({ prof: { id: prof.id, username: prof.username }, ...overview });
}

// Écran de gestion : profs, classes (avec leurs profs) et sièges. Une seule
// requête pour tout l'écran « Équipe et classes » de l'établissement.
async function adminManage(req, res) {
  const { user, error, status } = await adminFromToken(req.body.token);
  if (error) return res.status(status).json({ error });
  const inst = user.institution_id;

  const profsR = await sb(`/users?institution_id=eq.${inst}&role=eq.prof&archived=eq.false&select=id,username,email&order=username.asc`);
  const profs = Array.isArray(profsR.data) ? profsR.data : [];
  const clsR = await sb(`/classes?institution_id=eq.${inst}&select=id,name,invite_code,archived,teacher_id,created_at&order=name.asc`);
  const classes = Array.isArray(clsR.data) ? clsR.data : [];
  const tmap = await teachersByClass(classes);

  const counts = {};
  if (classes.length) {
    const mR = await sb(`/class_members?class_id=in.(${classes.map((c) => encodeURIComponent(c.id)).join(',')})&select=class_id`);
    (Array.isArray(mR.data) ? mR.data : []).forEach((m) => { counts[m.class_id] = (counts[m.class_id] || 0) + 1; });
  }
  const out = classes.map((c) => ({
    id: c.id, name: c.name, inviteCode: c.invite_code, archived: !!c.archived,
    memberCount: counts[c.id] || 0,
    teachers: (tmap[c.id] || []).filter((t) => !t.archived).map((t) => ({ id: t.id, username: t.username })),
    archivedTeachers: (tmap[c.id] || []).filter((t) => t.archived).map((t) => ({ id: t.id, username: t.username })),
  }));
  const profOut = profs.map((p) => ({
    id: p.id, username: p.username, email: p.email || null,
    classCount: out.filter((c) => !c.archived && c.teachers.some((t) => t.id === p.id)).length,
  }));
  return res.json({ profs: profOut, classes: out });
}

// Affecte les profs d'une classe (remplace la liste). Réservé à l'établissement.
async function classTeachersSet(req, res) {
  const { user, error, status } = await adminFromToken(req.body.token);
  if (error) return res.status(status).json({ error });
  const { cls, error: e2, status: s2 } = await loadClassForManage(user, req.body.classId, { administer: true });
  if (e2) return res.status(s2).json({ error: e2 });
  const checked = await validateTeacherIds(user, req.body.teacherIds);
  if (checked.error) return res.status(400).json({ error: checked.error });

  // Sans la table class_teachers (migration pas encore appliquée), rien ne
  // serait enregistré : on le dit plutôt que d'afficher un faux succès.
  if (!Array.isArray(cls.teacher_ids)) return res.status(503).json({ error: "L'affectation de plusieurs professeurs n'est pas encore activée (mise à jour de la base en attente). Réessaie dans un instant." });
  const current = cls.teacher_ids;
  const toAdd = checked.ids.filter((id) => !current.includes(id));
  // On ne retire que les profs : un lien vers un compte non-prof (ex. ancien
  // lien admin) n'est jamais touché ici.
  const toRemove = current.filter((id) => !checked.ids.includes(id));
  for (const tid of toAdd) await linkTeacher(cls.id, tid);
  if (toRemove.length) {
    await sb(`/class_teachers?class_id=eq.${cls.id}&teacher_id=in.(${toRemove.map(encodeURIComponent).join(',')})`, { method: 'DELETE' });
  }
  // classes.teacher_id = prof principal (premier de la liste), sinon l'admin.
  await sb(`/classes?id=eq.${cls.id}`, { method: 'PATCH', body: JSON.stringify({ teacher_id: checked.ids[0] || user.id }) });
  return res.json({ ok: true });
}

// Élèves de l'établissement avec leurs classes (recherche, élèves sans classe).
async function adminStudents(req, res) {
  const { user, error, status } = await adminFromToken(req.body.token);
  if (error) return res.status(status).json({ error });
  const inst = user.institution_id;
  const uR = await sb(`/users?institution_id=eq.${inst}&role=eq.eleve&archived=eq.false&select=id,username,full_name,created_at&order=username.asc&limit=1000`);
  const users = Array.isArray(uR.data) ? uR.data : [];
  const clsR = await sb(`/classes?institution_id=eq.${inst}&archived=eq.false&select=id,name`);
  const classes = Array.isArray(clsR.data) ? clsR.data : [];
  const cname = {};
  classes.forEach((c) => { cname[c.id] = c.name; });
  const byStudent = {};
  if (classes.length) {
    const mR = await sb(`/class_members?class_id=in.(${classes.map((c) => encodeURIComponent(c.id)).join(',')})&select=class_id,student_id`);
    (Array.isArray(mR.data) ? mR.data : []).forEach((m) => { (byStudent[m.student_id] = byStudent[m.student_id] || []).push({ id: m.class_id, name: cname[m.class_id] }); });
  }
  return res.json({
    students: users.map((u) => ({ id: u.id, username: u.username, fullName: u.full_name || null, classes: byStudent[u.id] || [] })),
    truncated: users.length >= 1000,
  });
}

// Charge et valide des élèves + une liste de classes, tous dans l'établissement de l'admin.
async function loadInstitutionScope(admin, studentIds, classIds) {
  const sids = [...new Set((Array.isArray(studentIds) ? studentIds : []).filter((x) => typeof x === 'string' && x))].slice(0, 300);
  const cids = [...new Set((Array.isArray(classIds) ? classIds : []).filter((x) => typeof x === 'string' && x))];
  if (sids.length) {
    const sR = await sb(`/users?id=in.(${sids.map(encodeURIComponent).join(',')})&select=id,role,institution_id`);
    const ok = (sR.data || []).filter((u) => u.role === 'eleve' && u.institution_id === admin.institution_id);
    if (ok.length !== sids.length) return { error: 'Élève introuvable dans ton établissement.' };
  }
  if (cids.length) {
    const cR = await sb(`/classes?id=in.(${cids.map(encodeURIComponent).join(',')})&institution_id=eq.${admin.institution_id}&archived=eq.false&select=id`);
    if ((cR.data || []).length !== cids.length) return { error: 'Classe introuvable dans ton établissement.' };
  }
  return { sids, cids };
}

// Fixe les classes d'un élève (ajoute / retire dans les classes actives de l'établissement).
async function adminStudentClassesSet(req, res) {
  const { user, error, status } = await adminFromToken(req.body.token);
  if (error) return res.status(status).json({ error });
  const scope = await loadInstitutionScope(user, [req.body.studentId], req.body.classIds);
  if (scope.error) return res.status(404).json({ error: scope.error });
  const studentId = scope.sids[0];
  if (!studentId) return res.status(400).json({ error: 'Élève manquant.' });

  const allCls = await sb(`/classes?institution_id=eq.${user.institution_id}&archived=eq.false&select=id`);
  const activeIds = (allCls.data || []).map((c) => c.id);
  const curR = activeIds.length
    ? await sb(`/class_members?student_id=eq.${encodeURIComponent(studentId)}&class_id=in.(${activeIds.map(encodeURIComponent).join(',')})&select=class_id,joined_at`)
    : { data: [] };
  const currentRows = curR.data || [];
  const current = currentRows.map((m) => m.class_id);
  const toAdd = scope.cids.filter((id) => !current.includes(id));
  const toRemove = current.filter((id) => !scope.cids.includes(id));
  if (toAdd.length) await sb('/class_members', { method: 'POST', headers: { Prefer: 'return=minimal,resolution=ignore-duplicates' }, body: JSON.stringify(toAdd.map((cid) => ({ class_id: cid, student_id: studentId }))) });
  if (toRemove.length) await sb(`/class_members?student_id=eq.${encodeURIComponent(studentId)}&class_id=in.(${toRemove.map(encodeURIComponent).join(',')})`, { method: 'DELETE' });
  await logMemberEvents([
    ...toAdd.map((cid) => ({ class_id: cid, student_id: studentId, actor_id: user.id, action: 'add', source: 'admin' })),
    ...currentRows.filter((m) => toRemove.includes(m.class_id)).map((m) => ({ class_id: m.class_id, student_id: studentId, actor_id: user.id, action: 'remove', source: 'admin', joined_at: m.joined_at || null })),
  ]);
  return res.json({ ok: true });
}

// Déplace (ou ajoute) plusieurs élèves vers une classe : passage de classe de
// fin d'année, ou affectation des élèves restés sans classe.
async function adminStudentsMove(req, res) {
  const { user, error, status } = await adminFromToken(req.body.token);
  if (error) return res.status(status).json({ error });
  const { toClassId, fromClassId } = req.body;
  if (!toClassId) return res.status(400).json({ error: 'Classe de destination manquante.' });
  const scope = await loadInstitutionScope(user, req.body.studentIds, [toClassId, ...(fromClassId ? [fromClassId] : [])]);
  if (scope.error) return res.status(404).json({ error: scope.error });
  if (!scope.sids.length) return res.status(400).json({ error: 'Aucun élève sélectionné.' });
  const sidList = scope.sids.map(encodeURIComponent).join(',');
  const already = await sb(`/class_members?class_id=eq.${encodeURIComponent(toClassId)}&student_id=in.(${sidList})&select=student_id`);
  const alreadyIds = new Set((Array.isArray(already.data) ? already.data : []).map((m) => m.student_id));
  await sb('/class_members', { method: 'POST', headers: { Prefer: 'return=minimal,resolution=ignore-duplicates' }, body: JSON.stringify(scope.sids.map((sid) => ({ class_id: toClassId, student_id: sid }))) });
  let removed = [];
  if (fromClassId && fromClassId !== toClassId) {
    const del = await sb(`/class_members?class_id=eq.${encodeURIComponent(fromClassId)}&student_id=in.(${sidList})`, { method: 'DELETE' });
    removed = Array.isArray(del.data) ? del.data : [];
  }
  await logMemberEvents([
    ...scope.sids.filter((sid) => !alreadyIds.has(sid)).map((sid) => ({ class_id: toClassId, student_id: sid, actor_id: user.id, action: 'add', source: 'admin' })),
    ...removed.map((m) => ({ class_id: fromClassId, student_id: m.student_id, actor_id: user.id, action: 'remove', source: 'admin', joined_at: m.joined_at || null })),
  ]);
  return res.json({ ok: true, moved: scope.sids.length });
}

// Mot de passe temporaire pour un élève ou un prof de l'établissement. Affiché
// une seule fois à l'admin (jamais stocké en clair) ; la personne devra en
// choisir un nouveau à sa prochaine connexion, et ses sessions ouvertes sont coupées.
async function adminResetPassword(req, res) {
  const { user, error, status } = await adminFromToken(req.body.token);
  if (error) return res.status(status).json({ error });
  const userId = req.body.userId;
  if (!userId) return res.status(400).json({ error: 'Compte manquant.' });
  const tR = await sb(`/users?id=eq.${encodeURIComponent(userId)}&select=id,username,role,institution_id`);
  const target = tR.data && tR.data[0];
  if (!target || target.institution_id !== user.institution_id || !['eleve', 'prof'].includes(target.role)) {
    return res.status(404).json({ error: 'Compte introuvable.' });
  }
  const tempPassword = genInviteCode().slice(0, 4) + genInviteCode().slice(0, 4);
  await sb(`/users?id=eq.${target.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ password_hash: hashPassword(sha256hex(tempPassword)), must_change_password: true }),
  });
  await sessions.revokeAllSessions(sb, target.id); // toutes les sessions ouvertes de ce compte sont coupées
  return res.json({ ok: true, username: target.username, tempPassword });
}

/* ────────────────────────────────────────────────────────────────
   Certificats de niveau (dactylographie). Émis et signés par le serveur,
   vérifiables publiquement par code/QR. 1 certificat par utilisateur.
   ──────────────────────────────────────────────────────────────── */

function genCertCode() {
  return 'KP-' + genInviteCode() + genInviteCode(); // ex. KP-AB12CD-EF34GH (sans le tiret interne)
}

// L'élève soumet le résultat d'un examen de certification (écrit ou dictée vocale).
async function certExamPass(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const mode = req.body.mode === 'vocal' ? 'vocal' : 'written';
  const wpm = parseInt(req.body.wpm, 10) || 0;
  const acc = parseInt(req.body.acc, 10) || 0;
  const gaze = parseInt(req.body.gazePct, 10) || 0;
  const fullName = (req.body.fullName || '').trim();
  if (!fullName) return res.status(400).json({ error: 'Nom complet requis.' });
  if (gaze < CERT_MIN_GAZE) return res.status(400).json({ error: `Regard sur l'écran insuffisant (${gaze}% < ${CERT_MIN_GAZE}%). Refais l'examen en gardant les yeux sur l'écran.`, code: 'GAZE' });
  if (acc < CERT_MIN_ACC) return res.status(400).json({ error: `Précision insuffisante (${acc}% < ${CERT_MIN_ACC}%).`, code: 'ACC' });
  if (wpm < CERT_MIN_WPM) return res.status(400).json({ error: `Vitesse insuffisante (${wpm} < ${CERT_MIN_WPM} mpm).`, code: 'WPM' });
  // Borne de plausibilité (anti-forge) : au-delà, la valeur est rejetée.
  if (wpm > 250 || acc > 100 || gaze > 100) return res.status(400).json({ error: 'Valeurs de résultat invalides.', code: 'INVALID' });
  const minMs = certMinPlausibleMs();
  const timeMs = Number(req.body.timeMs);
  if (!Number.isFinite(timeMs) || timeMs < minMs) {
    return res.status(400).json({ error: 'Résultat incohérent avec la longueur du texte (temps trop court).', code: 'INVALID' });
  }

  const exR = await sb(`/certificates?user_id=eq.${user.id}&select=*`);
  const ex = exR.data && exR.data[0];
  const f = {
    full_name: fullName,
    written_wpm: ex ? ex.written_wpm : null,
    vocal_wpm: ex ? ex.vocal_wpm : null,
    written_gaze: ex ? ex.written_gaze : null,
    vocal_gaze: ex ? ex.vocal_gaze : null,
  };
  if (mode === 'written') { f.written_wpm = wpm; f.written_gaze = gaze; }
  else { f.vocal_wpm = wpm; f.vocal_gaze = gaze; }
  const best = Math.max(f.written_wpm || 0, f.vocal_wpm || 0);
  const level = levelFor(best);
  const code = ex ? ex.code : genCertCode();
  const signature = certSign({ code, userId: user.id, w: f.written_wpm, v: f.vocal_wpm, name: fullName });

  if (ex) {
    await sb(`/certificates?id=eq.${ex.id}`, { method: 'PATCH', body: JSON.stringify({ ...f, level, signature, updated_at: new Date().toISOString() }) });
  } else {
    const ins = await sb('/certificates', { method: 'POST', body: JSON.stringify({ user_id: user.id, code, ...f, level, signature }) });
    if (!ins.ok || !ins.data || !ins.data[0]) return res.status(500).json({ error: 'Émission impossible.' });
  }
  const r2 = await sb(`/certificates?user_id=eq.${user.id}&select=*`);
  return res.json({ ok: true, certificate: certPublic((r2.data && r2.data[0]) || { code, full_name: fullName, level, ...f }) });
}

// Récupère le certificat de l'utilisateur connecté (pour la page Progrès).
async function certGet(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const r = await sb(`/certificates?user_id=eq.${user.id}&select=*`);
  const c = r.data && r.data[0];
  return res.json({ certificate: c ? certPublic(c) : null });
}

// Vérification PUBLIQUE d'un certificat par code (page ?cert=CODE / QR). Sans auth.
async function certVerify(req, res) {
  const code = (req.body.code || '').trim().toUpperCase();
  if (!code) return res.status(400).json({ error: 'Code manquant.' });
  const r = await sb(`/certificates?code=eq.${encodeURIComponent(code)}&select=*`);
  const c = r.data && r.data[0];
  if (!c) return res.status(404).json({ valid: false, error: 'Certificat introuvable.' });
  const expect = certSign({ code: c.code, userId: c.user_id, w: c.written_wpm, v: c.vocal_wpm, name: c.full_name });
  if (!safeEqual(expect, String(c.signature || ''))) return res.status(409).json({ valid: false, error: 'Signature invalide : ce certificat a été altéré.' });
  return res.json({ valid: true, certificate: certPublic(c) });
}

// DÉSACTIVÉ (août 2026) — ancien lien d'invitation par classe (?join=teacherUserId_classIdx_inviteToken),
// modèle jsonb indexé par position dans un tableau, remplacé par le système
// de code de classe (`join-code`, invite_code en base). Plus aucun code du
// front ne génère ce type de lien ; l'action restait routable et exécutable
// par n'importe qui la connaissant, sans bénéfice — neutralisée comme
// legacyStudentStats ci-dessous plutôt que supprimée, au cas où un lien très
// ancien traînerait encore quelque part.
async function legacyJoin(req, res) {
  return res.status(410).json({ error: "Ce type de lien d'invitation n'est plus valide. Demande un nouveau code à ton professeur." });
}

// DÉSACTIVÉ (juil. 2026) — cette action de l'ancien modèle jsonb renvoyait les
// stats de n'importe quel utilisateur par son username, SANS vérifier son
// appartenance à la classe de l'appelant (fuite inter-établissement). Le suivi
// élève passe désormais par `student-detail`, correctement autorisé
// (loadClassForManage). L'action est neutralisée ; le client ne l'utilise plus.
async function legacyStudentStats(req, res) {
  return res.status(410).json({ error: 'Action dépréciée. Utilise le suivi de classe.' });
}

const AUDIO_BUCKET = 'dictation-audio';
const MAX_AUDIO_PER_TEACHER = 10;

async function audioUpload(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  if (!canActAsTeacher(user)) {
    return res.status(403).json({ error: 'Réservé aux comptes enseignant.' });
  }
  const { audioBase64, mimeType = 'audio/webm', prevPath } = req.body;
  if (!audioBase64) return res.status(400).json({ error: 'Audio manquant.' });

  // Limite : compter les devoirs actifs avec audio_url pour ce prof
  const classIds = (await listTeacherClasses(user, { select: 'id' })).map(c => c.id);
  if (classIds.length) {
    const aR = await sb(`/assignments?class_id=in.(${classIds.join(',')})&audio_url=not.is.null&select=id`);
    const count = Array.isArray(aR.data) ? aR.data.length : 0;
    if (count >= MAX_AUDIO_PER_TEACHER) {
      return res.status(429).json({ error: `Limite de ${MAX_AUDIO_PER_TEACHER} dictées audio atteinte. Supprime un devoir avec audio pour en créer un nouveau.` });
    }
  }

  // Supprimer l'ancien fichier si réenregistrement
  if (prevPath) {
    const safe = prevPath.replace(/[^a-zA-Z0-9/_.-]/g, '');
    if (/^[0-9a-f-]+\/\d+\.webm$/.test(safe)) {
      await fetch(`${SUPABASE_URL}/storage/v1/object/${AUDIO_BUCKET}/${safe}`, {
        method: 'DELETE',
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
      }).catch(() => {});
    }
  }

  // Upload vers Supabase Storage
  const audioBuffer = Buffer.from(audioBase64, 'base64');
  const fileName = `${user.id}/${Date.now()}.webm`;
  const upR = await fetch(`${SUPABASE_URL}/storage/v1/object/${AUDIO_BUCKET}/${fileName}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': mimeType,
      'x-upsert': 'false',
    },
    body: audioBuffer,
  });
  if (!upR.ok) return res.status(500).json({ error: "Erreur lors de l'upload audio." });

  const audioUrl = `${SUPABASE_URL}/storage/v1/object/public/${AUDIO_BUCKET}/${fileName}`;
  return res.json({ audioUrl, storagePath: fileName });
}

/* ── Essais : rendu élève + lecture prof ─────────────────────────
   Contrairement aux autres devoirs (booléen déduit de progress.data),
   un essai est stocké dans essay_submissions et relu par le prof. ── */

// Charge un devoir de type essai + sa classe, en vérifiant que l'élève y appartient.
async function loadEssayForStudent(user, assignmentId) {
  const aR = await sb(`/assignments?id=eq.${encodeURIComponent(assignmentId)}&select=*`);
  const a = aR.data && aR.data[0];
  if (!a) return { error: 'Devoir introuvable.', status: 404 };
  if (a.mode !== 'essay') return { error: 'Ce devoir n’est pas un essai.', status: 400 };
  const mR = await sb(`/class_members?class_id=eq.${encodeURIComponent(a.class_id)}&student_id=eq.${encodeURIComponent(user.id)}&select=id`);
  if (!mR.data || !mR.data[0]) return { error: 'Accès refusé.', status: 403 };
  return { a };
}

// Élève : dépose ou met à jour son essai.
async function essaySubmit(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const { a, error, status } = await loadEssayForStudent(user, req.body.assignmentId);
  if (error) return res.status(status).json({ error });

  const content = sanitizeEssayContent(a.essay_type, req.body.content);
  if (!content) return res.status(400).json({ error: 'Type d’essai inconnu.' });
  const v = validateEssaySubmission(a, content);
  if (!v.ok) return res.status(400).json({ error: v.error });

  const row = {
    assignment_id: a.id,
    student_id: user.id,
    content,
    word_count: v.words,
    keystroke_stats: sanitizeEssayStats(req.body.stats),
    updated_at: new Date().toISOString(),
  };
  // Upsert sur (assignment_id, student_id) : l'élève peut corriger son rendu.
  const r = await sb('/essay_submissions', {
    method: 'POST',
    headers: { Prefer: 'return=representation,resolution=merge-duplicates' },
    body: JSON.stringify(row),
  });
  if (!r.ok) return res.status(500).json({ error: 'Enregistrement impossible.' });

  // Marque le devoir comme fait dans progress.data (cohérent avec assignmentDone).
  // Écriture par compare-and-swap (sur updated_at) plutôt qu'un simple
  // lire-modifier-écrire : sans ça, un save-progress du client (déclenché par
  // la fin d'un autre exercice) arrivé entre notre lecture et notre écriture
  // était silencieusement écrasé — cette écriture-ci réécrivait tout le blob
  // `data` à partir d'une version déjà périmée, effaçant la progression que
  // le client venait d'enregistrer entre-temps. On relit et réessaie si
  // `updated_at` a changé depuis notre lecture (quelqu'un d'autre a écrit).
  try { await markAssignmentDone(user.id, a.id, { essay: true, words: v.words }); }
  catch { /* le rendu est enregistré : ne pas échouer sur le marqueur */ }

  return res.json({ ok: true, words: v.words });
}

// Élève : relit son propre rendu (pour reprendre sa copie).
async function essayMine(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  const { a, error, status } = await loadEssayForStudent(user, req.body.assignmentId);
  if (error) return res.status(status).json({ error });
  const sR = await sb(`/essay_submissions?assignment_id=eq.${a.id}&student_id=eq.${encodeURIComponent(user.id)}&select=content,word_count,updated_at,teacher_comment,teacher_grade`);
  const s = sR.data && sR.data[0];
  return res.json({
    assignment: {
      id: a.id, title: a.title, essayType: a.essay_type, essayBrief: a.essay_brief,
      minWords: a.min_words, maxWords: a.max_words, dueDate: a.due_date, audioUrl: a.audio_url || null,
    },
    submission: s ? {
      content: s.content || {}, words: s.word_count, updatedAt: s.updated_at,
      teacherComment: s.teacher_comment || null, teacherGrade: s.teacher_grade || null,
    } : null,
  });
}

// Prof : liste les copies rendues d'un essai (sans le texte intégral).
async function essayList(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  if (!canActAsTeacher(user)) return res.status(403).json({ error: 'Réservé aux comptes enseignant.' });
  const aR = await sb(`/assignments?id=eq.${encodeURIComponent(req.body.assignmentId)}&select=*`);
  const a = aR.data && aR.data[0];
  if (!a) return res.status(404).json({ error: 'Devoir introuvable.' });
  const { cls, error, status } = await loadClassForManage(user, a.class_id);
  if (error) return res.status(status).json({ error });

  const members = await membersOf(cls.id);
  const sR = await sb(`/essay_submissions?assignment_id=eq.${a.id}&select=student_id,word_count,keystroke_stats,updated_at,teacher_comment,teacher_grade`);
  const subs = {};
  (sR.data || []).forEach((s) => { subs[s.student_id] = s; });
  const pmap = await fetchProgressMap(members.map((m) => m.student_id));
  const now = Date.now();

  const rows = members.map((m) => {
    const s = subs[m.student_id];
    if (!s) return { studentId: m.student_id, username: m.username, fullName: m.fullName, submitted: false };
    const baseline = studentSummary(pmap[m.student_id] || {}, now).avgWpm;
    const sig = essayWritingSignals(s.keystroke_stats, s.word_count, { baselineWpm: baseline });
    return {
      studentId: m.student_id, username: m.username, fullName: m.fullName, submitted: true,
      words: s.word_count, updatedAt: s.updated_at,
      suspicion: sig.suspicion, flags: sig.flags,
      hasFeedback: !!(s.teacher_comment || s.teacher_grade),
    };
  });
  rows.sort((x, y) => Number(y.submitted) - Number(x.submitted) || x.username.localeCompare(y.username));

  return res.json({
    assignment: {
      id: a.id, title: a.title, essayType: a.essay_type, essayBrief: a.essay_brief,
      minWords: a.min_words, maxWords: a.max_words, dueDate: a.due_date,
    },
    total: members.length,
    submittedCount: rows.filter((r) => r.submitted).length,
    rows,
  });
}

// Prof : lit une copie complète + ses signaux d'écriture.
async function essayDetail(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  if (!canActAsTeacher(user)) return res.status(403).json({ error: 'Réservé aux comptes enseignant.' });
  const aR = await sb(`/assignments?id=eq.${encodeURIComponent(req.body.assignmentId)}&select=*`);
  const a = aR.data && aR.data[0];
  if (!a) return res.status(404).json({ error: 'Devoir introuvable.' });
  const { error, status } = await loadClassForManage(user, a.class_id);
  if (error) return res.status(status).json({ error });

  const sR = await sb(`/essay_submissions?assignment_id=eq.${a.id}&student_id=eq.${encodeURIComponent(req.body.studentId)}&select=*,users(username,full_name)`);
  const s = sR.data && sR.data[0];
  if (!s) return res.status(404).json({ error: 'Aucun rendu de cet élève.' });

  const pmap = await fetchProgressMap([s.student_id]);
  const baseline = studentSummary(pmap[s.student_id] || {}, Date.now()).avgWpm;
  const sig = essayWritingSignals(s.keystroke_stats, s.word_count, { baselineWpm: baseline });
  const def = essayTypeDef(a.essay_type);

  return res.json({
    assignment: {
      id: a.id, title: a.title, essayType: a.essay_type, essayBrief: a.essay_brief,
      minWords: a.min_words, maxWords: a.max_words,
    },
    fields: def ? def.fields.map((f) => ({ key: f.key, label: f.label, multiline: f.multiline })) : [],
    submission: {
      studentId: s.student_id,
      username: s.users ? s.users.username : '?',
      fullName: s.users ? s.users.full_name : null,
      content: s.content || {},
      words: s.word_count,
      submittedAt: s.submitted_at,
      updatedAt: s.updated_at,
      teacherComment: s.teacher_comment || null,
      teacherGrade: s.teacher_grade || null,
    },
    signals: sig,
    baselineWpm: baseline,
  });
}

// Prof : enregistre une note et/ou un commentaire sur une copie déjà rendue.
async function essayFeedback(req, res) {
  const user = await userFromToken(req.body.token);
  if (!user) return res.status(401).json({ error: 'Session invalide.' });
  if (!canActAsTeacher(user)) return res.status(403).json({ error: 'Réservé aux comptes enseignant.' });
  const aR = await sb(`/assignments?id=eq.${encodeURIComponent(req.body.assignmentId)}&select=class_id`);
  const a = aR.data && aR.data[0];
  if (!a) return res.status(404).json({ error: 'Devoir introuvable.' });
  const { error, status } = await loadClassForManage(user, a.class_id);
  if (error) return res.status(status).json({ error });
  const studentId = req.body.studentId;
  if (!studentId) return res.status(400).json({ error: 'Élève manquant.' });
  const comment = (req.body.comment || '').trim().slice(0, 4000) || null;
  const grade = (req.body.grade || '').trim().slice(0, 20) || null;
  const r = await sb(`/essay_submissions?assignment_id=eq.${encodeURIComponent(req.body.assignmentId)}&student_id=eq.${encodeURIComponent(studentId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ teacher_comment: comment, teacher_grade: grade }),
  });
  if (!r.ok) return res.status(500).json({ error: 'Enregistrement impossible.' });
  return res.json({ ok: true });
}

module.exports = async function handler(req, res) {
  setCorsOrigin(req, res);
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).end();

  const action = (req.body || {}).action;
  try {
    switch (action) {
      case 'teacher-overview': return await teacherOverview(req, res);
      case 'teacher-today': return await teacherToday(req, res);
      case 'class-create': return await classCreate(req, res);
      case 'class-rename': return await classRename(req, res);
      case 'class-goals-set': return await classGoalsSet(req, res);
      case 'my-goals': return await myGoals(req, res);
      case 'class-settings-set': return await classSettingsSet(req, res);
      case 'class-archive': return await classArchive(req, res);
      case 'class-restore': return await classRestore(req, res);
      case 'archived-classes': return await archivedClasses(req, res);
      case 'class-detail': return await classDetail(req, res);
      case 'class-feed': return await classFeed(req, res);
      case 'class-remove-student': return await classRemoveStudent(req, res);
      case 'class-restore-student': return await classRestoreStudent(req, res);
      case 'student-detail': return await studentDetail(req, res);
      case 'join-code': return await joinByCode(req, res);
      case 'my-classes': return await myClasses(req, res);
      case 'assignment-create': return await assignmentCreate(req, res);
      case 'assignment-list': return await assignmentList(req, res);
      case 'assignment-detail': return await assignmentDetail(req, res);
      case 'assignment-update': return await assignmentUpdate(req, res);
      case 'assignment-delete': return await assignmentDelete(req, res);
      case 'my-assignments': return await myAssignments(req, res);
      case 'module-done': return await moduleDone(req, res);
      case 'remind-student': return await remindStudent(req, res);
      case 'reminders-check': return await remindersCheck(req, res);
      case 'audio-upload': return await audioUpload(req, res);
      // essais
      case 'essay-submit': return await essaySubmit(req, res);
      case 'essay-mine': return await essayMine(req, res);
      case 'essay-list': return await essayList(req, res);
      case 'essay-detail': return await essayDetail(req, res);
      case 'essay-feedback': return await essayFeedback(req, res);
      case 'migrate-self': return await migrateSelf(req, res);
      // établissement (role admin)
      case 'admin-overview': return await adminOverview(req, res);
      case 'prof-detail': return await profDetail(req, res);
      case 'admin-manage': return await adminManage(req, res);
      case 'class-teachers-set': return await classTeachersSet(req, res);
      case 'admin-students': return await adminStudents(req, res);
      case 'admin-student-classes-set': return await adminStudentClassesSet(req, res);
      case 'admin-students-move': return await adminStudentsMove(req, res);
      case 'admin-reset-password': return await adminResetPassword(req, res);
      // certificats
      case 'cert-exam-pass': return await certExamPass(req, res);
      case 'cert-get': return await certGet(req, res);
      case 'cert-verify': return await certVerify(req, res);
      // legacy (ancien modèle jsonb)
      case 'join': return await legacyJoin(req, res);
      case 'stats': return await legacyStudentStats(req, res);
      default: return res.status(400).json({ error: 'Action inconnue.' });
    }
  } catch (e) {
    console.error('classes handler error [action=' + action + ']:', e);
    return res.status(500).json({ error: 'Erreur serveur.' });
  }
};

module.exports.assignmentDone = assignmentDone; // exposé pour les tests

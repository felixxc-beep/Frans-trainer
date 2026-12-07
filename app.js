const DATA_URL = "./data/course.json?v=20261030-trajet2-reports-1";
const VARIANT_DATA_URL = "./data/exercise-variants.json?v=20261127-negation-verbes-1-review-2-reports-3-check-5";
const STORAGE_KEY = "monParcoursProgressV1";
const ACTIVE_SESSION_KEY = "monParcoursActiveSessionV1";
const MASTERY_ATTEMPTS_KEY = "monParcoursMasteryAttemptsV1";
const MASTERY_SERVER_CACHE_KEY = "monParcoursMasteryServerCacheV1";
const ASSIGNMENTS_CACHE_KEY = "monParcoursAssignmentsCacheV1";
const VERB_EVIDENCE_KEY = "monParcoursVerbEvidenceV1";
const VERB_SERVER_CACHE_KEY = "monParcoursVerbServerCacheV1";
const TASK_ROUNDS_KEY = "monParcoursTaskRoundsV1";
const APP_VERSION = "20261127-negation-verbes-1-error-answers-1-review-2-reports-3-resume-4-check-5-sync-6";
const INACTIVITY_TIMEOUT_MS = 60000;
const MAX_DYNAMIC_NUMBER_ALL = 101;
const ACCENTS = ["é", "è", "ê", "ë", "à", "â", "ç", "ù", "û", "ô", "î", "ï"];
const EXERCISES = {
  "assignment-mixed": { type: "mixed", label: "Taakleerdoelen", labelFr: "Objectifs du devoir", short: "Taak", shortFr: "Devoir" },
  "vocab-nl-fr": { type: "vocabulary", label: "Nederlands → Frans", labelFr: "Néerlandais → français", short: "Woordenschat", shortFr: "Vocabulaire" },
  "vocab-fr-nl": { type: "vocabulary", label: "Frans → Nederlands", labelFr: "Français → néerlandais", short: "Woordenschat", shortFr: "Vocabulaire" },
  "verb-nl-inf": { type: "verb", label: "Nederlands → Frans", labelFr: "Néerlandais → français", short: "Werkwoorden", shortFr: "Verbes" },
  "verb-fr-nl": { type: "verb", label: "Frans → Nederlands", labelFr: "Français → néerlandais", short: "Werkwoorden", shortFr: "Verbes" },
  "verb-nl-conj": { type: "verb", label: "Vertaal en vervoeg vanuit Nederlands", labelFr: "Traduire et conjuguer depuis le néerlandais", short: "Vervoegen", shortFr: "Conjuguer" },
  "verb-fr-conj": { type: "verb", label: "Vervoegen vanuit Frans", labelFr: "Conjuguer depuis le français", short: "Vervoegen", shortFr: "Conjuguer" },
  "verb-rule-recognition": { type: "verb", label: "De uitgangen herkennen", labelFr: "Reconnaître les terminaisons", short: "Regel", shortFr: "Règle" },
  "phrase-nl-fr": { type: "phrase", label: "Nederlandse zin → Franse zin", labelFr: "Phrase néerlandaise → phrase française", short: "Zinnen", shortFr: "Phrases" },
  "grammar": { type: "grammar_rule", label: "Grammatica toepassen", labelFr: "Appliquer la grammaire", short: "Grammatica", shortFr: "Grammaire" },
  "number-nl-fr": { type: "number", label: "Cijfer → Frans", labelFr: "Nombre → français", short: "Getallen", shortFr: "Nombres" },
  "number-fr-nl": { type: "number", label: "Frans → cijfer", labelFr: "Français → nombre", short: "Getallen", shortFr: "Nombres" },
  "number-recognition": { type: "number", label: "Frans herkennen → kies cijfer", labelFr: "Reconnaître un nombre → choisir le chiffre", short: "Herkennen", shortFr: "Reconnaître" }
};
Object.assign(EXERCISES, {
  "curated-context": { type: "curated", label: "In een zin", labelFr: "En contexte", short: "Context", shortFr: "Contexte" },
  "curated-actes": { type: "curated", label: "Taalhandelingen", labelFr: "Actes de parole", short: "Zinnen", shortFr: "Phrases" },
  "curated-conjugation": { type: "curated", label: "Werkwoorden in een zin", labelFr: "Verbes dans une phrase", short: "Werkwoorden", shortFr: "Verbes" },
  "curated-grammar": { type: "curated", label: "Grammatica in een zin", labelFr: "Grammaire en contexte", short: "Grammatica", shortFr: "Grammaire" },
  "curated-spelling": { type: "curated", label: "Spelling in een zin", labelFr: "Orthographe en contexte", short: "Spelling", shortFr: "Orthographe" },
  "curated-number": { type: "curated", label: "Getallen in context", labelFr: "Nombres en contexte", short: "Getallen", shortFr: "Nombres" },
  "curated-revision": { type: "curated", label: "Alles door elkaar", labelFr: "Révision du trajet", short: "Herhaling", shortFr: "Révision" }
});
const TYPE_EXERCISES = {
  vocabulary: ["vocab-nl-fr", "vocab-fr-nl"],
  verb: ["verb-nl-inf", "verb-fr-nl", "verb-nl-conj", "verb-fr-conj", "verb-rule-recognition"],
  phrase: ["phrase-nl-fr"],
  grammar_rule: [],
  number: ["number-recognition", "number-fr-nl", "number-nl-fr"]
};

const state = {
  data: null,
  variantBank: { version: 1, variants: [] },
  variantBankError: null,
  trajectoryIndex: 0,
  selectedUnitOrder: null,
  selectedScope: null,
  session: null,
  pendingStartAction: null,
  activeAssignmentId: null,
  assignments: { items: [], loading: false, loaded: false },
  roundAnswerDrafts: Object.create(null),
  progress: loadProgress(),
  mastery: {
    localAttempts: loadMasteryAttempts(),
    serverRows: [],
    acceptedAttemptIds: [],
    records: null,
    refreshing: false
  },
  verbEvidence: { local: loadVerbEvidence(), server: [], refreshing: false },
  view: "loading"
};

const app = document.querySelector("#app");
const settingsDialog = document.querySelector("#settings-dialog");
const identityDialog = document.querySelector("#identity-dialog");
const identityButton = document.querySelector("#identityButton");
let identityCompletionTimer = null;
let activeAnswerInput = null;
const strictToggle = document.querySelector("#strict-accents");
strictToggle.checked = state.progress.settings.strictAccents;
strictToggle.disabled = true;

document.addEventListener("click", handleClick);
document.addEventListener("submit", handleSubmit);
document.addEventListener("change", handleChange);
document.addEventListener("input", handlePracticeActivity);
document.addEventListener("focusin", function (event) {
  if (event.target && (event.target.name === "answer" || /^gap-\d+$/.test(event.target.name || "")))
    activeAnswerInput = event.target;
});
document.addEventListener("visibilitychange", handleVisibilityChange);
if (window.addEventListener) window.addEventListener("pagehide", handlePageHide);
if (window.addEventListener) window.addEventListener("focus", function () {
  if (["home", "assignments", "assignment-detail"].includes(state.view)) refreshStudentAssignments();
});
if (window.addEventListener) window.addEventListener("monparcours:sync-status", renderSyncStatus);
if (window.addEventListener) window.addEventListener("monparcours:sync-complete", function () {
  refreshMasteryFromServer();
  refreshVerbEvidenceFromServer();
  refreshStudentAssignments();
});
if (identityButton) identityButton.addEventListener("click", handleIdentityButtonClick);

function handleIdentityButtonClick(event) {
  event.stopPropagation();
  openIdentityDialog();
}

function handleChange(event) {
  if (event.target.name === "exercise") updateSessionSizePicker();
  if (event.target.name === "session-size") {
    state.progress.settings.sessionSize = event.target.value === "all" ? "all" : Number(event.target.value);
    saveProgress();
    updateSessionPlan();
  }
}

function handleClick(event) {
  const control = event.target.closest("[data-action]");
  if (!control) return;
  const action = control.dataset.action;
  if (state.session && control.closest(".practice-shell")) markPracticeActivity();

  if (action === "retry-sync" && window.MonParcoursSync) { window.MonParcoursSync.scheduleFlush(); return; }
  if (action === "home") {
    leaveSessionUnfinished();
    state.activeAssignmentId = null;
    renderHome();
  }
  if (action === "view-assignments") renderAssignments();
  if (action === "view-assignment") launchAssignment(control.dataset.id);
  if (action === "show-assignment-detail") renderAssignmentDetail(control.dataset.id);
  if (action === "launch-assignment") launchAssignment(control.dataset.id);
  if (action === "open-settings") settingsDialog.showModal();
  if (action === "open-identity") openIdentityDialog();
  if (action === "close-identity" && identityDialog) identityDialog.close();
  if (action === "toggle-identity-method") setIdentityMethod(control.dataset.method || "school_email");
  if (action === "switch-student-identity") {
    if (identityCompletionTimer) clearTimeout(identityCompletionTimer);
    identityCompletionTimer = null;
    leaveSessionUnfinished();
    if (window.StudentIdentity) window.StudentIdentity.switchToLocal();
    state.mastery.serverRows = [];
    state.mastery.acceptedAttemptIds = [];
    state.verbEvidence.server = [];
    invalidateMasteryRecords();
    state.pendingStartAction = null;
    state.assignments = { items: [], loading: false, loaded: false };
    state.roundAnswerDrafts = Object.create(null);
    state.activeAssignmentId = null;
    localStorage.removeItem(ASSIGNMENTS_CACHE_KEY);
    const identityForm = document.querySelector("#identity-form");
    if (identityForm) identityForm.reset();
    setIdentityMethod("school_email");
    updateIdentityUi();
    const identityMessage = document.querySelector("#identity-message");
    setUiMessage(identityMessage, "L'élève précédent a été déconnecté. Connecte le nouvel élève.", "De vorige leerling is afgekoppeld. Meld de nieuwe leerling aan.");
  }
  if (action === "select-trajectory") {
    state.trajectoryIndex = Number(control.dataset.index);
    renderHome();
  }
  if (action === "select-unit") {
    state.activeAssignmentId = null;
    state.selectedUnitOrder = Number(control.dataset.order);
    renderUnit();
  }
  if (action === "back-unit") {
    leaveSessionUnfinished();
    if (state.activeAssignmentId) renderAssignmentDetail(state.activeAssignmentId);
    else renderUnit();
  }
  if (action === "step-trajectory") {
    leaveSessionUnfinished();
    renderHome();
    scrollToStepTarget("#trajectory-heading");
  }
  if (action === "step-part") {
    leaveSessionUnfinished();
    renderHome();
    scrollToStepTarget("#unit-heading");
  }
  if (action === "step-content") {
    leaveSessionUnfinished();
    renderUnit();
  }
  if (action === "choose-scope") {
    state.activeAssignmentId = null;
    state.selectedScope = {
      unitOrder: Number(control.dataset.order),
      block: control.dataset.block || "",
      subsection: control.dataset.subsection || "",
      category: control.dataset.category || "",
      itemId: control.dataset.itemId || "",
      title: control.dataset.title || ""
    };
    if (hasRequiredStudentIdentity()) renderSetup();
    else requestRequiredIdentity({
      kind: "open_setup",
      trajectoryIndex: state.trajectoryIndex,
      unitOrder: state.selectedUnitOrder,
      scope: JSON.parse(JSON.stringify(state.selectedScope))
    });
  }
  if (action === "start-session") startSession(control.dataset.mode);
  if (action === "next-question") nextQuestion();
  if (action === "consult-round") consultRoundCourse();
  if (action === "report-round-item") reportRoundItem();
  if (action === "close-consult") {
    const dialog = document.querySelector("#round-consult-dialog");
    if (dialog) dialog.close();
  }
  if (action === "insert-accent") insertAccent(control.dataset.accent);
  if (action === "view-progress") renderProgress();
  if (action === "view-difficult") renderDifficult();
  if (action === "continue-session") continueLastSession();
  if (action === "practice-test-errors") practiceTestErrors();
  if (action === "practice-difficult") practiceDifficult();
  if (action === "reset-progress") {
    if (window.confirm("Veux-tu effacer toute ta progression locale ?\n\nWil je alle lokale voortgang op dit toestel wissen?")) {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(MASTERY_ATTEMPTS_KEY);
      localStorage.removeItem(MASTERY_SERVER_CACHE_KEY);
      state.progress = defaultProgress();
      state.mastery.localAttempts = [];
      state.mastery.serverRows = [];
      state.mastery.acceptedAttemptIds = [];
      invalidateMasteryRecords();
      strictToggle.checked = true;
      settingsDialog.close();
      renderHome();
    }
  }
}

function handleSubmit(event) {
  if (event.target.id === "identity-form") {
    event.preventDefault();
    submitStudentIdentity(event.target);
    return;
  }
  if (event.target.id === "answer-form") {
    event.preventDefault();
    const session = state.session;
    const question = session && session.questions[session.index];
    const submit = event.target.querySelector(".submit-button");
    if (!question || !submit || submit.hidden || submit.disabled) return;
    const formData = new FormData(event.target);
    const rawAnswer = question.variantScoring === "multi_gap"
      ? question.gaps.map(function (_, index) { return formData.get("gap-" + index) || ""; })
      : formData.get("answer") || "";
    const hasAnswer = Array.isArray(rawAnswer) ? rawAnswer.some(function (value) { return String(value).trim(); }) : String(rawAnswer).trim();
    if (!hasAnswer) {
      showAnswerCheckNotice("Écris d’abord une réponse.", "Vul eerst een antwoord in.");
      focusAnswer();
      return;
    }
    // A resumed task may be rendered before its round data is available.
    // Do not register an attempt until the corresponding round is ready.
    if (session.assignment_round_number && !currentRoundItemState(session, question)) {
      showAnswerCheckNotice("Le devoir n’est pas encore chargé. Réessaie dans un instant.", "De taak is nog niet geladen. Probeer straks opnieuw; je antwoord blijft staan.");
      refreshStudentAssignments();
      return;
    }
    try {
      submitAnswer(rawAnswer);
    } catch (error) {
      console.error("Answer check failed", error);
      // A failure may occur after an attempt was recorded. Do not silently repeat it.
      submit.disabled = true;
      showAnswerCheckNotice("La vérification a été interrompue. Recharge la page (Ctrl+F5).", "Het controleren is onderbroken. Vernieuw de pagina (Ctrl+F5).");
    }
  }
}

function showAnswerCheckNotice(fr, nl) {
  const feedback = document.querySelector("#feedback");
  if (!feedback) return;
  const inline = feedback.className.includes("feedback-inline");
  feedback.className = "feedback visible wrong" + (inline ? " feedback-inline" : "");
  feedback.innerHTML = '<div class="feedback-body"><p class="feedback-main-message">' + uiText(fr,nl) + '</p></div>';
}

function currentStudentIdentity() {
  if (window.StudentIdentity) return window.StudentIdentity.getCurrentStudentIdentity();
  return { provider: "local", subject: "local", displayName: "Lokale leerling", className: "Alleen op dit toestel", verified: false };
}

function hasRequiredStudentIdentity(identity) {
  const current = identity || currentStudentIdentity();
  return current.provider === "school_email" && current.verified === true && Boolean(current.subject);
}

function updateIdentityUi() {
  const identity = currentStudentIdentity();
  const label = document.querySelector("#identity-label");
  if (label) label.innerHTML = identity.provider === "local" ? uiText("Se connecter", "Aanmelden") : escapeHtml(identity.displayName);
  const current = document.querySelector("#identity-current");
  if (current) current.innerHTML = identity.provider === "local"
    ? uiText("Connecte-toi avec ton adresse scolaire avant de commencer.", "Meld je aan met je schoolmail voordat je een oefening start.", "ui-block")
    : escapeHtml(identity.displayName + " · " + identity.className) + (identity.provider === "school_code" ? uiText("Mode dépannage", "Herstelmodus") : "");
  const switchButton = document.querySelector("#switch-student-button");
  if (switchButton) switchButton.hidden = identity.provider === "local";
  renderSyncStatus();
}

function renderSyncStatus() {
  const button = document.querySelector("#sync-status-button");
  if (!button || !window.MonParcoursSync) return;
  const identity = currentStudentIdentity();
  const status = window.MonParcoursSync.getStatus();
  button.hidden = !identity.verified;
  if (button.hidden) return;
  button.textContent = status.pending ? "Nog te verzenden: " + status.pending + " · opnieuw proberen" : "Geen wachtende verzendingen";
  button.disabled = !status.pending;
}

function setIdentityMethod(method) {
  const selected = method === "school_code" ? "school_code" : "school_email";
  const form = document.querySelector("#identity-form");
  const emailFields = document.querySelector("#school-email-fields");
  const codeFields = document.querySelector("#school-code-fields");
  if (form && form.elements && form.elements.identity_method) form.elements.identity_method.value = selected;
  if (emailFields) {
    emailFields.hidden = selected !== "school_email";
    emailFields.querySelectorAll("input").forEach(function (input) { input.disabled = selected !== "school_email"; });
  }
  if (codeFields) {
    codeFields.hidden = selected !== "school_code";
    codeFields.querySelectorAll("input").forEach(function (input) { input.disabled = selected !== "school_code"; });
  }
  const message = document.querySelector("#identity-message");
  if (selected === "school_email") setUiMessage(message, "Connecte-toi avec ton adresse scolaire.", "Meld aan met je schoolmail. Je hebt geen klascode of leerlingcode nodig.");
  else setUiMessage(message, "Saisis les codes reçus de ton professeur.", "Vul de klascode en leerlingcode in die je van je leerkracht kreeg.");
}

function openIdentityDialog(requiredMessage) {
  if (!identityDialog) return;
  updateIdentityUi();
  const fields = document.querySelector("#identity-fields");
  const message = document.querySelector("#identity-message");
  const remoteAvailable = Boolean(window.StudentIdentity && window.StudentIdentity.isRemoteAvailable());
  if (fields) fields.hidden = !remoteAvailable;
  if (remoteAvailable) setIdentityMethod("school_email");
  if (remoteAvailable) {
    if (requiredMessage) setUiMessage(message, "Connecte-toi d'abord avec ton adresse scolaire pour enregistrer ta progression.", requiredMessage);
    else setUiMessage(message, "Connecte-toi avec ton adresse scolaire.", "Meld aan met je schoolmail. Je hebt geen klascode of leerlingcode nodig.");
  } else if (hasRequiredStudentIdentity()) {
    setUiMessage(message, "Ton profil déjà connecté reste utilisable hors ligne.", "Je eerder gekoppelde schoolmail blijft bruikbaar terwijl je offline bent.");
  } else {
    setUiMessage(message, "Pas de connexion. Aucun élève n'a encore été connecté sur cet appareil.", "Geen internetverbinding. Op dit toestel is nog geen leerling met schoolmail gekoppeld; een oefening starten kan nu niet.");
  }
  identityDialog.showModal();
}

function requestRequiredIdentity(pendingAction) {
  state.pendingStartAction = pendingAction || state.pendingStartAction;
  openIdentityDialog("Meld je eerst aan met je schoolmail zodat je voortgang wordt bewaard.");
}

function resumePendingStartAction() {
  const pending = state.pendingStartAction;
  if (!pending || !hasRequiredStudentIdentity()) return false;
  state.pendingStartAction = null;
  if (identityDialog && identityDialog.open) identityDialog.close();
  if (pending.kind === "setup") {
    state.trajectoryIndex = pending.trajectoryIndex;
    state.selectedUnitOrder = pending.unitOrder;
    state.selectedScope = pending.scope;
    startSession(pending.mode, pending);
    return true;
  }
  if (pending.kind === "open_setup") {
    state.trajectoryIndex = pending.trajectoryIndex;
    state.selectedUnitOrder = pending.unitOrder;
    state.selectedScope = pending.scope;
    renderSetup();
    return true;
  }
  if (pending.kind === "prepared") {
    beginSession(pending.questions, pending.mode, pending.exerciseKey, pending.title, pending.metadata);
    return true;
  }
  if (pending.kind === "assignment") {
    if (pending.id) launchAssignment(pending.id);
    else renderAssignments();
    return true;
  }
  if (pending.kind === "assignment_launch") {
    launchAssignment(pending.id);
    return true;
  }
  return false;
}

async function submitStudentIdentity(form) {
  const message = document.querySelector("#identity-message");
  const submits = form.querySelectorAll ? Array.from(form.querySelectorAll('button[type="submit"]')) : [form.querySelector('button[type="submit"]')].filter(Boolean);
  const method = String(new FormData(form).get("identity_method") || "school_email");
  const provider = method === "school_code" ? "school_code" : "school_email";
  if (!window.StudentIdentity) return;
  submits.forEach(function (submit) { submit.disabled = true; });
  if (provider === "school_email") setUiMessage(message, "Vérification de l'adresse…", "Schoolmail controleren…");
  else setUiMessage(message, "Vérification des codes…", "Codes controleren…");
  try {
    const connectedIdentity = await window.StudentIdentity.connectFromForm(provider, form);
    if (state.session && state.session.identity_subject !== connectedIdentity.subject) leaveSessionUnfinished();
    restoreMasteryServerCache();
    restoreVerbServerCache();
    refreshMasteryFromServer();
    refreshVerbEvidenceFromServer();
    restoreAssignmentCache();
    refreshStudentAssignments();
    updateIdentityUi();
    form.reset();
    setIdentityMethod("school_email");
    if (provider === "school_email") {
      setUiMessage(message, "Connexion réussie. Ton exercice va s'ouvrir.", "Gelukt. Je oefening wordt geopend en je voortgang wordt veilig bewaard.");
      scheduleIdentityDialogCompletion(connectedIdentity, true);
    } else if (message) {
      setUiMessage(message, "Code de dépannage accepté.", "Herstelidentiteit gekoppeld. Voor een nieuwe oefensessie blijft aanmelden met schoolmail verplicht.");
      scheduleIdentityDialogCompletion(connectedIdentity, false);
    }
    if (window.MonParcoursSync) window.MonParcoursSync.scheduleFlush();
  } catch (error) {
    if (message) {
      if (error && error.message === "STUDENT_NOT_FOUND") {
        setUiMessage(message, "Ces codes sont inconnus. Vérifie-les.", "Deze combinatie werd niet gevonden. Controleer beide codes.");
      } else if (error && error.message === "STUDENT_EMAIL_NOT_FOUND") {
        setUiMessage(message, "Cette adresse scolaire est inconnue. Vérifie-la ou demande de l'aide à ton professeur.", "Dit schoolmailadres is niet bekend. Controleer het adres of vraag je leerkracht om het aan je profiel toe te voegen.");
      } else if (error && error.message === "STUDENT_INACTIVE") {
        setUiMessage(message, "Ce profil ou cette classe n'est pas actif. Demande de l'aide à ton professeur.", "Dit leerlingprofiel of deze klas is niet actief. Vraag je leerkracht om dit te controleren.");
      } else if (error && error.message === "INVALID_SCHOOL_EMAIL") {
        setUiMessage(message, "Utilise une adresse qui se termine par @camposturnhout.be.", "Gebruik een geldig schoolmailadres dat eindigt op @camposturnhout.be.");
      } else if (error && error.message === "INVALID_STUDENT_CODES") {
        setUiMessage(message, "Vérifie les codes : au moins 3 caractères pour la classe et 8 pour l'élève.", "Controleer de codes: de klascode heeft minstens 3 tekens en de leerlingcode minstens 8.");
      } else if (error && error.message === "SUPABASE_NOT_CONFIGURED") {
        setUiMessage(message, "Pas de connexion en ligne. Aucun profil scolaire n'est encore lié à cet appareil.", "Geen internetverbinding of online koppeling. Omdat op dit toestel nog geen schoolmail is gekoppeld, kun je nu geen oefening starten.");
      } else {
        if (navigator.onLine === false) setUiMessage(message, "Pas de connexion. Cette adresse ne peut pas être vérifiée maintenant.", "Geen internetverbinding. Een schoolmail die nog niet op dit toestel is gekoppeld, kan nu niet worden gecontroleerd.");
        else setUiMessage(message, "Le serveur est temporairement indisponible. Réessaie dans un instant.", "De server kon je schoolmail tijdelijk niet controleren. Probeer het over enkele ogenblikken opnieuw.");
      }
    }
  } finally {
    submits.forEach(function (submit) { submit.disabled = false; });
  }
}

function scheduleIdentityDialogCompletion(connectedIdentity, resumePending) {
  if (identityCompletionTimer) clearTimeout(identityCompletionTimer);
  const connectedSubject = connectedIdentity.subject;
  identityCompletionTimer = setTimeout(function () {
    identityCompletionTimer = null;
    const current = currentStudentIdentity();
    if (!current || current.subject !== connectedSubject) return;
    const resumed = resumePending ? resumePendingStartAction() : false;
    if (!resumed && identityDialog && identityDialog.open) identityDialog.close();
  }, 650);
}

function initializeIdentity() {
  updateIdentityUi();
  restoreMasteryServerCache();
  restoreVerbServerCache();
  restoreAssignmentCache();
  if (window.MonParcoursSync) window.MonParcoursSync.scheduleFlush();
}

async function loadCourse() {
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error("De cursus kon niet worden geladen (" + response.status + ").");
    const data = await response.json();
    if (!Array.isArray(data.trajectories)) throw new Error("De cursus bevat geen trajecten.");
    data.trajectories.forEach(function (trajectory, trajectoryIndex) {
      (trajectory.items || []).forEach(function (item, itemIndex) {
        item._id = trajectory.trajectory + "::" + itemIndex;
        item._trajectoryIndex = trajectoryIndex;
      });
    });
    state.data = data;
    await loadVariantBank();
    invalidateMasteryRecords();
    if (!restoreActiveSession()) renderHome();
    refreshMasteryFromServer();
    refreshVerbEvidenceFromServer();
    refreshStudentAssignments();
  } catch (error) {
    app.innerHTML = '<section class="error-card"><p class="eyebrow">' + uiText("Échec du chargement", "Laden mislukt") + '</p><h1>' + uiText("Le cours n'a pas pu être ouvert.", "De cursus kon niet worden geopend.") + '</h1><p>' + uiText("Vérifie ta connexion puis recharge la page.", "Controleer je verbinding en laad de pagina opnieuw.") + '</p><p>' + uiText("Ouvre cette application via un serveur web local.", "Open deze map via een lokale webserver; dubbelklikken op index.html is niet voldoende.") + '</p></section>';
  }
}

async function loadVariantBank() {
  if (!window.MonParcoursExerciseVariants) return;
  try {
    const response = await fetch(VARIANT_DATA_URL);
    if (!response.ok) throw new Error("Variant data could not be loaded (" + response.status + ")");
    const bank = await response.json();
    window.MonParcoursExerciseVariants.validateBank(bank, state.data);
    state.variantBank = bank;
    state.variantBankError = null;
  } catch (error) {
    state.variantBankError = error;
    console.error("Curated exercise variants unavailable; legacy course remains usable.", error);
  }
}

function curatedQuestions(variantIds) {
  const engine = window.MonParcoursExerciseVariants;
  if (!engine || !state.data) return [];
  const selected = new Set(variantIds || []);
  return state.variantBank.variants.filter(function (variant) { return selected.has(variant.id); })
    .map(function (variant) { return engine.compileVariant(variant, state.data); });
}

function curatedVariantsForUnit(trajectory, unit) {
  if (!trajectory || !unit) return [];
  if (window.MonParcoursExerciseVariants && window.MonParcoursExerciseVariants.eligibleVariants) {
    const goals = itemsForUnit(trajectory,unit).filter(isExerciseItem).map(function (item) {return item.id;});
    return window.MonParcoursExerciseVariants.eligibleVariants(state.variantBank, state.data,
      { trajectory: trajectory.trajectory, top_category: unit.top_category, lesson: unit.title },
      undefined);
  }
  const unitItems = itemsForUnit(trajectory, unit);
  const unitIds = new Set(unitItems.map(function (item) { return item.id; }));
  const trajectoryIds = new Set(trajectory.items.map(function (item) { return item.id; }));
  const unitIsRevision = /^Action/i.test(unit.top_category);
  return (state.variantBank.variants || []).filter(function (variant) {
    if (variant.trajectory !== trajectory.trajectory) return false;
    if (variant.kind === "revision") return unitIsRevision;
    if (unitIsRevision) return false;
    const targets = variant.scoring === "multi_gap"
      ? variant.gaps.flatMap(function (gap) { return gap.targets; }) : variant.targets;
    const ids = targets.map(function (target) { return typeof target === "string" ? target : target.item_id; });
    if (ids.some(function (id) { return unitIds.has(id); })) return true;
    if (ids.some(function (id) { return trajectoryIds.has(id); })) return false;
    if (variant.kind === "grammar") {
      const index = window.MonParcoursExerciseVariants.itemIndex(state.data);
      const verbGoals = ids.length && ids.every(function (id) { return index.get(id) && index.get(id).top_category === "Atelier Verbes"; });
      return unit.top_category === (verbGoals ? "Atelier Verbes" : "Atelier Grammaire");
    }
    return variant.kind === "context" || variant.kind === "actes" ? unit.top_category === "Atelier Parole" :
      variant.kind === "conjugation" ? unit.top_category === "Atelier Verbes" :
      variant.kind === "grammar" ? unit.top_category === "Atelier Grammaire" :
      variant.kind === "spelling" ? unit.top_category === "Comment écrire ?" :
      variant.kind === "number" ? unit.top_category === "Chiffres et lettres" : false;
  });
}

function curatedVariantsForScope(exerciseKey, scopeOverride) {
  if (!exerciseKey || !exerciseKey.startsWith("curated-")) return [];
  const trajectory = currentTrajectory();
  const unit = currentUnit();
  const scope = scopeOverride || state.selectedScope || {};
  if (!trajectory || !unit) return [];
  const wanted = exerciseKey.slice("curated-".length);
  // The mixed Trajet 2 tile is a curated scope, not a new permanent mastery goal.
  if (trajectory.trajectory === "Trajet 2" && unit.top_category === "Atelier Grammaire" &&
      unit.title === "La négation" && scope.category === "Mélange")
    return curatedVariantsForUnit(trajectory,unit).filter(function (variant) {
      return variant.kind === wanted && variant.scope_kind === "mixed";
    });
  if (window.MonParcoursExerciseVariants && window.MonParcoursExerciseVariants.eligibleVariants) {
    const path = Object.assign({}, scope, {trajectory:trajectory.trajectory,top_category:unit.top_category,lesson:unit.title});
    const items = itemsForScope(trajectory,unit,scope).filter(isExerciseItem);
    const broadUnit = !scope.block && !scope.subsection && !scope.category && !scope.itemId;
    const goals = /^Action/i.test(unit.top_category) || !items.length || broadUnit ? undefined : items.map(function (item) {return item.id;});
    return window.MonParcoursExerciseVariants.eligibleVariants(state.variantBank,state.data,path,goals)
      .filter(function (variant) {return variant.kind === wanted;});
  }
  const all = curatedVariantsForUnit(trajectory, unit).filter(function (variant) {
    return variant.kind === wanted && (!variant.required_subsection || scope.subsection === variant.required_subsection);
  });
  if (!scope.block && !scope.subsection && !scope.category && !scope.itemId) return all;
  const scopeIds = new Set(itemsForScope(trajectory, unit, scope).map(function (item) { return item.id; }));
  return all.filter(function (variant) {
    return window.MonParcoursExerciseVariants.matchesScope(variant, scopeIds, true);
  });
}

function curatedKeysForScope(scopeOverride) {
  return ["context", "actes", "conjugation", "grammar", "spelling", "number", "revision"]
    .map(function (kind) { return "curated-" + kind; })
    .filter(function (key) { return curatedVariantsForScope(key, scopeOverride).length > 0; });
}

function curatedCountForScope(scope) {
  return curatedKeysForScope(scope).reduce(function (total, key) {
    return total + curatedVariantsForScope(key, scope).length;
  }, 0);
}

function renderHome() {
  if (!state.data) return;
  state.view = "home";
  state.session = null;
  const trajectory = state.data.trajectories[state.trajectoryIndex];
  const last = state.progress.lastSession;
  const difficultCount = getDifficultItems("vocabulary").length;
  const overallMastery = masterySummaryForItems(allCourseItems());

  app.innerHTML =
    '<section class="hero">' +
      '<div><h1>' + uiText("Que veux-tu travailler ?", "Wat wil je oefenen?") + '</h1><p class="brand-tagline">' + uiText("Apprendre. S’entraîner. Progresser.", "Leren. Oefenen. Vooruitgaan.") + '</p></div>' +
    '</section>' +
    assignmentHomeSection() +
    '<section class="quick-grid" aria-label="Jouw overzicht">' +
      dashboardCard("Continuer", "Verder oefenen", last ? (last.titleFr || last.title) : "Choisis d'abord une partie", last ? (last.titleNl || last.title) : "Kies eerst een onderdeel", last ? "Reprends où tu t'es arrêté" : "Ta dernière session apparaîtra ici", last ? "Ga door waar je stopte" : "Je laatste sessie verschijnt hier", "continue-session", !last, "play") +
      dashboardCard("Mes mots difficiles", "Mijn moeilijke woorden", difficultCount + (difficultCount === 1 ? " mot" : " mots"), difficultCount + " " + (difficultCount === 1 ? "woord" : "woorden"), "Répète ce qui n'est pas encore acquis", "Herhaal wat nog niet vlot gaat", "view-difficult", false, "spark") +
      masteryDashboardCard(overallMastery) +
    '</section>' +
    journeySteps(1) +
    '<div class="home-browser">' +
    '<section aria-labelledby="trajectory-heading">' +
      '<div class="section-heading home-heading"><h2 id="trajectory-heading">' + uiText("Choisis ton Trajet", "Kies je Trajet") + '</h2></div>' +
      '<div class="trajectory-grid">' +
        state.data.trajectories.map(function (entry, index) {
          const stats = trajectoryStats(index);
          const total = (entry.items || []).length;
          const activeTotal = (entry.items || []).filter(isExerciseItem).length;
          return '<button class="trajectory-card" type="button" data-action="select-trajectory" data-index="' + index + '" aria-pressed="' + (index === state.trajectoryIndex) + '">' +
            '<span class="trajectory-number"><strong>' + escapeHtml(entry.trajectory) + '</strong><span class="trajectory-total">' + uiText(activeTotal + " objectifs", activeTotal + " leerdoelen") + '</span></span>' +
            '<small class="trajectory-progress">' + uiText(stats.practiced + " / " + activeTotal + " objectifs actifs travaillés", stats.practiced + " / " + activeTotal + " actieve leerdoelen geoefend") + '</small>' +
          '</button>';
        }).join("") +
      '</div>' +
    '</section>' +
    '<section aria-labelledby="unit-heading">' +
      '<div class="section-heading home-heading"><h2 id="unit-heading">' + uiText("Parties de " + trajectory.trajectory, "Onderdelen van " + trajectory.trajectory) + '</h2><span class="step-label">' + (trajectory.items || []).filter(isExerciseItem).length + '</span></div>' +
      '<div class="unit-list">' +
        trajectory.units.map(function (unit) {
          const count = exerciseItemCount(itemsForUnit(trajectory, unit).filter(isExerciseItem));
          const curatedCount = curatedVariantsForUnit(trajectory, unit).length;
          return '<button class="unit-card' + (/^Action/i.test(unit.top_category) ? ' tone-revision' : '') + '" type="button" data-action="select-unit" data-order="' + unit.order + '">' +
            '<span class="unit-order">' + unit.order + '</span>' +
            '<span class="unit-copy"><strong>' + contentIcon(contentTypeKey(unit.top_category)) + escapeHtml(unit.top_category) + '</strong><small>' + escapeHtml(unit.title) + '</small></span>' +
            '<span class="unit-meta">' + (count || curatedCount ? learningCountsHtml(count, curatedCount, /^Action/i.test(unit.top_category)) : uiText("Information", "Cursusinfo")) + '<span class="unit-arrow" aria-hidden="true">→</span></span>' +
          '</button>';
        }).join("") +
      '</div>' +
    '</section></div>';
  focusApp();
}

function restoreAssignmentCache() {
  const identity = currentStudentIdentity();
  try {
    const cache = JSON.parse(localStorage.getItem(ASSIGNMENTS_CACHE_KEY));
    state.assignments.items = cache && cache.identity_subject === identity.subject && Array.isArray(cache.items) ? cache.items : [];
    state.assignments.loaded = Boolean(cache && cache.identity_subject === identity.subject);
  } catch (error) {
    state.assignments.items = [];
    state.assignments.loaded = false;
  }
}

async function refreshStudentAssignments() {
  if (state.assignments.loading || !state.data || !window.MonParcoursSupabase || !window.MonParcoursSupabase.isConfigured()) return false;
  const identity = currentStudentIdentity();
  const token = window.StudentIdentity && window.StudentIdentity.getSyncCredential && window.StudentIdentity.getSyncCredential();
  if (!identity.verified || !token) return false;
  state.assignments.loading = true;
  try {
    const items = await window.MonParcoursSupabase.rpc("get_student_assignments", { p_identity_token: token });
    if (!Array.isArray(items) || currentStudentIdentity().subject !== identity.subject) return false;
    items.forEach(mergeAssignmentRounds);
    state.assignments.items = items;
    state.assignments.loaded = true;
    localStorage.setItem(ASSIGNMENTS_CACHE_KEY, JSON.stringify({ identity_subject: identity.subject, items: items, updated_at: new Date().toISOString() }));
    if (state.view === "home") renderHome();
    else if (state.view === "assignments") renderAssignments();
    else if (state.view === "assignment-detail") renderAssignmentDetail(state.activeAssignmentId);
    return true;
  } catch (error) {
    return false;
  } finally {
    state.assignments.loading = false;
  }
}

function assignmentById(id) {
  return state.assignments.items.find(function (assignment) { return assignment.id === id; });
}

function assignmentCourseItems(assignment) {
  if (!assignment || !state.data) return [];
  const index = new Map(allCourseItems().filter(isExerciseItem).map(function (item) { return [item.id, item]; }));
  return (assignment.item_ids || []).map(function (id) { return index.get(id); }).filter(Boolean);
}

function roundStore() {
  try {
    const value = JSON.parse(localStorage.getItem(TASK_ROUNDS_KEY));
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch (error) { return {}; }
}

function roundsForAssignment(assignment) {
  if (!assignment) return [];
  const identity = currentStudentIdentity();
  const saved = roundStore()[identity.subject + ":" + assignment.id];
  return saved && Array.isArray(saved.rounds) ? saved.rounds.filter(function (round) {
    return round && Number.isInteger(round.number) && Array.isArray(round.selected_item_ids) &&
      round.items && typeof round.items === "object";
  }) : [];
}

function saveAssignmentRounds(assignment, rounds) {
  if (!assignment) return;
  const identity = currentStudentIdentity();
  if (!identity || !identity.subject) return;
  const saved = roundStore();
  saved[identity.subject + ":" + assignment.id] = { rounds: rounds, updated_at: new Date().toISOString() };
  localStorage.setItem(TASK_ROUNDS_KEY, JSON.stringify(saved));
}

function mergeAssignmentRounds(assignment) {
  if (!assignment || assignment.completion_strategy !== "rounds" || !Array.isArray(assignment.rounds)) return;
  const local = roundsForAssignment(assignment);
  assignment.rounds.forEach(function (serverRound) {
    const existing = local.find(function (round) { return round.number === serverRound.number; });
    if (!existing) { local.push(serverRound); return; }
    if (existing.selected_item_ids.join("\u001f") !== serverRound.selected_item_ids.join("\u001f")) {
      Object.assign(existing, serverRound);
      return;
    }
    serverRound.selected_item_ids.forEach(function (id) {
      const remote = serverRound.items[id];
      const own = existing.items[id];
      const report = (assignment.reports || []).find(function (entry) {
        return entry.round_number === serverRound.number && entry.item_id === id;
      });
      const rejected = report && report.status === "rejected";
      const correctedAfterReturn = rejected && (remote && remote.completed_at && report.resolved_at &&
        new Date(remote.completed_at) > new Date(report.resolved_at) ||
        own && own.returned_for_retry && own.completed_at);
      existing.items[id] = { wrong_count: Math.max(Number(own && own.wrong_count || 0), Number(remote && remote.wrong_count || 0)),
        consulted: Boolean(own && own.consulted || remote && remote.consulted),
        completed_at: report && report.status === "pending" || rejected && !correctedAfterReturn ? null :
          own && own.completed_at || remote && remote.completed_at || null,
        completion_kind: correctedAfterReturn ? "correct" : remote && remote.completion_kind || own && own.completion_kind || null,
        reported_pending: report ? report.status === "pending" : Boolean(own && own.reported_pending),
        returned_for_retry: Boolean(own && own.returned_for_retry),
        wrong_since_return: own && own.wrong_since_return,
        attempt_history: own && own.attempt_history || [] };
    });
  });
  (assignment.reports || []).forEach(function (report) {
    const round = local.find(function (entry) { return entry.number === report.round_number; });
    const item = round && round.items[report.item_id];
    if (!item) return;
    item.reported_pending = report.status === "pending";
    if (report.status === "pending") item.completed_at = null;
    if (report.status === "rejected") {
      if (!item.returned_for_retry) { item.wrong_since_return = 0; item.attempt_history = []; }
      item.returned_for_retry = true;
      if (item.completed_at && report.resolved_at && new Date(item.completed_at) > new Date(report.resolved_at))
        item.completion_kind = "correct";
      if (item.completion_kind !== "correct") item.completed_at = null;
    } else item.returned_for_retry = false;
  });
  local.sort(function (left, right) { return left.number - right.number; });
  saveAssignmentRounds(assignment, local);
}

function assignmentProgress(assignment) {
  const progress = window.MonParcoursAssignments.progress(assignment, currentMasteryRecords(), undefined, currentVerbEvidence());
  if (assignment.manually_accepted) {
    progress.status = "completed";
    progress.teacherAccepted = true;
    return progress;
  }
  if (assignment.completion_strategy === "rounds") {
    const savedRounds = roundsForAssignment(assignment);
    progress.rounds = window.MonParcoursTaskRounds.progress(assignment, savedRounds);
    progress.pendingReports = savedRounds.reduce(function (total, round) {
      return total + Object.values(round.items || {}).filter(function (item) { return item.reported_pending; }).length;
    }, 0);
    progress.status = progress.rounds.waitingForRelease ? "waiting_release" :
      progress.pendingReports && progress.rounds.completed ? "pending_review" :
      progress.rounds.completed ? "completed" :
      assignment.due_at && new Date(assignment.due_at) < new Date() ? "late" : savedRounds.length ? "in_progress" : "not_started";
  }
  return progress;
}

function assignmentDue(assignment) {
  if (!assignment.due_at) return uiText("Sans échéance", "Geen deadline");
  const date = new Date(assignment.due_at);
  const format = { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Brussels" };
  const clock = { hour:"2-digit", minute:"2-digit", hourCycle:"h23", timeZone:"Europe/Brussels" };
  return uiText("Pour " + date.toLocaleDateString("fr-BE",format) + " à " + date.toLocaleTimeString("fr-BE",clock),
    "Tegen " + date.toLocaleDateString("nl-BE",format) + " om " + date.toLocaleTimeString("nl-BE",clock));
}

function assignmentIsExpired(assignment, now) {
  if (!assignment || !assignment.due_at) return false;
  const timestamp = Date.parse(assignment.due_at);
  return Number.isFinite(timestamp) && timestamp < (now == null ? Date.now() : now);
}

function assignmentBuckets(now) {
  const entries = state.assignments.items.filter(function (item) { return item.status === "published"; });
  const active = [], done = [], expired = [];
  entries.forEach(function (item) {
    if (assignmentIsExpired(item, now)) { expired.push(item); return; }
    const status = assignmentProgress(item).status;
    if (["completed","pending_review"].includes(status)) done.push(item);
    else active.push(item);
  });
  const due = function (item) {
    const value = item.due_at ? Date.parse(item.due_at) : Infinity;
    return Number.isFinite(value) ? value : Infinity;
  };
  active.sort(function (a,b) {
    const statusA = assignmentProgress(a).status === "in_progress" ? 0 : 1;
    const statusB = assignmentProgress(b).status === "in_progress" ? 0 : 1;
    return statusA-statusB || due(a)-due(b) || String(a.title).localeCompare(String(b.title),"nl");
  });
  done.sort(function (a,b) { return due(a)-due(b); });
  expired.sort(function (a,b) { return due(b)-due(a); });
  return { active:active, done:done, expired:expired };
}

function assignmentCourseLabel(assignment) {
  const policy = window.MonParcoursExercisePolicy;
  const config = policy && typeof policy.read === "function" ? policy.read(assignment.instructions) : null;
  const scope = config && config.poolSettings && config.poolSettings.scope || {};
  const first = assignmentCourseItems(assignment)[0];
  const atelier = scope.top_category || first && first.top_category || "";
  const forms = config && Array.isArray(config.forms) ? config.forms : [];
  const names = {
    vocabulary_direct:"losse woordjes", vocabulary_context:"woorden in zinnen",
    verb_conjugation:"werkwoorden vervoegen", verb_context:"werkwoorden in zinnen",
    revision:"zinnen vertalen", revision_other:"Révision-oefeningen",
    grammar_rule:"grammatica", grammar_context:"grammatica in zinnen",
    grammar_mixed:"gemengde grammatica", phrase_direct:"zinnen vertalen",
    phrase_context:"zinnen in context", numbers:"getallen", spelling:"spelling"
  };
  const description = forms.map(function (key) { return names[key] || key; }).join(" + ");
  return [atelier,description].filter(Boolean).join(" · ");
}

function assignmentStatus(progress) {
  const labels = {
    waiting_release: ["Devoir pas encore terminé — prochain tour non publié", "Taak nog niet klaar — volgende ronde nog niet vrijgegeven"],
    completed: ["Terminée", "Afgerond"],
    pending_review: ["En attente du professeur", "Wacht op controle van de leerkracht"],
    late: ["En retard", "Te laat"],
    in_progress: ["En cours", "Bezig"],
    not_started: ["Pas commencé", "Nog niet gestart"]
  };
  return uiText.apply(null, labels[progress.status] || labels.not_started);
}

function assignmentCard(assignment) {
  const progress = assignmentProgress(assignment);
  const completed = progress.status === "completed";
  const waiting = progress.status === "pending_review" || progress.status === "waiting_release";
  const roundStatus = progress.rounds ? roundCardStatus(progress) : null;
  return '<button class="assignment-card' + (roundStatus ? ' is-' + roundStatus.className : completed ? ' is-complete' : '') + '" type="button" data-action="' + (completed || waiting ? "show-assignment-detail" : "launch-assignment") + '" data-id="' + escapeAttr(assignment.id) + '">' +
    '<span class="assignment-kind">' + uiText("Devoir", "Taak") + '</span>' +
    (roundStatus ? '<span class="assignment-status-tag">' + uiText(roundStatus.fr, roundStatus.nl) + '</span>' : '') +
    '<strong class="assignment-card-title">' + assignmentContentIcon(assignment) + escapeHtml(assignment.title) + '</strong>' +
    (assignmentCourseLabel(assignment) ? '<small class="assignment-course-label">' + escapeHtml(assignmentCourseLabel(assignment)) + '</small>' : '') +
    (progress.rounds ? roundStatusHtml(progress.rounds, completed, true, progress.pendingReports,
      progress.status === "not_started" || progress.status === "late" && !roundsForAssignment(assignment).length) : '<span class="assignment-simple-progress">' + assignmentStatus(progress) + '</span>') +
    '<span class="assignment-home-due">' + assignmentDue(assignment) + '</span>' +
    '<span class="assignment-card-cta">' + uiText(completed || waiting ? "Voir →" : progress.status === "not_started" ? "Commencer →" : "Continuer →",
      completed || waiting ? "Bekijken →" : progress.status === "not_started" ? "Starten →" : "Verdergaan →") + '</span></button>';
}

function roundCardStatus(progress) {
  const status = progress.status;
  if (status === "waiting_release") return { className: "in-progress", fr: "En attente du prochain tour", nl: "Wacht op vrijgave — niet klaar" };
  if (status === "completed") return { className: "complete", fr: "✓ Terminé", nl: "Klaar" };
  if (status === "late") return { className: "late", fr: "En retard", nl: "Te laat — niet klaar" };
  if (status === "not_started") return { className: "todo", fr: "À faire", nl: "Niet gestart" };
  if (status === "pending_review") return { className: "complete", fr: "✓ Terminé pour toi", nl: "✓ Voor jou klaar" };
  return { className: "in-progress", fr: "En cours", nl: "Bezig — niet klaar" };
}

function assignmentDisplayPriority(assignment) {
  const status = assignmentProgress(assignment).status;
  return status === "late" ? 0 : status === "in_progress" || status === "pending_review" ? 1 :
    status === "not_started" ? 2 : 3;
}

function roundTrackerHtml(rounds, completed, notStarted) {
  let steps = '';
  for (let number = 1; number <= rounds.required; number += 1) {
    const status = completed || !notStarted && (rounds.waitingForRelease ? number <= rounds.round : number < rounds.round) ? "complete" :
      !notStarted && !rounds.waitingForRelease && number === rounds.round ? "current" : "future";
    const symbol = status === "complete" ? "✓" : status === "current" ? "●" : "○";
    const description = status === "complete" ? "terminé / afgerond" : status === "current" ? "en cours / bezig" : "à venir / later";
    steps += '<span class="round-step is-' + status + '" role="listitem" aria-label="' + escapeAttr("Passage " + number + " / Ronde " + number + ": " + description) + '">' +
      '<span class="round-step-symbol" aria-hidden="true">' + symbol + '</span><b aria-hidden="true">' + number + '</b></span>';
  }
  return '<span class="round-tracker" role="list" aria-label="Passages du devoir / Rondes van de taak">' + steps + '</span>';
}

function roundStatusHtml(rounds, completed, compact, pendingCount, notStarted) {
  return '<span class="round-status' + (compact ? ' is-compact' : '') + '">' + roundTrackerHtml(rounds, completed || Boolean(pendingCount && rounds.completed), notStarted) +
    (pendingCount && rounds.completed ? '<strong class="round-complete-label">✓ ' + uiText("Terminé pour toi", "Voor jou afgewerkt") + '</strong>' +
      '<span class="round-report-count">⚠ ' + uiText(pendingCount + " problème" + (pendingCount === 1 ? "" : "s") + " signalé" + (pendingCount === 1 ? "" : "s"),
        pendingCount + " probleem" + (pendingCount === 1 ? "" : "en") + " gemeld") + '</span>' +
      '<span class="round-awaiting">' + uiText("En attente du professeur", "Wacht op controle van de leerkracht") + '</span>' :
      completed ? '<strong class="round-complete-label">✓ ' + uiText("Devoir terminé", "Taak klaar") + '</strong>' :
      rounds.waitingForRelease ? '<strong class="task-round-label">' + uiText("Devoir pas encore terminé", "Taak nog niet afgerond") + '</strong><span class="round-awaiting">' +
        uiText("Tour actuel terminé. Attends que le professeur publie le prochain.", "Je huidige ronde is klaar, maar de volgende ronde moet nog vrijgegeven worden.") + '</span>' :
      '<strong class="task-round-label">' + uiText("Passage " + rounds.round + " sur " + rounds.required,
        "Ronde " + rounds.round + " van " + rounds.required) + '</strong>' +
      '<span class="task-round-score"><b>' + rounds.done + ' / ' + rounds.selected + '</b><small>' + uiText("traités", "afgewerkt") + '</small></span>' +
      '<span class="task-round-bar" role="progressbar" aria-label="Objectifs terminés dans ce passage / Leerdoelen klaar in deze ronde" aria-valuenow="' + rounds.done + '" aria-valuemin="0" aria-valuemax="' + rounds.selected + '"><i style="width:' + Math.round(100 * rounds.done / Math.max(1, rounds.selected)) + '%"></i></span>' +
      '<span class="task-round-remaining">' + uiText("Encore " + rounds.remaining, "Nog " + rounds.remaining) + '</span>') + '</span>';
}

function assignmentShortProgress(progress) {
  if (progress.rounds) return uiText("Passage " + progress.rounds.round + "/" + progress.rounds.required + " · " + progress.rounds.done + "/" + progress.rounds.selected,
    "Ronde " + progress.rounds.round + "/" + progress.rounds.required + " · " + progress.rounds.done + "/" + progress.rounds.selected);
  if (progress.goals) {
    if (progress.goals.length === 1 && progress.goals[0].kind === "regular") {
      const goal = progress.goals[0];
      return uiText("Règle : " + goal.level + "% · " + goal.persons + "/6 personnes · objectif " + goal.target + "%",
        "Regel: " + goal.level + "% · " + goal.persons + "/6 personen · doel " + goal.target + "%");
    }
    return uiText(progress.acquired + "/" + progress.total + " objectifs acquis · " + progress.masteryLevel + "% maîtrise",
      progress.acquired + "/" + progress.total + " doelen gekend · " + progress.masteryLevel + "% beheerst");
  }
  return progress.acquired + '/' + progress.total + ' ' + uiText("acquis · objectif " + progress.target + "% acquis", "gekend · doel " + progress.target + "% gekend");
}

// One quiet, fixed icon vocabulary for every student-facing content surface.
function contentTypeKey(label, itemType) {
  const text = String(label || "").toLocaleLowerCase("fr");
  if (/^action(?:\s|!|$)|révision|revision/.test(text)) return "revision";
  if (/expressions?/.test(text)) return "expressions";
  if (/actes de parole|se présenter|présenter quelqu/.test(text) || itemType === "phrase") return "speaking";
  if (/verbes?|être et avoir/.test(text) || itemType === "verb") return "verbs";
  if (/grammaire|adjectifs|mots invariables/.test(text) || itemType === "grammar_rule") return "grammar";
  if (/nombres?|chiffres/.test(text) || itemType === "number") return "numbers";
  if (/\bsons?\b|prononciation|comment dire/.test(text) || itemType === "sound_rule") return "sounds";
  return "vocabulary";
}

function contentIcon(kind) {
  const paths = {
    vocabulary: '<path d="M12 5c-2.5-1.5-5-1.7-8-1v15c3-.7 5.5-.5 8 1m0-15c2.5-1.5 5-1.7 8-1v15c-3-.7-5.5-.5-8 1m0-15v15"/>',
    expressions: '<path d="M4 5h16v11H9l-5 4V5Z"/><path d="M8 9h8m-8 3h5"/>',
    verbs: '<path d="M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4"/>',
    grammar: '<rect x="3" y="4" width="7" height="7" rx="1"/><rect x="14" y="4" width="7" height="7" rx="1"/><rect x="8.5" y="15" width="7" height="6" rx="1"/><path d="M6.5 11v2h11v-2m-5.5 2v2"/>',
    speaking: '<path d="M3 5h12v9H8l-4 3V5Zm13 4h5v9h-4l-3 3v-5"/>',
    numbers: '<path d="M5 7h3v10m-3 0h6m3-8c0-1.2 1-2 2.5-2S19 8 19 9.5c0 3-5 4-5 7.5h6"/>',
    revision: '<path d="M5 4h14v16H5zM8 8h8m-8 4h8m-8 4h5"/>',
    sounds: '<path d="M4 10h4l5-4v12l-5-4H4v-4Zm12-1c1.5 1 1.5 5 0 6m2-9c3 2 3 10 0 12"/>'
  };
  return '<svg class="content-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[kind] || paths.vocabulary) + '</svg>';
}

function assignmentContentIcon(assignment) {
  const first = assignmentCourseItems(assignment)[0];
  return contentIcon(contentTypeKey(first && first.category, first && first.type));
}

function assignmentHomeRow(assignment) {
  const progress = assignmentProgress(assignment);
  const completed = progress.status === "completed";
  const waiting = progress.status === "pending_review" || progress.status === "waiting_release";
  const roundStatus = progress.rounds ? roundCardStatus(progress) : null;
  const due = assignment.due_at ? new Date(assignment.due_at) : null;
  const dueText = assignmentDue(assignment);
  return '<button class="assignment-home-row' + (roundStatus ? ' is-' + roundStatus.className : completed ? ' is-complete' : '') + '" type="button" data-action="' + (completed || waiting ? 'show-assignment-detail' : 'launch-assignment') + '" data-id="' + escapeAttr(assignment.id) + '">' +
    '<span class="content-icon-wrap">' + assignmentContentIcon(assignment) + '</span>' +
    '<span class="assignment-home-copy"><small class="assignment-kind">' + uiText("Devoir", "Taak") + '</small>' +
      (roundStatus ? '<span class="assignment-status-tag">' + uiText(roundStatus.fr, roundStatus.nl) + '</span>' : '') +
      '<strong>' + escapeHtml(assignment.title) + '</strong>' +
      (assignmentCourseLabel(assignment) ? '<small class="assignment-course-label">' + escapeHtml(assignmentCourseLabel(assignment)) + '</small>' : '') +
      (progress.rounds ? roundStatusHtml(progress.rounds, completed, true, progress.pendingReports,
        progress.status === "not_started" || progress.status === "late" && !roundsForAssignment(assignment).length) : '<small>' + assignmentStatus(progress) + '</small>') + '</span>' +
    '<span class="assignment-home-due">' + dueText + '</span>' +
    '<span class="assignment-home-cta">' + uiText(completed || waiting ? "Voir →" : progress.status === "not_started" ? "Commencer →" : "Continuer →",
      completed || waiting ? "Bekijken →" : progress.status === "not_started" ? "Starten →" : "Verdergaan →") + '</span></button>';
}

function assignmentHomeSection() {
  const identity = currentStudentIdentity();
  const groups = assignmentBuckets();
  const active = groups.active;
  const done = groups.done;
  const doneLabel = uiText("Terminés ou en attente (" + done.length + ")", "Afgewerkt of wachten (" + done.length + ")");
  return '<section class="assignments-home" aria-labelledby="assignments-heading"><div class="section-heading">' +
    '<h2 id="assignments-heading">' + uiText("Mes devoirs", "Mijn taken") + '</h2>' +
    '<button class="text-button" type="button" data-action="view-assignments">' + uiText("Historique →", "Alle taken en archief →") + '</button></div>' +
    '<p class="assignment-home-heading">' + uiText("À faire maintenant (" + active.length + ")", "Nog te maken (" + active.length + ")") + '</p>' +
    (active.length ? '<div class="assignment-home-list">' + active.map(assignmentHomeRow).join("") + '</div>' :
      '<p class="muted">' + (identity.verified && !state.assignments.loaded ?
        uiText("Connecte-toi à Internet pour charger tes devoirs.", "Maak verbinding met internet om je taken op te halen.") :
        identity.verified ? uiText("Tous tes devoirs disponibles sont terminés. Bravo !", "Geen openstaande taken. Goed gewerkt!") :
        uiText("Connecte-toi pour voir tes devoirs.", "Meld je aan om je taken te zien.")) + '</p>') +
    (done.length ? '<details class="student-assignment-done"><summary>✓ ' + doneLabel + '</summary>' +
      '<div class="assignment-home-list">' + done.map(assignmentHomeRow).join("") + '</div></details>' : '') +
    '</section>';
}

function renderAssignments() {
  if (!hasRequiredStudentIdentity()) return requestRequiredIdentity({ kind: "assignment", id: null });
  state.view = "assignments";
  const groups = assignmentBuckets();
  const active = groups.active;
  const done = groups.done;
  const expired = groups.expired;
  app.innerHTML = breadcrumbHtml([{ label: "Mon parcours", action: "home" }]) +
    '<section class="setup-header"><h1>' + uiText("Mes devoirs", "Mijn taken") + '</h1>' +
      '<p class="muted">' + uiText("Les devoirs à faire sont affichés en premier. Les devoirs expirés restent consultables.", 
        "Alle opdrachten die je nog moet maken staan hier overzichtelijk bovenaan.") + '</p></section>' +
    '<section class="student-task-group"><h2>' + uiText("À faire (" + active.length + ")", "Nog te maken (" + active.length + ")") + '</h2>' +
      (active.length ? '<div class="assignment-list">' + active.map(assignmentCard).join("") + '</div>' :
        '<p class="muted">' + uiText("Aucun devoir ouvert.", "Geen openstaande taken.") + '</p>') + '</section>' +
    (done.length ? '<section class="student-task-group"><h2>' + uiText("Terminés ou en attente (" + done.length + ")", "Afgewerkt of wachten (" + done.length + ")") +
      '</h2><div class="assignment-list">' + done.map(assignmentCard).join("") + '</div></section>' : '') +
    (!state.assignments.loaded && !active.length && !done.length && !expired.length ?
      '<p class="muted">' + uiText("Connecte-toi à Internet pour charger tes devoirs.", "Maak verbinding met internet om je taken op te halen.") + '</p>' : '');
  focusApp();
}

function renderAssignmentDetail(id) {
  if (!id) return renderAssignments();
  if (!hasRequiredStudentIdentity()) return requestRequiredIdentity({ kind: "assignment", id: id });
  const assignment = assignmentById(id);
  if (!assignment) return renderAssignments();
  state.activeAssignmentId = id;
  state.view = "assignment-detail";
  const progress = assignmentProgress(assignment);
  const expired = assignmentIsExpired(assignment);
  const goalDetails = progress.goals ? '<div class="verb-task-goals">' + progress.goals.map(function (goal) {
    const item = assignmentCourseItems(assignment).find(function (row) { return row.id === goal.goalId; });
    const name = item ? displayScopeTitle(item.infinitive) : goal.goalId === "present_er" ? "Verbes en -ER" : goal.goalId;
    return '<div><strong>' + escapeHtml(name) + '</strong><span>' + goal.level + '% · ' + uiText(goal.status === "acquired" ? "Acquis" : "En cours", goal.status === "acquired" ? "Gekend" : "Aan het leren") + '</span><small>' + goal.persons + '/6 ' + uiText("personnes", "persoonsgroepen") + '</small></div>';
  }).join("") + '</div>' : "";
  app.innerHTML = breadcrumbHtml([{ label: "Mon parcours", action: "home" }, { label: "Mes devoirs", action: "view-assignments" }]) +
    '<section class="assignment-detail"><p class="eyebrow">' + assignmentStatus(progress) + '</p><h1>' + assignmentContentIcon(assignment) + escapeHtml(assignment.title) + '</h1>' +
    '<p>' + assignmentDue(assignment) + '</p>' +
    (expired ? '<p class="assignment-expired-warning">' +
      uiText("La date limite est passée. Tu peux consulter tes résultats, mais tu ne peux plus commencer ou continuer ce devoir.",
        "De deadline is voorbij. Deze taak is afgesloten.") +
      '</p>' : '') +
    (assignment.instructions ? '<p class="assignment-instructions">' + escapeHtml(window.MonParcoursExercisePolicy ? window.MonParcoursExercisePolicy.read(assignment.instructions).text : assignment.instructions) + '</p>' : '') +
    (progress.rounds ? roundStatusHtml(progress.rounds, progress.status === "completed", false, progress.pendingReports) :
      progress.goals ? '<div class="assignment-stats"><strong>' + assignmentShortProgress(progress) + '</strong></div>' :
      '<div class="assignment-stats"><strong>' + progress.practiced + '/' + progress.total + ' ' + uiText("travaillés", "geoefend") + '</strong>' +
      '<strong>' + uiText("Niveau de maîtrise : " + progress.masteryLevel + "%", "Beheersingsniveau: " + progress.masteryLevel + "%") + '</strong>' +
      '<strong>' + progress.acquired + '/' + progress.total + ' ' + uiText("acquis", "gekend") + '</strong>' +
      '<strong>' + uiText("Objectif : " + progress.target + "% acquis", "Doel: " + progress.target + "% gekend") + '</strong></div>' + masteryBar(progress, false)) +
    (progress.rounds ? (progress.status === "completed" ? '' : '<p>' + (
      progress.rounds.round === 1 ? uiText("Consulter disponible", "Opzoeken mogelijk") :
      progress.rounds.round === 2 ? uiText("Sans aide cette fois. Utilise ton livre si nécessaire.", "Deze keer zonder hulp. Gebruik je boek indien nodig.") :
      uiText("Révision", "Herhaling")) + '</p>') : progress.completedAt ? '<p class="perfect-note">' + uiText("Objectif atteint ! Le " + new Date(progress.completedAt).toLocaleDateString("fr-BE") + ".", "Doel behaald! Op " + new Date(progress.completedAt).toLocaleDateString("nl-BE") + ".") + '</p>' :
      progress.reachedLocally ? '<p class="sync-note">' + uiText("Objectif atteint sur cet appareil. Confirmation après synchronisation.", "Doel op dit toestel behaald. Bevestiging volgt na synchronisatie.") + '</p>' :
      (progress.goals ? '<p>' + uiText("Travaille les personnes et les verbes indiqués pour atteindre l’objectif.", "Oefen de persoonsgroepen en werkwoorden om het doel te bereiken.") + '</p>' :
      '<p>' + uiText("La tâche est terminée quand tous les objectifs ont été travaillés et que le pourcentage acquis atteint l’objectif.", "De taak is klaar als alle leerdoelen geoefend zijn en het gekend-percentage het doel bereikt.") + '</p>')) +
    (expired || ["completed","pending_review","waiting_release"].includes(progress.status) ? '' : '<button class="button button-primary" type="button" data-action="launch-assignment" data-id="' + escapeAttr(id) + '">' + uiText(progress.rounds ? progress.status === "not_started" ? "Commencer" : "Continuer" : progress.practiced ? "Continuer" : "Commencer",
      progress.rounds ? progress.status === "not_started" ? "Starten" : "Verder oefenen" : progress.practiced ? "Verder oefenen" : "Starten") + '</button>') + '</section>';
  focusApp();
}

function launchAssignment(id) {
  if (!hasRequiredStudentIdentity()) return requestRequiredIdentity({ kind: "assignment_launch", id: id });
  const assignment = assignmentById(id);
  if (assignment && (assignmentIsExpired(assignment) ||
      ["completed","pending_review","waiting_release"].includes(assignmentProgress(assignment).status)))
    return renderAssignmentDetail(id);
  const allItems = assignmentCourseItems(assignment);
  const first = allItems[0];
  if (!assignment || !first) return renderAssignments();
  state.activeAssignmentId = id;
  state.trajectoryIndex = first._trajectoryIndex;
  const unit = currentTrajectory().units.find(function (row) { return row.top_category === first.top_category; });
  state.selectedUnitOrder = unit && unit.order;
  state.selectedScope = { unitOrder: state.selectedUnitOrder, block: first.block || "", subsection: first.subsection || "", category: first.category || "", title: assignment.title };
  if (assignment.completion_strategy === "rounds") {
    const rounds = roundsForAssignment(assignment);
    const api = window.MonParcoursTaskRounds;
    let round = api.currentRound(assignment, rounds);
    if (!round) return renderAssignmentDetail(id);
    if (!rounds.some(function (entry) { return entry.number === round.number; })) {
      rounds.push(round);
      saveAssignmentRounds(assignment, rounds);
    }
    const pendingIds = round.selected_item_ids.filter(function (itemId) { return !round.items[itemId].completed_at && !round.items[itemId].reported_pending; });
    const selected = allItems.filter(function (item) { return pendingIds.includes(item.id); });
    const questions = taskQuestionsForItems(selected, "assignment-mixed", assignment.item_verb_exercise_key || "verb-nl-conj",
      assignment.include_integrative_sentences ? round.number : null, assignment.use_exercise_variants === true, round.number,
      window.MonParcoursExercisePolicy ? window.MonParcoursExercisePolicy.read(assignment.instructions).forms : null,
      allItems.filter(function (item) { return round.selected_item_ids.includes(item.id); }),
      window.MonParcoursExercisePolicy ? Object.assign({},window.MonParcoursExercisePolicy.read(assignment.instructions).poolSettings || {}, {size:round.pool_size || window.MonParcoursTaskRounds.configuredSize(assignment, round.started_at || assignment.published_at || "1970-01-01T00:00:00Z")}) : null);
    if (!questions.length || pendingIds.some(function (id) {return !questions.some(function (question) {return question.stableItemIds.includes(id);});})) {
      app.innerHTML = '<section class="error-card"><h1>' + uiText("Ce devoir ne peut pas encore commencer.", "Deze taak kan nog niet starten.") +
        '</h1><p>' + uiText("Un élément du cours manque. Préviens ton professeur.", "Een cursusitem ontbreekt. Meld dit aan je leerkracht.") + '</p></section>';
      return;
    }
    beginSession(questions, "practice", "assignment-mixed", assignment.title,
      { availableCount: questions.some(function (question) {return question.taskPoolQuestion;}) ? questions.length : round.selected_item_ids.length, assignmentId: id, roundNumber: round.number,
        roundSelectedIds: round.selected_item_ids.slice(), roundReasons: round.selection_reasons });
    return;
  }
  if (assignment.mastery_strategy && assignment.mastery_strategy !== "item_mastery") {
    const questions = verbTaskQuestions(assignment, allItems);
    beginSession(questions, "practice", "assignment-mixed", assignment.title, { availableCount: questions.length, assignmentId: id });
    return;
  }
  const selectedItems = window.MonParcoursAssignments.selectItems(allItems, currentMasteryRecords(), 20);
  const questions = taskQuestionsForItems(selectedItems, "assignment-mixed");
  beginSession(questions, "practice", "assignment-mixed", assignment.title, { availableCount: allItems.length, assignmentId: id });
}

function verbTaskQuestions(assignment, items) {
  const api = window.MonParcoursVerbMastery;
  if (!api) return [];
  const goalIds = new Set((assignment.requirements || []).map(function (row) { return row.reference_id; }));
  const relevant = items.filter(function (item) { return goalIds.has(api.goalForItem(item)); });
  const candidates = buildQuestions(relevant, "verb-fr-conj").concat(buildQuestions(relevant, "verb-nl-conj"));
  const count = Math.min(20, candidates.length);
  const recognitionCount = goalIds.has("present_er") ? Math.min(4, Math.floor(count / 5)) : 0;
  const selected = api.selectPracticeQuestions(candidates, currentVerbEvidence(), count - recognitionCount);
  if (recognitionCount) {
    const recognition = buildQuestions(relevant, "verb-rule-recognition");
    const missing = new Set(api.calculate("present_er", currentVerbEvidence()).coveredPersons);
    recognition.sort(function (left, right) {
      return Number(missing.has(api.canonicalPerson(left.itemVariant.split(":")[2]))) - Number(missing.has(api.canonicalPerson(right.itemVariant.split(":")[2])));
    });
    selected.push.apply(selected, recognition.slice(0, recognitionCount));
  }
  return shuffle(selected);
}

function dashboardCard(titleFr, titleNl, valueFr, valueNl, descriptionFr, descriptionNl, action, disabled, icon) {
  return '<button class="quick-card" type="button" data-action="' + action + '"' + (disabled ? " disabled" : "") + '>' +
    '<span class="quick-icon ' + icon + '" aria-hidden="true">' + dashboardIcon(icon) + '</span><span><small>' + uiText(titleFr, titleNl) + '</small><strong>' + uiText(valueFr, valueNl) + '</strong><em>' + uiText(descriptionFr, descriptionNl) + '</em></span></button>';
}

function dashboardIcon(kind) {
  if (kind === "spark") return contentIcon("vocabulary");
  const path = kind === "play" ? '<path d="m9 5 10 7-10 7V5Z"/>' : '<path d="M4 19V5m0 14h16M8 16v-4m5 4V8m5 8V6"/>';
  return '<svg class="content-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
}

function masteryDashboardCard(summary) {
  return '<button class="quick-card mastery-dashboard-card" type="button" data-action="view-progress">' +
    '<span class="quick-icon chart" aria-hidden="true">' + dashboardIcon("chart") + '</span><span><small>' + uiText("Ma progression", "Mijn voortgang") + '</small>' +
    '<strong>' + uiText("Niveau de maîtrise : " + summary.masteryLevel + "%", "Beheersingsniveau: " + summary.masteryLevel + "%") + '</strong>' + masteryBar(summary, true) +
    '<span class="quick-cta">' + uiText("Voir ma progression →", "Bekijk mijn voortgang →") + '</span></span></button>';
}

function masteryBar(summary, compact) {
  const percentages = summary && summary.percentages ? summary.percentages : { new: 100, learning: 0, acquired: 0 };
  const label = percentages.new + "% nouveau, " + percentages.learning + "% en cours, " + percentages.acquired + "% acquis";
  return '<span class="mastery-bar' + (compact ? " is-compact" : "") + '" role="img" aria-label="' + escapeAttr(label) + '">' +
    '<i class="mastery-new" style="width:' + percentages.new + '%"></i>' +
    '<i class="mastery-learning" style="width:' + percentages.learning + '%"></i>' +
    '<i class="mastery-known" style="width:' + percentages.acquired + '%"></i></span>';
}

function journeySteps(activeStep) {
  const steps = [
    ["Trajet", "Trajet"],
    ["Partie", "Onderdeel"],
    ["Contenu", "Inhoud"],
    ["Exercice", "Oefening"]
  ];
  const actions = ["step-trajectory", "step-part", "step-content", ""];
  return '<nav class="journey-steps" aria-label="Étapes / Stappen">' + steps.map(function (labels, index) {
    const number = index + 1;
    const content = '<b>' + number + '</b>' + uiText(labels[0], labels[1]);
    if (number < activeStep) return '<button class="journey-step is-reached" type="button" data-action="' + actions[index] + '">' + content + '</button>';
    return '<span class="journey-step' + (number === activeStep ? " is-active" : "") + '"' + (number === activeStep ? ' aria-current="step"' : "") + '>' + content + '</span>';
  }).join("") + '</nav>';
}

function scrollToStepTarget(selector) {
  const target = document.querySelector(selector);
  if (target && typeof target.scrollIntoView === "function") target.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderUnit() {
  state.view = "unit";
  const trajectory = currentTrajectory();
  const unit = currentUnit();
  if (!unit) return renderHome();
  state.session = null;
  const unitItems = itemsForUnit(trajectory, unit);
  const exerciseItems = unitItems.filter(isExerciseItem);
  const exerciseCount = exerciseItems.length;
  const curatedCount = curatedVariantsForUnit(trajectory, unit).length;
  const soundItems = unitItems.filter(function (item) { return item.type === "sound_rule"; });
  const sectionsHtml = unit.study_sections.length
    ? unit.study_sections.map(function (section) {
        const blockItems = unitItems.filter(function (item) { return item.block === section.title && isExerciseItem(item); });
        const blockCount = blockItems.length;
        const blockCuratedCount = curatedCountForScope({ block: section.title });
        const blockDuplicatesUnit = samePermanentItemSet(blockItems, exerciseItems);
        return '<article class="structure-card">' +
          '<div class="structure-heading"><div><small>' + uiText("Bloc d'étude", "Studieblok") + '</small><h3>' + escapeHtml(section.title) + '</h3></div>' +
          ((blockCount && !blockDuplicatesUnit || blockCuratedCount && !blockCount)
            ? compactScopeButton(unit, section.title, "", section.title, blockCount + blockCuratedCount) : "") + '</div>' +
          '<div class="subsection-list">' +
            section.subsections.map(function (subsection) {
              const subsectionScope = {
                block: section.title,
                subsection: subsection.title
              };
              const subset = exerciseItemsForScope(trajectory, unit, subsectionScope);
              const subsetCount = subset.length;
              const curatedSubsetCount = curatedCountForScope(subsectionScope);
              const categoryChoices = subsection.content_types.map(function (contentType) {
                const categoryValue = isUmbrellaContentType(contentType) ? "" : contentType;
                const categoryScope = {
                  block: section.title,
                  subsection: subsection.title,
                  category: categoryValue
                };
                const categoryItems = exerciseItemsForScope(trajectory, unit, categoryScope);
                const categoryCount = categoryItems.length;
                return categoryCount
                  ? scopeChoiceCard(unit, section.title, subsection.title, contentType, categoryCount, categoryValue)
                  : "";
              }).filter(Boolean);
              const auxiliaryItems = subset.filter(function (item) { return item.category === "être / avoir"; });
              if (auxiliaryItems.length && !subsection.content_types.includes("être / avoir")) {
                categoryChoices.push(scopeChoiceCard(unit, section.title, subsection.title, "Être et avoir", auxiliaryItems.length, "être / avoir"));
              }
              const verbGrid = subsetCount && subset.every(function (item) { return item.type === "verb"; })
                ? renderVerbScopeGroups(unit, section.title, subsection.title, subset) : "";
              const categoryGrid = verbGrid || (categoryChoices.length
                ? '<div class="scope-choice-grid">' + categoryChoices.join("") + '</div>'
                : (subsetCount || curatedSubsetCount ? '<div class="scope-choice-grid">' + scopeChoiceCard(unit, section.title, subsection.title, subsection.title, subsetCount + curatedSubsetCount, "") + '</div>' : '<span class="source-only">' + uiText("Informations du cours", "Alleen cursusinfo") + '</span>'));
              return '<section class="subsection-row"><div class="subsection-title"><div><h4>' + escapeHtml(subsection.title) + '</h4></div>' +
                (subsetCount && categoryChoices.length > 1 ? compactScopeButton(unit, section.title, subsection.title, subsection.title, subsetCount) : "") +
                '</div>' + categoryGrid + '</section>';
            }).join("") +
          '</div></article>';
      }).join("")
    : curatedCount ? '<article class="structure-card"><div class="structure-heading"><div><small>' + uiText("Exercices du trajet", "Oefeningen van het Trajet") + '</small><h3>' + escapeHtml(unit.title) + '</h3></div>' + compactScopeButton(unit, "", "", unit.title, curatedCount) + '</div></article>'
      : '<article class="empty-panel"><p class="eyebrow">' + uiText("Structure du cours", "Cursusstructuur") + '</p><h3>' + uiText("Aucun exercice dans la source", "Geen oefenblokken in de bron") + '</h3><p>' + uiText("Cette partie reste visible parce qu'elle appartient au cours.", "Dit onderdeel blijft zichtbaar omdat het in de cursus staat. De JSON bevat hier geen oefenitems voor.") + '</p></article>';

  app.innerHTML =
    breadcrumbHtml([{ label: trajectory.trajectory, action: "home" }]) +
    journeySteps(3) +
    '<section class="unit-hero"><div><p class="eyebrow unit-kind">' + contentIcon(contentTypeKey(unit.top_category)) + escapeHtml(unit.top_category) + '</p><h1>' + escapeHtml(unit.title) + '</h1>' +
    (trajectory.trajectory === "Trajet 2" && unit.top_category === "Chiffres et lettres"
      ? '<p class="input-help number-goal-note">' + uiText(
        "L’objectif est de lire, comprendre et prononcer les nombres de 0 à 20. Les écrire est un exercice supplémentaire.",
        "Leerdoel: de getallen 0–20 lezen, begrijpen en uitspreken. Zelf foutloos schrijven is extra oefening, geen vereiste in het boek."
      ) + '</p>' : '') +
    '<p class="lede">' + learningCountsHtml(exerciseCount, curatedCount, /^Action/i.test(unit.top_category)) + '</p></div>' +
    (exerciseCount || curatedCount ? compactScopeButton(unit, "", "", unit.title, exerciseCount || curatedCount) : "") + '</section>' +
    '<section class="structure-stack" aria-label="Cursusstructuur">' + sectionsHtml + '</section>' +
    (trajectory.trajectory === "Trajet 2" && unit.top_category === "Atelier Grammaire" && unit.title === "La négation" ?
      '<section class="structure-card"><div class="structure-heading"><div><small>' +
        uiText("Application", "Toepassing") + '</small><h3>' + uiText("Mélange", "Alles door elkaar") +
        '</h3></div></div><div class="scope-choice-grid">' +
        scopeChoiceCard(unit, "", "", "Mélange",curatedCountForScope({category:"Mélange"}),"Mélange") +
        '</div></section>' : '') +
    renderSoundNotes(soundItems);
  focusApp();
}

function scopeAttributes(unit, block, subsection, title, category, itemId) {
  return ' data-action="choose-scope" data-order="' + unit.order +
    '" data-block="' + escapeAttr(block) + '" data-subsection="' + escapeAttr(subsection) + '" data-category="' + escapeAttr(category || "") + '" data-item-id="' + escapeAttr(itemId || "") + '" data-title="' + escapeAttr(title) + '">';
}

function renderVerbScopeGroups(unit, block, subsection, items) {
  const api = window.MonParcoursVerbMastery;
  if (!api) return "";
  const rules = new Map();
  const irregular = [];
  items.forEach(function (item) {
    const type = api.classification(item.id);
    if (!type) return;
    if (type.ruleId) {
      if (!rules.has(type.ruleId)) rules.set(type.ruleId, []);
      rules.get(type.ruleId).push(item);
    } else irregular.push(item);
  });
  const groups = [];
  if (rules.size) groups.push('<div class="verb-scope-group"><h5>' + uiText("Réguliers", "Regelmatige werkwoorden") + '</h5><div class="scope-choice-grid">' +
    Array.from(rules.entries()).map(function (entry) {
      const ruleId = entry[0], ruleItems = entry[1];
      const title = ruleItems[0].category;
      return verbGoalCard(unit, block, subsection, title, scopeLabelDutch(title), ruleItems.length, title, "", ruleId);
    }).join("") + '</div></div>');
  if (irregular.length) groups.push('<div class="verb-scope-group"><h5>' + uiText("Irréguliers", "Onregelmatige werkwoorden") + '</h5><div class="scope-choice-grid">' +
    irregular.map(function (item) {
      return verbGoalCard(unit, block, subsection, displayScopeTitle(item.infinitive), item.nl, 1, item.category, item.id, item.id);
    }).join("") +
    (irregular.length > 1 && irregular[0].category === "être / avoir" && irregular.every(function (item) { return item.category === irregular[0].category; })
      ? irregularGroupCard(unit, block, subsection, irregular) : "") +
    '</div></div>');
  return groups.length ? '<div class="verb-scope-groups">' + groups.join("") + '</div>' : "";
}

function irregularGroupCard(unit, block, subsection, items) {
  const title = items.map(function (item) { return displayScopeTitle(item.infinitive); }).join(" + ");
  const variants = curatedCountForScope({block:block,subsection:subsection,category:items[0].category});
  return '<button class="scope-choice-card verb-goal-card" type="button"' +
    scopeAttributes(unit, block, subsection, title, items[0].category) +
    '<span class="content-icon-wrap">' + contentIcon("verbs") + '</span><strong>' + escapeHtml(title) + '</strong><b class="scope-count">' + (variants || items.length) + '</b>' + learningCountsHtml(items.length,variants) +
    '<small>' + uiText("Ensemble", "Samen oefenen") + '</small><span class="scope-cta">' + uiText("Pratiquer →", "Oefenen →") + '</span></button>';
}

function verbGoalCard(unit, block, subsection, title, dutch, count, category, itemId, goalId) {
  const variants = curatedCountForScope({block:block,subsection:subsection,category:category || '',itemId:itemId || ''});
  return '<button class="scope-choice-card verb-goal-card" type="button" data-goal-id="' + escapeAttr(goalId) + '"' +
    scopeAttributes(unit, block, subsection, title, category, itemId) +
    '<span class="content-icon-wrap">' + contentIcon("verbs") + '</span><strong>' + escapeHtml(title) + '</strong><b class="scope-count">' + (variants || count) + '</b>' + learningCountsHtml(count,variants) +
    '<small lang="nl">' + escapeHtml(dutch) + '</small><span class="scope-cta">' + uiText("Pratiquer →", "Oefenen →") + '</span></button>';
}

function compactScopeButton(unit, block, subsection, title, count, category) {
  const scope = { block: block, subsection: subsection, category: category || "" };
  const goals = exerciseItemsForScope(currentTrajectory(), unit, scope).length;
  const variants = curatedCountForScope(scope);
  return '<button class="scope-all-button' + (/^Action/i.test(unit.top_category) ? ' tone-revision' : '') + '" type="button"' + scopeAttributes(unit, block, subsection, title, category) +
    '<span class="scope-all-icon">' + dashboardIcon("play") + '</span>' + uiText("Tout pratiquer →", "Alles oefenen →") + '<span class="scope-all-count">' + (goals || count || variants) + '</span>' +
    scopeCountLabelHtml(goals, variants, /^Action/i.test(unit.top_category)) + '</button>';
}

function scopeChoiceCard(unit, block, subsection, title, count, category) {
  const scope = { block: block, subsection: subsection, category: category || "" };
  const goals = exerciseItemsForScope(currentTrajectory(), unit, scope).length;
  const variants = curatedCountForScope(scope);
  const kind = contentTypeKey(subsection === "Actes de parole" ? subsection : title);
  return '<button class="scope-choice-card" type="button"' + scopeAttributes(unit, block, subsection, title, category) +
    '<span class="content-icon-wrap">' + contentIcon(kind) + '</span><strong>' + escapeHtml(displayScopeTitle(title)) + '</strong><b class="scope-count">' + (goals || count || variants) + '</b>' + scopeCountLabelHtml(goals, variants) +
    '<small lang="nl">' + escapeHtml(scopeLabelDutch(title)) + '</small><span class="scope-cta">' + uiText("Pratiquer →", "Oefenen →") + '</span></button>';
}

function scopeCountLabelHtml(goals, variants, revision) {
  return '<span class="scope-count-kind">' + learningCountsHtml(goals,variants,revision) + '</span>';
}

function learningCountsHtml(goals, variants, revision) {
  if (revision) return variants + " " + uiText("exercices", "oefeningen");
  return uiText((goals ? goals+' objectifs' : '')+(goals && variants ? ' · ' : '')+(variants ? variants+' variantes d’exercice' : ''),
    (goals ? goals+' leerdoelen' : '')+(goals && variants ? ' · ' : '')+(variants ? variants+' oefenvarianten' : ''));
}

function samePermanentItemSet(left, right) {
  const leftIds = new Set((left || []).map(function (item) { return item.id; }).filter(Boolean));
  const rightIds = new Set((right || []).map(function (item) { return item.id; }).filter(Boolean));
  if (leftIds.size !== rightIds.size) return false;
  return Array.from(leftIds).every(function (id) { return rightIds.has(id); });
}

function displayScopeTitle(title) {
  const text = String(title || "");
  return text ? text.charAt(0).toLocaleUpperCase("fr") + text.slice(1) : text;
}

function isUmbrellaContentType(contentType) {
  const normalized = String(contentType || "").trim().toLocaleLowerCase("fr");
  return normalized === "vocabulaire" || normalized === "nombres";
}

function scopeLabelDutch(title) {
  const normalized = String(title || "").trim().toLocaleLowerCase("fr");
  const labels = {
    "vocabulaire": "Woordenschat",
    "expressions": "Uitdrukkingen",
    "se présenter": "Zich voorstellen",
    "présenter quelqu’un (1)": "Iemand voorstellen (1)",
    "présenter quelqu’un (2)": "Iemand voorstellen (2)",
    "verbes en -er": "Werkwoorden op -ER",
    "type finir": "Werkwoorden van het type finir",
    "verbes en -re": "Werkwoorden op -RE",
    "être et avoir": "être en avoir",
    "adjectifs": "Bijvoeglijke naamwoorden",
    "verbes": "Werkwoorden",
    "mots invariables": "Onveranderlijke woorden",
    "nombres": "Getallen"
  };
  return labels[normalized] || "Oefen dit onderdeel";
}

function renderSoundNotes(items) {
  if (!items.length) return "";
  const spelling = items.some(function (item) { return item.top_category === "Comment écrire ?"; });
  return '<section class="source-notes"><div class="section-heading"><div><p class="eyebrow">' + uiText("De ton cours", "Uit je cursus") + '</p><h2>' + contentIcon(spelling ? "grammar" : "sounds") +
    (spelling ? uiText("Orthographe", "Spelling") : uiText("Règles de prononciation", "Klankregels")) + '</h2></div></div>' +
    items.map(function (item) {
      const spelling = item.spelling || (item.spellings || []).join(", ") || item.category || item.word || "Klankregel";
      const heading = item.sound ? spelling + " → " + item.sound : spelling;
      const text = item.rule_nl || item.example_fr || "";
      const examples = item.examples_fr || [];
      return '<article><strong>' + escapeHtml(heading) + '</strong><p>' + escapeHtml(text) + '</p>' +
        (examples.length ? '<ul>' + examples.map(function (example) { return '<li>' + escapeHtml(example) + '</li>'; }).join("") + '</ul>' : "") + '</article>';
    }).join("") + '</section>';
}

function renderSetup() {
  state.view = "setup";
  const trajectory = currentTrajectory();
  const unit = currentUnit();
  const scope = state.selectedScope;
  if (!scope || !unit) return renderUnit();
  const assignment = assignmentById(state.activeAssignmentId);
  const items = assignment ? assignmentCourseItems(assignment) : itemsForScope(trajectory, unit, scope);
  const exerciseItems = items.filter(isExerciseItem);
  const curatedKeys = assignment ? [] : curatedKeysForScope();
  const available = assignment ? ["assignment-mixed"].concat(exerciseKeysForItems(exerciseItems)) :
    exerciseKeysForItems(exerciseItems).concat(curatedKeys);
  if (!available.length) return renderUnit();
  const itemCount = exerciseItemCount(exerciseItems);
  const variantCount = curatedKeys.reduce(function (total, key) { return total + curatedVariantsForScope(key).length; }, 0);
  const setupCount = /^Action/i.test(unit.top_category) && !assignment ? variantCount + " " + uiText("exercices", "oefeningen") : itemCount && variantCount
    ? itemCount + " " + uiText("objectifs", "leerdoelen") + " · " + variantCount + " " + uiText("variantes d’exercice", "oefenvarianten")
    : itemCount ? itemCount + " " + uiText("objectifs", "leerdoelen")
      : variantCount + " " + uiText("variantes d’exercice", "oefenvarianten");
  const advancedKeys = new Set(["vocab-fr-nl", "verb-nl-inf", "verb-fr-nl", "verb-nl-conj", "verb-rule-recognition", "number-fr-nl"]);
  const mainChoices = assignment ? available : available.filter(function (key) { return !advancedKeys.has(key); });
  const extraChoices = assignment ? [] : available.filter(function (key) { return advancedKeys.has(key); });
  const defaultExercise = !assignment && unit.top_category === "Atelier Verbes" && mainChoices.includes("verb-nl-conj")
    ? "verb-nl-conj" : mainChoices[0];
  const choicesHtml = renderExerciseChoices(mainChoices, items, assignment, scope, defaultExercise) +
    (extraChoices.length ? '<details class="more-exercises"><summary>' + uiText("Autres exercices", "Meer oefenvormen") +
      '</summary><div class="choice-list">' + renderExerciseChoices(extraChoices, items, assignment, scope, mainChoices[0]) + '</div></details>' : '');

  app.innerHTML =
    breadcrumbHtml([
      { label: trajectory.trajectory, action: "home" },
      { label: assignment ? "Mes devoirs" : unit.top_category, action: assignment ? "view-assignments" : "back-unit" }
    ]) +
    journeySteps(4) +
    '<section class="setup-header"><h1>' + contentIcon(contentTypeKey(scope.category || scope.title)) + escapeHtml(scope.title) + '</h1><span class="setup-total">' + setupCount + '</span></section>' +
    '<section class="setup-grid"><div class="setup-choices"><div class="section-heading compact"><h2>' + uiText("Que veux-tu travailler ?", "Wat wil je oefenen?") + '</h2></div>' +
      '<div class="choice-list" role="radiogroup">' +
        choicesHtml +
      '</div><section class="session-size-panel" aria-labelledby="session-size-heading"><div class="section-heading compact"><h2 id="session-size-heading">' + uiText("Combien veux-tu travailler ?", "Hoeveel wil je oefenen?") + '</h2></div>' +
        '<div id="session-size-picker"></div></section></div>' +
      '<div class="setup-modes"><div class="section-heading compact"><h2>' + uiText("Choisis ton mode", "Kies je modus") + '</h2></div><div class="mode-list">' +
        modeCard("learn", "Apprendre", "Leren", "Vois la réponse, puis retape-la.", "Bekijk het antwoord en typ het na.") +
        modeCard("practice", "S'entraîner", "Oefenen", "Réessaie après une erreur.", "Probeer opnieuw na een fout.") +
        modeCard("test", "Se tester", "Test jezelf", "Découvre ton résultat à la fin.", "Bekijk je resultaat op het einde.") +
      '</div><p class="session-note">' + uiText("Les erreurs peuvent revenir plus tard.", "Fouten kunnen later opnieuw verschijnen.") + '</p></div>' +
    '</section>';
  updateSessionSizePicker();
  focusApp();
}

function exerciseTone(key) {
  if (key === "curated-revision") return "revision";
  if (key === "curated-context" || key === "curated-actes" || key === "curated-spelling") return "context";
  if (key === "curated-conjugation" || /^verb-.*conj$/.test(key)) return "conjugation";
  if (key === "curated-grammar" || key === "grammar") return "grammar";
  return "translate";
}

function renderExerciseChoices(keys, items, assignment, scope, defaultKey) {
  return keys.map(function (key, index) {
    const option = EXERCISES[key];
    const optionItems = option.type === "mixed" ? items : items.filter(function (item) { return item.type === option.type; });
    const count = key.startsWith("curated-") ? curatedVariantsForScope(key).length : assignment ? optionItems.length : questionCountForItems(optionItems, key);
    const isConjugation = key === "verb-nl-conj" || key === "verb-fr-conj";
    const countLabel = isConjugation ? optionItems.length + " verbes" : optionItems.some(isDynamicNumberItem) && !assignment
      ? count + " nombres possibles" : key.startsWith("curated-") ? count + " variantes" : count;
    const group = key === "verb-nl-inf" || key === "verb-fr-nl" ? "Vocabulaire" : isConjugation ? "Conjugaison" : key === "verb-rule-recognition" ? "Règle" : "";
    const preceding = index ? keys[index - 1] : "";
    const precedingGroup = preceding === "verb-nl-inf" || preceding === "verb-fr-nl" ? "Vocabulaire" : preceding === "verb-nl-conj" || preceding === "verb-fr-conj" ? "Conjugaison" : preceding === "verb-rule-recognition" ? "Règle" : "";
    const applyingRule = group === "Conjugaison" && optionItems.length && optionItems.every(function (item) {
      const type = window.MonParcoursVerbMastery && window.MonParcoursVerbMastery.classification(item.id);
      return type && type.kind === "regular";
    });
    const groupHeading = group && group !== precedingGroup ? '<h3 class="exercise-group-heading">' + uiText(group, { Vocabulaire: "Woordenschat", Conjugaison: "Vervoegen", Règle: "Regel" }[group]) +
      (applyingRule ? ' · ' + uiText("Appliquer la règle", "De regel toepassen") : '') + '</h3>' : "";
    return groupHeading + '<label class="radio-card tone-' + exerciseTone(key) + '"><input type="radio" name="exercise" value="' + key + '"' + (key === defaultKey ? " checked" : "") + '>' +
      '<span><strong>' + contentIcon(contentTypeKey(scope.category || scope.title, option.type)) + uiText(option.labelFr, option.label) + '</strong><b class="choice-count">' + countLabel + '</b></span></label>';
  }).join("");
}

function sessionSizeOptions(availableCount, includeAll) {
  const options = [10, 20, 30].filter(function (count) { return count <= availableCount; });
  if (includeAll !== false) options.push("all");
  return options;
}

function preferredSessionSize(availableCount, includeAll) {
  const options = sessionSizeOptions(availableCount, includeAll);
  const preference = state.progress.settings.sessionSize;
  if (preference === "all" && options.includes("all")) return "all";
  if (options.includes(Number(preference))) return Number(preference);
  const numeric = options.filter(function (option) { return typeof option === "number"; });
  return numeric.length ? numeric[numeric.length - 1] : "all";
}

function exerciseItemsForSetup(exerciseKey) {
  if (exerciseKey && exerciseKey.startsWith("curated-")) return [];
  const assignment = assignmentById(state.activeAssignmentId);
  if (assignment && EXERCISES[exerciseKey]) return assignmentCourseItems(assignment).filter(function (item) {
    return exerciseKey === "assignment-mixed" || item.type === EXERCISES[exerciseKey].type;
  });
  const trajectory = currentTrajectory();
  const unit = currentUnit();
  if (!exerciseKey || !EXERCISES[exerciseKey] || !unit || !state.selectedScope) return [];
  return itemsForScope(trajectory, unit, state.selectedScope).filter(function (item) {
    return item.type === EXERCISES[exerciseKey].type;
  });
}

function questionsForSetup(exerciseKey, requestedCount) {
  if (exerciseKey && exerciseKey.startsWith("curated-"))
    return curatedQuestions(curatedVariantsForScope(exerciseKey).map(function (variant) { return variant.id; }));
  if (assignmentById(state.activeAssignmentId)) {
    const items = window.MonParcoursAssignments.selectItems(exerciseItemsForSetup(exerciseKey), currentMasteryRecords(), requestedCount);
    return taskQuestionsForItems(items, exerciseKey);
  }
  return buildQuestionsForItems(exerciseItemsForSetup(exerciseKey), exerciseKey, requestedCount);
}

function taskQuestionsForItems(items, exerciseKey, verbExerciseKey, integrativeRound, useVariants, roundNumber, exerciseForms, policyItems, poolSettings) {
  if (poolSettings && poolSettings.pool === 2) {
    if (!window.MonParcoursExercisePolicy || !window.MonParcoursExercisePolicy.pool || !window.MonParcoursExerciseVariants || !window.MonParcoursExerciseVariants.eligibleVariants) return [];
    return taskPoolQuestions(items,policyItems || items,exerciseForms,poolSettings,roundNumber);
  }
  const selectedIds = new Set(items.map(function (item) { return item.id; }));
  return items.map(function (item) {
      if (exerciseForms && window.MonParcoursExercisePolicy) {
        const plan = window.MonParcoursExercisePolicy.plan(item, policyItems || items, state.variantBank, state.data, exerciseForms, roundNumber);
        if (!plan) return null;
        if (plan.variant) return Object.assign(window.MonParcoursExerciseVariants.compileVariant(plan.variant, state.data),
          { item: item, itemId: item._id || item.id, stableItemId: item.id });
        const directKey = { vocabulary_direct: "vocab-nl-fr", verb_conjugation: "verb-nl-conj", grammar_rule: "grammar",
          numbers: item.type === "number" && item._trajectoryIndex === 1 ? "number-recognition" : "number-nl-fr",
          phrase_direct: "phrase-nl-fr", spelling: "curated-spelling" }[plan.direct];
        if (plan.direct !== "spelling") {
          const direct = buildQuestionsForItems([item], directKey, 1);
          return direct[Math.floor(Math.random() * direct.length)] || null;
        }
        // Written homophones retain their existing compiled course question.
        useVariants = false;
        integrativeRound = null;
      }
      if (integrativeRound && state.variantBank && window.MonParcoursExerciseVariants) {
        const sentences = state.variantBank.variants.filter(function (variant) {
          const targets = window.MonParcoursExerciseVariants.targetsForVariant(variant);
          return variant.scoring === "integrative" && variant.kind === "revision" &&
            targets.length > 0 && targets[0] === item.id &&
            targets.every(function (target) { return selectedIds.has(target); });
        });
        if (sentences.length) return window.MonParcoursExerciseVariants.compileVariant(
          sentences[(integrativeRound - 1) % sentences.length], state.data);
      }
      if (useVariants && !isDynamicNumberItem(item) && window.MonParcoursExerciseVariants) {
        const engine = window.MonParcoursExerciseVariants;
        const candidates = state.variantBank.variants.filter(function (variant) {
          const targets = engine.targetsForVariant(variant);
          return variant.scoring !== "integrative" && variant.evidence_policy !== "practice_only" &&
            (!variant.required_subsection || items.every(function (goal) { return goal.subsection === variant.required_subsection; })) &&
            targets[0] === item.id && targets.every(function (id) { return selectedIds.has(id); }) &&
            (variant.scope_kind !== "mixed" || new Set(items.filter(function (goal) { return goal.type === "grammar_rule"; })
              .map(function (goal) { return goal.category; })).size > 1) &&
            (item.type !== "verb" || verbExerciseKey !== "verb-nl-inf" || variant.kind === "context");
        });
        if (candidates.length) return engine.compileVariant(candidates[((roundNumber || 1) - 1) % candidates.length], state.data);
      }
      if (item.type === "sound_rule" && window.MonParcoursExerciseVariants) {
        const variant = state.variantBank.variants.find(function (row) {
          return row.kind === "spelling" && row.scoring === "single" && row.targets.length === 1 && row.targets[0] === item.id;
        });
        if (variant) return Object.assign(window.MonParcoursExerciseVariants.compileVariant(variant,state.data),
          { variantId: null, exerciseKey: "grammar" });
      }
      const key = exerciseKey === "assignment-mixed" ?
        { vocabulary: "vocab-nl-fr", verb: verbExerciseKey || "verb-nl-inf", phrase: "phrase-nl-fr", grammar_rule: "grammar", number: "number-nl-fr", sound_rule: "curated-spelling" }[item.type] : exerciseKey;
      if (!key) return null;
      const questions = buildQuestionsForItems([item], key, 1);
      return questions[Math.floor(Math.random() * questions.length)] || null;
  }).filter(Boolean);
}

function taskPoolQuestions(pendingItems, goalItems, forms, settings, roundNumber) {
  const pending = new Set(pendingItems.map(function (item) {return item.id;}));
  const entries = window.MonParcoursExercisePolicy.pool(goalItems,state.variantBank,state.data,forms,settings.scope);
  const questions = [];
  entries.forEach(function (entry) {
    if (!entry.targetIds.some(function (id) {return pending.has(id);})) return;
    if (entry.variant) questions.push(window.MonParcoursExerciseVariants.compileVariant(entry.variant,state.data));
    else {
      const key = {vocabulary_direct:'vocab-nl-fr',verb_conjugation:'verb-nl-conj',grammar_rule:'grammar',
        numbers:entry.item.type === 'number' && entry.item._trajectoryIndex === 1 ? 'number-recognition' : 'number-nl-fr',
        phrase_direct:'phrase-nl-fr',spelling:'curated-spelling'}[entry.direct];
      if (entry.direct === 'spelling') {
        const variant = state.variantBank.variants.find(function (row) {return row.kind==='spelling' && window.MonParcoursExerciseVariants.targetsForVariant(row).includes(entry.item.id);});
        if (variant) questions.push(window.MonParcoursExerciseVariants.compileVariant(variant,state.data));
      } else if (entry.item.dynamic_range) {
        const total = dynamicNumberCount(entry.item);
        questions.push.apply(questions,buildQuestionsForItems([entry.item],key,settings.size==='all' ? Math.min(total,MAX_DYNAMIC_NUMBER_ALL) : Number(settings.size)));
      } else questions.push.apply(questions,buildQuestions([entry.item],key));
    }
  });
  const unique = Array.from(new Map(questions.map(function (question) {
    return [question.variantId || question.stableItemId+':'+question.itemVariant+':'+question.prompt,question];
  })).values());
  const size = settings.size==='all' ? unique.length : Math.min(unique.length,Number(settings.size));
  const chosen = [];
  pending.forEach(function (id) {
    if (chosen.some(function (q) {return q.stableItemIds.includes(id);})) return;
    const options=unique.filter(function (q) {return q.stableItemIds.includes(id);}).sort(function (a,b) {
      return b.stableItemIds.filter(function (goal) {return pending.has(goal);}).length-a.stableItemIds.filter(function (goal) {return pending.has(goal);}).length;
    });
    if(options.length) chosen.push(options[((roundNumber || 1)-1)%options.length]);
  });
  unique.forEach(function (question) {if(chosen.length<size && !chosen.includes(question)) chosen.push(question);});
  return chosen.map(function (question) {return Object.assign({},question,{taskPoolQuestion:true,
    taskPoolKey:question.variantId || question.stableItemId+':'+question.itemVariant+':'+question.prompt});});
}

function availableQuestionCount(exerciseKey) {
  if (exerciseKey && exerciseKey.startsWith("curated-")) return curatedVariantsForScope(exerciseKey).length;
  if (assignmentById(state.activeAssignmentId)) return exerciseItemsForSetup(exerciseKey).length;
  return questionCountForItems(exerciseItemsForSetup(exerciseKey), exerciseKey);
}

function setupAllowsAll(exerciseKey) {
  if (exerciseKey && exerciseKey.startsWith("curated-")) return exerciseKey !== "curated-number" || availableQuestionCount(exerciseKey) <= 101;
  if (assignmentById(state.activeAssignmentId)) return true;
  const items = exerciseItemsForSetup(exerciseKey);
  if (exerciseKey === "verb-nl-conj" || exerciseKey === "verb-fr-conj") return questionCountForItems(items, exerciseKey) <= 30;
  return !items.some(isDynamicNumberItem) || questionCountForItems(items, exerciseKey) <= MAX_DYNAMIC_NUMBER_ALL;
}

function updateSessionSizePicker() {
  const picker = document.querySelector("#session-size-picker");
  const selectedExercise = document.querySelector('input[name="exercise"]:checked');
  if (!picker || !selectedExercise) return;
  const availableCount = availableQuestionCount(selectedExercise.value);
  const includeAll = setupAllowsAll(selectedExercise.value);
  const preferred = preferredSessionSize(availableCount, includeAll);
  picker.innerHTML = '<div class="size-options" role="radiogroup">' + sessionSizeOptions(availableCount, includeAll).map(function (option) {
    const value = String(option);
    const labelNl = option === "all" ? "Alle " + availableCount : value;
    const labelFr = option === "all" ? "Tous les " + availableCount : value;
    const optionLabel = option === "all" ? uiText(labelFr, labelNl) : escapeHtml(value);
    return '<label class="size-choice"><input type="radio" name="session-size" value="' + value + '"' + (option === preferred ? " checked" : "") + '><span>' + optionLabel + '</span></label>';
  }).join("") + '</div><p id="session-plan" class="session-plan" aria-live="polite"></p>';
  updateSessionPlan();
}

function updateSessionPlan() {
  const plan = document.querySelector("#session-plan");
  const selectedExercise = document.querySelector('input[name="exercise"]:checked');
  const selectedSize = document.querySelector('input[name="session-size"]:checked');
  if (!plan || !selectedExercise || !selectedSize) return;
  const availableCount = availableQuestionCount(selectedExercise.value);
  const dynamicNumbers = exerciseItemsForSetup(selectedExercise.value).some(isDynamicNumberItem);
  if (selectedExercise.value === "verb-nl-conj" || selectedExercise.value === "verb-fr-conj") {
    const verbCount = exerciseItemsForSetup(selectedExercise.value).length;
    plan.innerHTML = uiText("Tu travailleras " + selectedSize.value + " questions de conjugaison · " + verbCount + " verbes · 6 personnes.",
      "Je oefent " + selectedSize.value + " vervoegingen · " + verbCount + " werkwoorden · 6 persoonsgroepen.", "ui-block");
    return;
  }
  if (selectedExercise.value === "verb-rule-recognition") {
    plan.innerHTML = uiText("Tu travailleras les 6 terminaisons de la règle.", "Je oefent de 6 uitgangen van de regel.", "ui-block");
    return;
  }
  plan.innerHTML = uiText(sessionPlanFrench(selectedSize.value, availableCount, dynamicNumbers), sessionPlanText(selectedSize.value, availableCount, dynamicNumbers), "ui-block");
}

function sessionPlanText(selectedSize, availableCount, dynamicNumbers) {
  const noun = dynamicNumbers ? "mogelijke getallen" : "oefeningen";
  return selectedSize === "all"
    ? "Je oefent alle " + availableCount + " " + noun + "."
    : "Je oefent " + selectedSize + " van " + availableCount + " " + noun + ".";
}

function sessionPlanFrench(selectedSize, availableCount, dynamicNumbers) {
  const noun = dynamicNumbers ? "nombres possibles" : "exercices";
  return selectedSize === "all"
    ? "Tu travailleras les " + availableCount + " " + noun + "."
    : "Tu travailleras " + selectedSize + " des " + availableCount + " " + noun + ".";
}

function modeCard(mode, titleFr, titleNl, descriptionFr, descriptionNl) {
  return '<button class="mode-card" type="button" data-action="start-session" data-mode="' + mode + '"><span class="mode-symbol" aria-hidden="true">' +
    (mode === "learn" ? "01" : mode === "practice" ? "02" : "03") + '</span><span><strong>' + uiText(titleFr, titleNl) + '</strong><small>' + uiText(descriptionFr, descriptionNl) + '</small></span></button>';
}

function startSession(mode) {
  const supplied = arguments.length > 1 ? arguments[1] : null;
  const selected = document.querySelector('input[name="exercise"]:checked');
  const selectedSize = document.querySelector('input[name="session-size"]:checked');
  const exerciseKey = supplied && supplied.exerciseKey ? supplied.exerciseKey : selected && selected.value;
  const sizeValue = supplied && supplied.sizeValue != null ? String(supplied.sizeValue) : selectedSize && selectedSize.value;
  if (!exerciseKey || !sizeValue) return;
  const pending = supplied || {
    kind: "setup",
    trajectoryIndex: state.trajectoryIndex,
    unitOrder: state.selectedUnitOrder,
    scope: state.selectedScope ? JSON.parse(JSON.stringify(state.selectedScope)) : null,
    exerciseKey: exerciseKey,
    sizeValue: sizeValue,
    mode: mode
  };
  if (!hasRequiredStudentIdentity()) {
    requestRequiredIdentity(pending);
    return;
  }
  const availableCount = availableQuestionCount(exerciseKey);
  const requestedCount = sizeValue === "all" ? availableCount : Number(sizeValue);
  state.progress.settings.sessionSize = sizeValue === "all" ? "all" : requestedCount;
  const allQuestions = questionsForSetup(exerciseKey, requestedCount);
  const taskSession = Boolean(assignmentById(state.activeAssignmentId));
  const balancedConjugation = exerciseKey === "curated-conjugation" && allQuestions.length &&
    allQuestions.every(function (question) { return question.exerciseKey === "verb-fr-conj"; }) &&
    window.MonParcoursVerbMastery;
  const questions = taskSession ? allQuestions : balancedConjugation
    ? window.MonParcoursVerbMastery.selectPracticeQuestions(allQuestions, currentVerbEvidence(), requestedCount)
    : selectQuestions(allQuestions, requestedCount);
  beginSession(questions, mode, exerciseKey, state.selectedScope.title, { availableCount: availableCount, assignmentId: taskSession ? state.activeAssignmentId : null });
}

function beginSession(questions, mode, exerciseKey, title, metadata) {
  if (!questions.length) return;
  if (!hasRequiredStudentIdentity()) {
    requestRequiredIdentity({
      kind: "prepared",
      questions: questions,
      mode: mode,
      exerciseKey: exerciseKey,
      title: title,
      metadata: metadata || {}
    });
    return;
  }
  state.pendingStartAction = null;
  state.roundAnswerDrafts = Object.create(null);
  const availableCount = metadata && metadata.availableCount ? metadata.availableCount : questions.length;
  const identity = currentStudentIdentity();
  const sessionPath = currentSessionPath();
  state.session = {
    questions: questions,
    index: 0,
    mode: mode,
    exerciseKey: exerciseKey,
    title: title,
    titleFr: metadata && metadata.titleFr ? metadata.titleFr : title,
    titleNl: metadata && metadata.titleNl ? metadata.titleNl : title,
    phase: "answer",
    questionAttempts: 0,
    question_count: questions.length,
    attempt_count: 0,
    available_count: availableCount,
    assignment_id: metadata && metadata.assignmentId || null,
    assignment_round_number: metadata && metadata.roundNumber || null,
    assignment_round_selected_item_ids: metadata && metadata.roundSelectedIds || null,
    assignment_round_reasons: metadata && metadata.roundReasons || null,
    client_session_id: createClientId(),
    identity_provider: identity.provider,
    identity_subject: identity.subject,
    identity_verified: identity.verified === true,
    course_path: sessionPath,
    sync_attempts: [],
    question_submissions: [],
    task_pool_completed: [],
    answered_variant_ids: [],
    results: [],
    startedAt: new Date().toISOString(),
    active_duration_seconds: 0,
    activeTimeMs: 0,
    activeClockStartedAt: monotonicNow(),
    activeClockLastInteraction: monotonicNow(),
    activeClockRunning: document.visibilityState !== "hidden"
  };
  state.progress.lastSession = {
    trajectoryIndex: state.trajectoryIndex,
    unitOrder: state.selectedUnitOrder,
    scope: state.selectedScope,
    exerciseKey: exerciseKey,
    mode: mode,
    title: title,
    titleFr: metadata && metadata.titleFr ? metadata.titleFr : title,
    titleNl: metadata && metadata.titleNl ? metadata.titleNl : title,
    question_count: questions.length,
    available_count: availableCount,
    assignmentId: metadata && metadata.assignmentId || null,
    at: new Date().toISOString()
  };
  saveProgress();
  persistActiveSession();
  syncSessionSnapshot();
  renderQuestion();
}

function monotonicNow() {
  return window.performance && typeof window.performance.now === "function" ? window.performance.now() : Date.now();
}

function settleActiveTime(pause) {
  const session = state.session;
  if (!session || session.finishedAt || !session.activeClockRunning) return;
  const now = monotonicNow();
  const storedStart = Number(session.activeClockStartedAt);
  const startedAt = Number.isFinite(storedStart) ? storedStart : now;
  const storedInteraction = session.activeClockLastInteraction == null ? NaN : Number(session.activeClockLastInteraction);
  const lastInteraction = Number.isFinite(storedInteraction) ? storedInteraction : startedAt;
  const countedUntil = Math.min(now, lastInteraction + INACTIVITY_TIMEOUT_MS);
  session.activeTimeMs = Math.max(0, Number(session.activeTimeMs || 0)) + Math.max(0, countedUntil - startedAt);
  session.active_duration_seconds = Math.floor(session.activeTimeMs / 1000);
  session.activeClockStartedAt = now;
  if (pause || now >= lastInteraction + INACTIVITY_TIMEOUT_MS) session.activeClockRunning = false;
}

function markPracticeActivity() {
  const session = state.session;
  if (!session || session.finishedAt || document.visibilityState === "hidden") return;
  settleActiveTime(false);
  const now = monotonicNow();
  session.activeClockLastInteraction = now;
  session.activeClockStartedAt = now;
  session.activeClockRunning = true;
}

function handlePracticeActivity(event) {
  if (!state.session || !event.target || !event.target.closest || !event.target.closest(".practice-shell")) return;
  markPracticeActivity();
}

function handleVisibilityChange() {
  if (document.visibilityState === "visible") {
    // Pick up newly added or released rounds even when this browser tab stayed open.
    if (["home", "assignments", "assignment-detail"].includes(state.view)) refreshStudentAssignments();
    return;
  }
  if (!state.session) return;
  if (document.visibilityState === "hidden") {
    settleActiveTime(true);
    persistActiveSession();
    syncSessionSnapshot();
  }
}

function handlePageHide() {
  if (!state.session || state.session.finishedAt) return;
  settleActiveTime(true);
  persistActiveSession();
  syncSessionSnapshot();
}

function serializableSession(session) {
  if (!session) return null;
  const copy = JSON.parse(JSON.stringify(session));
  delete copy.activeClockStartedAt;
  delete copy.activeClockLastInteraction;
  delete copy.activeClockRunning;
  copy.active_duration_seconds = Math.max(0, Math.floor(Number(copy.active_duration_seconds || 0)));
  copy.activeTimeMs = copy.active_duration_seconds * 1000;
  return copy;
}

function persistActiveSession() {
  if (!state.session || state.session.finishedAt) return;
  try {
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(serializableSession(state.session)));
  } catch (error) {
    /* De syncqueue blijft de minimale duurzame fallback. */
  }
}

function clearActiveSession() {
  localStorage.removeItem(ACTIVE_SESSION_KEY);
}

// Keep resumed Trajet 2 grammar questions current without resetting attempts or round progress.
function refreshSavedNegationQuestions(saved) {
  const engine = window.MonParcoursExerciseVariants;
  if (!engine || !state.variantBank || !state.data) return;
  const variants = new Map((state.variantBank.variants || []).filter(function (v) {
    return /^T2-GRAM-/.test(v.id);
  }).map(function (v) { return [v.id,v]; }));
  for (let i = Math.max(0,Number(saved.index)||0); i < saved.questions.length; i++) {
    const old = saved.questions[i];
    const variant = old && variants.get(old.variantId);
    if (!variant) continue;
    const fresh = engine.compileVariant(variant,state.data);
    // Do not change the identity, scoring mode or mastery targets of an active task.
    if (fresh.variantScoring !== old.variantScoring || fresh.stableItemId !== old.stableItemId ||
        JSON.stringify(fresh.stableItemIds) !== JSON.stringify(old.stableItemIds)) continue;
    saved.questions[i] = Object.assign({},old,{
      prompt:fresh.prompt, instruction:fresh.instruction, context:fresh.context,
      answers:fresh.answers, gaps:fresh.gaps
    });
  }
}

function restoreActiveSession() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(ACTIVE_SESSION_KEY));
  } catch (error) {
    clearActiveSession();
    return false;
  }
  const identity = currentStudentIdentity();
  if (!saved || saved.finishedAt || !Array.isArray(saved.questions) || !saved.questions.length ||
      !hasRequiredStudentIdentity(identity) || saved.identity_subject !== identity.subject || !saved.client_session_id) {
    if (saved && saved.identity_subject && saved.identity_subject !== identity.subject) clearActiveSession();
    return false;
  }
  refreshSavedNegationQuestions(saved);
  saved.active_duration_seconds = Math.max(0, Math.floor(Number(saved.active_duration_seconds || 0)));
  saved.activeTimeMs = saved.active_duration_seconds * 1000;
  saved.activeClockStartedAt = monotonicNow();
  saved.activeClockLastInteraction = null;
  saved.activeClockRunning = false;
  state.session = saved;
  state.activeAssignmentId = saved.assignment_id || null;
  if (saved.assignment_round_number) {
    const assignment = assignmentById(saved.assignment_id);
    const round = roundsForAssignment(assignment).find(function (entry) { return entry.number === saved.assignment_round_number; });
    while (round && saved.index < saved.questions.length) {
      const question = saved.questions[saved.index];
      const id = question.stableItemId || question.stableItemIds && question.stableItemIds[0];
      if (question.taskPoolQuestion && (saved.task_pool_completed || []).includes(question.taskPoolKey)) {saved.index += 1; continue;}
      if (!round.items[id] || question.taskPoolQuestion && !round.items[id].reported_pending || !round.items[id].completed_at && !round.items[id].reported_pending) break;
      saved.index += 1;
    }
  }
  renderQuestion('<span class="resume-note">' + uiText("Ta session inachevée a été reprise.", "Je onvoltooide sessie is veilig hervat.") + '</span>');
  return true;
}

function leaveSessionUnfinished() {
  if (!state.session || state.session.finishedAt) return;
  settleActiveTime(true);
  persistActiveSession();
  syncSessionSnapshot();
  clearActiveSession();
  state.session = null;
}

function currentSessionPath() {
  const trajectory = state.data && state.data.trajectories[state.trajectoryIndex];
  const unit = trajectory && currentUnit();
  const scope = state.selectedScope || {};
  return {
    course_key: "UF1",
    trajectory: trajectory ? trajectory.trajectory : "Onbekend",
    top_category: unit ? unit.top_category : "Extra oefening",
    lesson: unit ? unit.title : (scope.title || "Extra oefening"),
    block: scope.block || "",
    subsection: scope.subsection || ""
  };
}

function createClientId() {
  if (window.MonParcoursSync) return window.MonParcoursSync.createId();
  if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
  return "00000000-0000-4000-8000-" + Math.random().toString(16).slice(2).padEnd(12, "0").slice(0, 12);
}

function renderQuestion(message) {
  state.view = "practice";
  const session = state.session;
  const question = session.questions[session.index];
  if (!question) return finishSession();
  if (question.variantScoring === "integrative" && session.last_shown_variant_id === question.variantId &&
      Number(question.retry_after || 0) > Date.now()) {
    state.view = "practice_wait";
    app.innerHTML = '<section class="summary-card"><h1>' + uiText("Cette phrase reviendra dans quelques secondes.", "Deze zin komt over enkele seconden terug.") +
      '</h1><p>' + uiText("Prends un moment pour réfléchir ou consulter ton cours.", "Neem even tijd om na te denken of in je cursus te kijken.") + '</p></section>';
    const index = session.index;
    setTimeout(function () {
      if (state.session === session && session.index === index && state.view === "practice_wait") renderQuestion();
    }, Math.max(1,Number(question.retry_after)-Date.now()));
    return;
  }
  session.last_shown_variant_id = question.variantId || null;
  const roundState = session.assignment_round_number ? assignmentById(session.assignment_id) : null;
  const roundProgress = roundState ? window.MonParcoursTaskRounds.progress(roundState, roundsForAssignment(roundState)) : null;
  const progress = roundProgress ? Math.round((roundProgress.done / Math.max(1, roundProgress.selected)) * 100) : Math.round((session.index / session.questions.length) * 100);
  const isTest = session.mode === "test";
  const inlinePhraseFeedback = !isTest && (
    question.variantKind === "grammar" ||
    question.item && ["phrase", "vocabulary"].includes(question.item.type) &&
      !question.choices && question.variantScoring !== "multi_gap"
  );
  const exercise = question.exerciseKey === "full-sentence-nl-fr"
    ? { type: "phrase", label: "Volledige zin vertalen", labelFr: "Traduire la phrase entière" } :
    EXERCISES[question.exerciseKey] || EXERCISES[session.exerciseKey] ||
    { type: question.item && question.item.type || "vocabulary", labelFr: "Exercice", label: "Oefening" };
  app.innerHTML =
    '<section class="practice-shell">' +
      '<header class="practice-header"><button class="text-button" type="button" data-action="back-unit">' + uiText("Arrêter", "Stoppen") + '</button>' +
      (roundProgress ? '' : '<div class="practice-progress" aria-label="Voortgang"><span style="width:' + progress + '%"></span></div>') +
      (roundProgress ? question.taskPoolQuestion ? '<strong>' + (session.task_pool_completed || []).length + ' / ' + session.available_count + ' ' + uiText('exercices','oefeningen') + '</strong>' : '' : '<strong>' + (session.index + 1) + ' / ' + session.questions.length + '</strong>') + '</header>' +
      taskPracticeContextHtml(session) +
      '<article class="question-card tone-' + exerciseTone(session.exerciseKey) + '">' +
        '<div class="question-meta"><span>' + uiText(modeLabelFr(session.mode), modeLabel(session.mode)) + '</span><span>' + contentIcon(contentTypeKey(question.item && question.item.category || state.selectedScope && (state.selectedScope.category || state.selectedScope.title), question.item && question.item.type || exercise.type)) + uiText(exercise.labelFr, exercise.label) + '</span></div>' +
        (roundState && roundsForAssignment(roundState).some(function (round) {
          const id = question.stableItemId || question.stableItemIds && question.stableItemIds[0];
          return round.number === session.assignment_round_number && round.items[id] && round.items[id].returned_for_retry;
        }) ? '<p class="retry-note">' + uiText("À refaire", "Opnieuw proberen") + '</p>' : '') +
        '<p class="prompt-label">' + uiText(instructionFrench(question.instruction), question.instruction) + '</p><h1 class="question-prompt' + (question.prompt.includes("\n") ? ' is-dialogue' : '') + '">' + escapeHtml(question.prompt) + '</h1>' +
        (question.context ? '<p class="question-context">' + escapeHtml(question.context) + '</p>' : "") +
        (question.item && question.item.type === "phrase" && /\[(?:naam|leeftijd|klas|groep|plaats)\]/i.test(question.prompt) ? '<p class="input-help variable-slot-help">' + uiText("Remplace les crochets par un vrai nom, âge, classe, groupe ou lieu.", "Vul een echte naam, leeftijd, klas, groep of plaats in; typ geen [haakjes] over.") + '</p>' : '') +
        '<form id="answer-form" autocomplete="off">' + answerInputsHtml(question) +
          (inlinePhraseFeedback ? '<div id="feedback" class="feedback feedback-inline" tabindex="-1" aria-live="polite"></div>' : '') +
          (question.choices ? '' : '<div class="accent-row" aria-label="Franse accenten">' + ACCENTS.map(function (accent) {
            return '<button type="button" data-action="insert-accent" data-accent="' + accent + '">' + accent + '</button>';
          }).join("") + '</div>') +
          '<p id="answer-help" class="input-help">' + (isTest ? uiText("Tu verras ton résultat à la fin.", "Je krijgt je resultaat op het einde.") : uiText("Appuie sur Entrée pour vérifier.", "Druk op Enter om te controleren.")) + '</p>' +
          '<button class="button button-primary submit-button" type="submit">' + (isTest ? uiText("Enregistrer la réponse", "Antwoord bewaren") : uiText("Vérifier", "Controleren")) + '</button>' +
        '</form>' +
        (inlinePhraseFeedback ? '' : '<div id="feedback" class="feedback" aria-live="polite">' + (message || "") + '</div>') +
      '</article>' +
    '</section>';
  focusAnswer();
}

function answerInputsHtml(question) {
  if (question.choices) return '<label for="answer-input">' +
    (question.exerciseKey === "number-recognition" ?
      uiText("Quel chiffre correspond à ce nombre ?", "Welk cijfer hoort bij dit Franse getal?") :
      uiText("Choisis le type de réponse", "Kies het soort antwoord")) +
    '</label><select id="answer-input" name="answer" aria-describedby="answer-help">' +
    '<option value="">—</option>' + question.choices.map(function (choice) {
      return '<option value="' + escapeHtml(choice) + '">' + escapeHtml(choice) + '</option>';
    }).join('') + '</select>';
  if (question.variantScoring !== "multi_gap") return '<label for="answer-input" class="sr-only">Ta réponse / Jouw antwoord</label>' +
    '<input id="answer-input" name="answer" type="text" dir="ltr" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="Écris ta réponse / Typ je antwoord" aria-describedby="answer-help" autofocus>';
  return '<div class="gap-answer-list">' + question.gaps.map(function (gap, index) {
    const inputId = index === 0 ? "answer-input" : "gap-input-" + index;
    return '<label class="gap-answer"><span>' + uiText("Trou " + (index + 1), "Gat " + (index + 1)) + '</span>' +
      '<input id="' + inputId + '" name="gap-' + index + '" type="text" dir="ltr" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" aria-describedby="answer-help"' +
      (index === 0 ? " autofocus" : "") + '></label>';
  }).join("") + '</div>';
}

function taskPracticeContextHtml(session) {
  const assignment = assignmentById(session.assignment_id);
  if (!assignment) return "";
  const progress = assignmentProgress(assignment);
  if (progress.rounds) return '<aside class="task-practice-context task-round-context" aria-label="Devoir / Taak"><strong>' + escapeHtml(assignment.title) + '</strong>' +
    roundStatusHtml(progress.rounds, progress.status === "completed", false, progress.pendingReports) +
    '<small class="task-round-help">' + (progress.rounds.round === 1 ? uiText("Consulter disponible", "Opzoeken mogelijk") : uiText("Sans aide", "Zonder hulp")) + '</small></aside>';
  if (progress.goals) return '<aside class="task-practice-context" aria-label="Devoir / Taak"><strong>' + escapeHtml(assignment.title) + '</strong><span>' + assignmentShortProgress(progress) + '</span></aside>';
  return '<aside class="task-practice-context" aria-label="Devoir / Taak"><strong>' + escapeHtml(assignment.title) + '</strong><span>' +
    assignmentStatus(progress) + '</span></aside>';
}

function roundDraftKey(session, itemId) {
  return [session.assignment_id, session.assignment_round_number, itemId].join(":");
}

function currentRoundItemState(session, question) {
  if (!session || !session.assignment_round_number || !question) return null;
  const assignment = assignmentById(session.assignment_id);
  const rounds = roundsForAssignment(assignment);
  const round = rounds.find(function (entry) { return entry.number === session.assignment_round_number; });
  const id = question.stableItemId || question.stableItemIds && question.stableItemIds[0];
  return round && round.items[id] ? { assignment: assignment, rounds: rounds, round: round, item: round.items[id], itemId: id } : null;
}

function submitAnswer(rawAnswer) {
  const session = state.session;
  const question = session.questions[session.index];
  if (!question || !(Array.isArray(rawAnswer) ? rawAnswer.some(function (value) { return String(value).trim(); }) : String(rawAnswer).trim())) return;
  markPracticeActivity();
  session.attempt_count += 1;
  const graded = question.variantId && window.MonParcoursExerciseVariants
    ? window.MonParcoursExerciseVariants.grade(question, rawAnswer) : null;
  const correct = graded ? graded.correct : isCorrect(rawAnswer, question.answers, Boolean(question.item && question.item.type === "phrase" || question.exerciseKey === "phrase-nl-fr"));
  session.visualAnswer = { question: question, answer: rawAnswer, graded: graded };
  if (question.taskPoolQuestion && correct) {
    session.task_pool_completed = session.task_pool_completed || [];
    if (!session.task_pool_completed.includes(question.taskPoolKey)) session.task_pool_completed.push(question.taskPoolKey);
  }
  if (graded) {
    session.answered_variant_ids = session.answered_variant_ids || [];
    if (!session.answered_variant_ids.includes(question.variantId)) session.answered_variant_ids.push(question.variantId);
    session.question_submissions = session.question_submissions || [];
    const submissionId = createClientId();
    session.current_submission_id = submissionId;
    session.question_submissions.push({
      client_submission_id: submissionId, variant_id: question.variantId,
      item_id: session.assignment_round_number ? question.stableItemId : null,
      was_correct: correct, created_at: new Date().toISOString(),
      target_results: submissionTargetResults(question, graded, correct)
    });
  }
  session.lastMasteryFeedback = recordSyncAttempt(question, correct, graded, rawAnswer);

  if (session.assignment_round_number) {
    const assignment = assignmentById(session.assignment_id);
    const rounds = roundsForAssignment(assignment);
    const round = rounds.find(function (entry) { return entry.number === session.assignment_round_number; });
    const itemId = question.stableItemId || question.stableItemIds && question.stableItemIds[0];
    const at = new Date().toISOString();
    (correct && question.variantScoring === "integrative" ? question.stableItemIds : [itemId])
      .forEach(function (id) {
        if (question.taskPoolQuestion && correct && session.questions.some(function (q) {
          return q.stableItemIds.includes(id) && !(session.task_pool_completed || []).includes(q.taskPoolKey);
        })) return;
        window.MonParcoursTaskRounds.markAttempt(round, id, correct, at);
      });
    if (graded && question.variantScoring === "multi_gap") submissionTargetResults(question,graded,correct).forEach(function (result) {
      if (result.item_id !== itemId) {
        // A prerequisite outside this task must not become an extra round goal.
        if (!round.items[result.item_id]) return;
        if (question.taskPoolQuestion && result.was_correct && session.questions.some(function (q) {
          return q.stableItemIds.includes(result.item_id) && !(session.task_pool_completed || []).includes(q.taskPoolKey);
        })) return;
        window.MonParcoursTaskRounds.markAttempt(round,result.item_id,result.was_correct,at);
      }
    });
    const itemState = round.items[itemId];
    itemState.attempt_history = (itemState.attempt_history || []).concat({
      answer: formatSubmittedAnswer(question, rawAnswer).trim(), at: at, was_correct: correct,
      prompt: question.prompt, variant_id: question.variantId || null, accepted_answers: formatAnswers(question)
    });
    if (itemState.returned_for_retry && !correct)
      itemState.wrong_since_return = Number(itemState.wrong_since_return || 0) + 1;
    if (correct) itemState.completion_kind = "correct";
    saveAssignmentRounds(assignment, rounds);
    recordAttempt(question, correct, graded);
    syncSessionSnapshot();
    if (correct) {
      showFeedback(true, "Bonne réponse !", "Juist antwoord!", true);
    } else {
      requeueRoundQuestion(question);
      const hint = trajet2NegationHint(question, rawAnswer, graded) ||
        (window.MonParcoursPhraseFeedback && window.MonParcoursPhraseFeedback.hint(
        question, rawAnswer, Number(itemState && itemState.wrong_count || 1),
        session.assignment_round_number, session.mode)) ||
        sentenceCorrectionHint(rawAnswer, question, Number(itemState && itemState.wrong_count || 0) >= 2) ||
        nearCorrectHint(rawAnswer, question);
      showFeedback(false, hint ? hint.fr : session.assignment_round_number === 1 ? "Pas encore" : "Pas encore. Regarde dans ton cours.",
        hint ? hint.nl : session.assignment_round_number === 1 ? "Nog niet juist" : "Nog niet juist. Kijk in je boek.", true);
    }
    return;
  }

  if (session.mode === "test") {
    session.results.push({ question: question, answer: rawAnswer, correct: correct, graded: graded });
    session.index += 1;
    session.phase = "answer";
    renderQuestion();
    return;
  }

  if (session.mode === "practice" && question.variantScoring === "integrative") {
    recordAttempt(question, correct, graded);
    if (!correct) requeueRoundQuestion(question);
    const hint = correct ? null : sentenceCorrectionHint(rawAnswer, question, Number(question.reviewCount || 0) > 0);
    showFeedback(correct, correct ? "Bonne réponse !" : hint ? hint.fr : "Pas encore. Cette phrase reviendra plus tard.",
      correct ? "Juist antwoord!" : hint ? hint.nl : "Nog niet juist. Deze zin komt later terug.", true);
    return;
  }

  if (session.mode === "learn") {
    if (session.phase === "correction") {
      if (correct) {
        recordAttempt(question, true, graded);
        showFeedback(true, "Bien corrigé ! Tu le retiendras mieux.", "Goed verbeterd. Zo blijft het beter hangen.", true);
      } else {
        showFeedback(false, 'Regarde bien et écris une bonne réponse : <strong>' + escapeHtml(formatAnswers(question)) + '</strong>', 'Kijk goed en typ een juist antwoord: <strong>' + escapeHtml(formatAnswers(question)) + '</strong>', false);
      }
      return;
    }
    if (correct) {
      recordAttempt(question, true, graded);
      showFeedback(true, "Bonne réponse ! Bravo.", "Juist! Sterk gedaan.", true);
    } else {
      recordAttempt(question, false, graded);
      requeueQuestion(question);
      session.phase = "correction";
      showFeedback(false, 'Réponses possibles : <strong>' + escapeHtml(formatAnswers(question)) + '</strong>. Écris-en une maintenant.', 'Mogelijke juiste antwoorden: <strong>' + escapeHtml(formatAnswers(question)) + '</strong>. Typ er nu zelf één opnieuw.', false, true);
    }
    return;
  }

  if (correct) {
    recordAttempt(question, true, graded);
    showFeedback(true, "Bonne réponse ! Continue.", "Juist! Ga zo verder.", true);
  } else {
    recordAttempt(question, false, graded);
    session.questionAttempts += 1;
    if (session.questionAttempts === 1) {
      const hint = trajet2NegationHint(question, rawAnswer, graded) ||
        (window.MonParcoursPhraseFeedback && window.MonParcoursPhraseFeedback.hint(
        question, rawAnswer, session.questionAttempts, null, session.mode)) || nearCorrectHint(rawAnswer, question);
      const wrongGaps = graded && graded.gapResults.filter(function (gap) { return !gap.correct; })
        .map(function (gap, index) { return question.gaps.findIndex(function (candidate) { return candidate.id === gap.gapId; }) + 1; });
      showFeedback(false, hint ? hint.fr : wrongGaps && wrongGaps.length ? "Vérifie les trous " + wrongGaps.join(", ") + "." : "Pas encore. Regarde bien et réessaie.",
        hint ? hint.nl : wrongGaps && wrongGaps.length ? "Controleer gat " + wrongGaps.join(", ") + "." : "Nog niet juist. Kijk nog eens goed en probeer opnieuw.", false);
    } else {
      requeueQuestion(question);
      showFeedback(false, 'Réponses possibles : <strong>' + escapeHtml(formatAnswers(question)) + '</strong>. Cet élément reviendra plus tard.', 'Mogelijke juiste antwoorden: <strong>' + escapeHtml(formatAnswers(question)) + '</strong>. Dit item komt straks terug.', true, true);
    }
  }
}

function markedAnswerFeedback(question, raw, graded, mistakes) {
  if (!question || !question.variantId || !["integrative","multi_gap"].includes(question.variantScoring)) return "";
  const level = Math.max(1, Number(mistakes || 1));
  if (question.variantScoring === "multi_gap") {
    const incorrect = graded && graded.gapResults || [];
    const positions = incorrect.map(function (gap, i) { return gap.correct ? null : i; }).filter(function (i) { return i !== null; });
    if (!positions.length) return "";
    const values = Array.isArray(raw) ? raw : [];
    const parts = values.map(function (value, i) {
      return '<span class="marked-answer-part' + (positions.includes(i) ? ' is-wrong' : '') + '">' +
        escapeHtml((i+1)+": "+String(value || "—")) + '</span>';
    }).join(' ');
    const detail = level >= 3 ? positions.map(function (i) {
      return (i+1) + ': ' + (question.gaps[i] && question.gaps[i].accepted_answers || []).join(' / ');
    }).join(' · ') : '';
    return '<div class="marked-answer"><small>' + uiText("Ta réponse — vérifie les cases surlignées", "Jouw antwoord — controleer de gemarkeerde vakken") +
      '</small><p>' + parts + '</p>' + (detail ? '<small>' + uiText("Correction :", "Correctie:") + ' ' + escapeHtml(detail) + '</small>' : '') + '</div>';
  }
  if (typeof raw !== "string" || !raw.trim()) return "";
  const words = raw.trim().split(/\s+/);
  const normalize = function (s) { return String(s).toLocaleLowerCase("fr").replace(/[’‘]/g,"'").replace(/[.,!?;:]+$/,""); };
  // Compare against the closest accepted formulation, never just the first model sentence.
  const models = (question.answers || []).map(function (answer) { return String(answer).trim().split(/\s+/); });
  if (!models.length) return "";
  const candidates = models.map(function (model) {
    let prefix=0, suffix=0;
    while (prefix<words.length && prefix<model.length && normalize(words[prefix])===normalize(model[prefix])) prefix++;
    while (suffix<words.length-prefix && suffix<model.length-prefix &&
      normalize(words[words.length-1-suffix])===normalize(model[model.length-1-suffix])) suffix++;
    return { model:model, prefix:prefix, suffix:suffix, difference:Math.max(words.length,model.length)-prefix-suffix };
  }).sort(function (a,b) { return a.difference-b.difference; });
  const best=candidates[0];
  // Highlight only a small, well-localised mismatch; otherwise avoid false claims.
  if (!best || best.difference>3 || best.prefix+best.suffix===0) return "";
  const start=best.prefix, end=words.length-best.suffix;
  const marked=words.map(function (word,i) { return i>=start && i<end ?
    '<mark class="marked-answer-part is-wrong">'+escapeHtml(word)+'</mark>' : escapeHtml(word); }).join(' ');
  const patch=best.model.slice(start,best.model.length-best.suffix).join(" ");
  return '<div class="marked-answer"><small>'+uiText("Ta réponse — vérifie le passage surligné","Jouw antwoord — controleer het gemarkeerde stukje")+
    '</small><p>'+marked+'</p>'+
    (level>=3 && patch ? '<small>'+uiText("Correction du passage : ","Correct zinsdeel: ")+ '<strong>'+escapeHtml(patch)+'</strong></small>':'')+'</div>';
}

function showFeedback(correct, messageFr, messageNl, allowNext, clearInput) {
  const feedback = document.querySelector("#feedback");
  const input = document.querySelector("#answer-input");
  const submit = document.querySelector(".submit-button");
  const itemState = !correct && state.session && currentRoundItemState(state.session, state.session.questions[state.session.index]);
  const canReport = itemState && !itemState.item.reported_pending && !itemState.item.completed_at &&
    Number(itemState.item.returned_for_retry ? itemState.item.wrong_since_return : itemState.item.wrong_count || 0) >= 2 &&
    (itemState.item.attempt_history || []).length > 0;
  const visual = !correct && state.session && state.session.visualAnswer && state.session.visualAnswer.question === state.session.questions[state.session.index] ? state.session.visualAnswer : null;
  const mistakes = itemState ? Number(itemState.item.wrong_count || 0) : Number(state.session && state.session.questionAttempts || 0) + 1;
  const marking = visual ? markedAnswerFeedback(visual.question, visual.answer, visual.graded, mistakes) : "";
  const inlinePhrase = feedback.className.includes("feedback-inline");
  const annotation = !correct && inlinePhrase && visual && window.MonParcoursPhraseFeedback &&
    typeof window.MonParcoursPhraseFeedback.annotatedAnswer === "function" ?
    window.MonParcoursPhraseFeedback.annotatedAnswer(visual.question, visual.answer) : "";
  const tipHeading = !correct && inlinePhrase && visual && visual.question && visual.question.item && visual.question.item.type === "phrase" ?
    '<h2 class="phrase-feedback-title">⚠ ' + uiText("Regarde ton propre texte et la piste ci-dessous", "Kijk naar jouw zin en de aanwijzing hieronder") + '</h2>' : "";
  const ligatureNote = correct && state.session && state.session.visualAnswer &&
    /\bsoeur\b/i.test(String(state.session.visualAnswer.answer || "")) &&
    (state.session.visualAnswer.question.answers || []).some(function (answer) { return /sœur/i.test(answer); }) ?
    '<p class="orthography-note">' + uiText("C’est juste ! En français, on écrit « sœur » avec œ.", "Juist! De correcte Franse schrijfwijze is « sœur » met œ.") + '</p>' : "";
  feedback.className = "feedback visible " + (correct ? "correct" : "wrong") +
    (inlinePhrase ? " feedback-inline" : "");
  feedback.innerHTML = '<span class="feedback-mark" aria-hidden="true">' + (correct ? "✓" : "!") +
    '</span><div class="feedback-body">' + tipHeading + annotation +
    '<p class="feedback-main-message">' + uiHtml(messageFr, messageNl) + '</p>' + ligatureNote + marking +
    (!correct && state.session && state.session.assignment_round_number === 1 ? '<button class="button button-primary consult-action" type="button" data-action="consult-round">' + contentIcon("vocabulary") + uiText("Consulter", "Opzoeken") + '</button>' : "") +
    (canReport ? '<details class="report-gate"><summary>' + uiText("Je pense qu’il y a un problème dans l’exercice", "Ik denk dat er een probleem is met de oefening") + '</summary>' +
      '<p class="report-explanation">' + uiText("Compare d’abord avec le cours. Une faute d’orthographe, d’accent ou d’article n’est pas un problème technique.", "Vergelijk eerst met je cursus. Een eigen spelling-, accent- of lidwoordfout is geen probleem met de oefening.") + '</p>' +
      '<label for="report-reason">' + uiText("Pourquoi veux-tu signaler cet exercice ?", "Waarom wil je dit melden?") + '</label>' +
      '<select id="report-reason"><option value="">' + uiText("Choisis une raison", "Kies een reden") + '</option>' +
        '<option value="correct_alternative">' + uiText("Ma réponse est correcte", "Mijn antwoord is ook correct") + '</option>' +
        '<option value="ambiguous_question">' + uiText("La question est ambiguë", "De vraag is onduidelijk of dubbelzinnig") + '</option>' +
        '<option value="technical_problem">' + uiText("Il y a un problème technique", "Er is een technisch probleem") + '</option></select>' +
      '<label for="report-explanation">' + uiText("Explique en quelques mots ce qui ne va pas", "Leg kort uit waarom dit volgens jou een probleem is") + '</label>' +
      '<textarea id="report-explanation" maxlength="250" rows="2" placeholder="Bijvoorbeeld: in mijn boek staat…"></textarea>' +
      '<p id="report-validation" class="report-validation" role="status" aria-live="polite"></p>' +
      '<button class="text-button report-action" type="button" data-action="report-round-item">' + uiText("Envoyer ce problème", "Probleem melden") + '</button></details>' : '') +
    (allowNext ? '<button class="button ' + (!correct && state.session && state.session.assignment_round_number === 1 ? 'button-secondary' : 'button-primary') + '" type="button" data-action="next-question">' + uiText("Suivant", "Volgende") + '</button>' : "") + '</div>';
  if (allowNext) {
    input.disabled = true;
    if (state.session.questions[state.session.index].variantScoring === "multi_gap" && document.querySelectorAll)
      document.querySelectorAll('input[name^="gap-"]').forEach(function (field) { field.disabled = true; });
    submit.hidden = true;
    const firstAction = feedback.querySelector("button");
    if (inlinePhrase && !correct) {
      // The hint is beside the answer input, not below the submit button.
      if (typeof feedback.focus === "function") feedback.focus({ preventScroll: true });
      if (typeof feedback.scrollIntoView === "function")
        feedback.scrollIntoView({ behavior: "auto", block: "nearest" });
    } else if (firstAction) firstAction.focus();
  } else {
    if (clearInput !== false) {
      input.value = "";
      if (state.session.questions[state.session.index].variantScoring === "multi_gap" && document.querySelectorAll)
        document.querySelectorAll('input[name^="gap-"]').forEach(function (field) { field.value = ""; });
    }
    input.focus();
  }
}

function reportRoundItem() {
  const session = state.session;
  const question = session && session.questions[session.index];
  const current = currentRoundItemState(session, question);
  if (!current || current.item.completed_at || current.item.reported_pending ||
      Number(current.item.returned_for_retry ? current.item.wrong_since_return : current.item.wrong_count || 0) < 2 ||
      !window.MonParcoursSync || typeof window.MonParcoursSync.enqueueIssueReport !== "function") return;
  // Ask pupils to identify a genuine ambiguity, correct alternative or technical issue.
  // Never silently discard a report: a pupil may have found a real textbook discrepancy.
  const reasonField = document.querySelector("#report-reason");
  const explanationField = document.querySelector("#report-explanation");
  const validation = document.querySelector("#report-validation");
  const reason = reasonField ? reasonField.value : "";
  const explanation = explanationField ? explanationField.value.trim() : "";
  if (!["correct_alternative", "ambiguous_question", "technical_problem"].includes(reason) ||
      explanation.length < 12 || !/[a-zA-ZÀ-ÿ]{4}/.test(explanation) || /<\/?span\b|Explique ton raisonnement|Bijvoorbeeld: in mijn boek staat…/i.test(explanation)) {
    if (validation) validation.textContent = "Kies een reden en leg in minstens 12 tekens uit wat er verkeerd is. Vergelijk eerst met je boek.";
    if (!reason && reasonField && typeof reasonField.focus === "function") reasonField.focus();
    else if (explanationField && typeof explanationField.focus === "function") explanationField.focus();
    return;
  }
  const answers = (current.item.attempt_history || []).filter(function (entry) { return !entry.was_correct; })
    .map(function (entry) { return entry.answer; });
  if (!answers.length) return;
  const report = {
    client_report_id: createClientId(), assignment_id: session.assignment_id,
    round_number: session.assignment_round_number, item_id: current.itemId,
    prompt: question.prompt, exercise_direction: reportExerciseDirection(question, session),
    submitted_answers: answers, accepted_answers: question.variantScoring === "multi_gap"
      ? question.gaps.map(function (gap) { return gap.accepted_answers.join(" / "); }) : question.answers.slice(),
    variant_id: question.variantId || null, model_answer: formatAnswers(question),
    exercise_type: question.variantKind || question.item.type,
    // The existing JSONB attempt_details stores report context without a schema migration.
    attempt_details: (current.item.attempt_history || []).filter(function (entry) { return !entry.was_correct; })
      .map(function (entry, index) { return index === 0 ?
        Object.assign({}, entry, { report_reason: reason, report_explanation: explanation }) : entry; }),
    consulted: Boolean(current.item.consulted), app_version: APP_VERSION,
    created_at: new Date().toISOString()
  };
  if (!window.MonParcoursSync.enqueueIssueReport({ identity_subject: session.identity_subject, report: report })) return;
  current.item.reported_pending = true;
  saveAssignmentRounds(current.assignment, current.rounds);
  const feedback = document.querySelector("#feedback");
  feedback.className = "feedback visible reported";
  feedback.innerHTML = '<span class="feedback-mark" aria-hidden="true">✓</span><div><p>' +
    uiText("Problème signalé ✓ Tu ne dois pas envoyer de mail.", "Probleem gemeld ✓ Je hoeft geen mail te sturen.") + '</p><p>' +
    uiText("Tu peux continuer.", "Je kunt verder.") + '</p><button class="button button-primary" type="button" data-action="next-question">' +
    uiText("Suivant", "Volgende") + '</button></div>';
  feedback.querySelector("button").focus();
}

function reportExerciseDirection(question, session) {
  if (!question.variantId) return question.exerciseKey || session.exerciseKey;
  if (question.variantScoring === "integrative") return "full-sentence-nl-fr";
  return question.variantKind === "context" ? "vocab-nl-fr" : question.variantKind === "actes" ? "phrase-nl-fr" :
    question.variantKind === "conjugation" ? "verb-fr-conj" : question.variantKind === "number" ?
      (/cijfer/.test(question.instruction) ? "number-fr-nl" : "number-nl-fr") : "grammar";
}

function submissionTargetResults(question, graded, correct) {
  const results = new Map([[question.stableItemId,Boolean(correct)]]);
  if (graded && question.variantScoring === "multi_gap") graded.gapResults.forEach(function (gap) {
    gap.targets.forEach(function (target) {
      const id = typeof target === "string" ? target : target.item_id;
      if (id !== question.stableItemId) results.set(id,(results.has(id) ? results.get(id) : true) && gap.correct);
    });
  });
  if (correct && question.variantScoring === "integrative") question.stableItemIds.forEach(function (id) { results.set(id,true); });
  return Array.from(results,function (entry) { return {item_id:entry[0],was_correct:entry[1]}; });
}

function nextQuestion() {
  const session = state.session;
  markPracticeActivity();
  session.index += 1;
  if (session.assignment_round_number) {
    const assignment = assignmentById(session.assignment_id);
    const round = roundsForAssignment(assignment).find(function (entry) { return entry.number === session.assignment_round_number; });
    while (session.index < session.questions.length) {
      const next = session.questions[session.index];
      const id = next.stableItemId || next.stableItemIds && next.stableItemIds[0];
      if (next.taskPoolQuestion && (session.task_pool_completed || []).includes(next.taskPoolKey)) {session.index += 1; continue;}
      if (!round || !round.items[id] || next.taskPoolQuestion && !round.items[id].reported_pending || !round.items[id].completed_at && !round.items[id].reported_pending) break;
      session.index += 1;
    }
  }
  session.phase = "answer";
  session.questionAttempts = 0;
  persistActiveSession();
  renderQuestion();
}

function requeueRoundQuestion(question) {
  const queue = state.session.questions;
  const earliest = Math.min(queue.length, state.session.index + 2);
  const insertion = Math.min(queue.length, earliest + Math.floor(Math.random() * 3));
  queue.splice(insertion, 0, Object.assign({}, question, question.variantScoring === "integrative" ? {retry_after:Date.now()+10000} : {}));
  persistActiveSession();
}

function consultRoundCourse() {
  const session = state.session;
  if (!session || session.assignment_round_number !== 1) return;
  const question = session.questions[session.index];
  const assignment = assignmentById(session.assignment_id);
  const rounds = roundsForAssignment(assignment);
  const round = rounds.find(function (entry) { return entry.number === 1; });
  const itemId = question.stableItemId || question.stableItemIds && question.stableItemIds[0];
  window.MonParcoursTaskRounds.markConsulted(round, itemId);
  saveAssignmentRounds(assignment, rounds);
  syncSessionSnapshot();
  const source = question.item || {};
  const matching = allCourseItems().filter(function (item) {
    return item._trajectoryIndex === source._trajectoryIndex && item.top_category === source.top_category &&
      item.lesson === source.lesson && item.block === source.block;
  });
  const items = matching.length >= 5 ? matching : allCourseItems().filter(function (item) {
    return item._trajectoryIndex === source._trajectoryIndex && item.top_category === source.top_category && item.lesson === source.lesson;
  });
  const courseItems = items.length >= 5 ? items : allCourseItems().filter(function (item) {
    return item.top_category === source.top_category && item._trajectoryIndex === source._trajectoryIndex;
  });
  const dialog = document.createElement("dialog");
  dialog.id = "round-consult-dialog";
  dialog.className = "consult-dialog";
  dialog.setAttribute("aria-labelledby", "round-consult-title");
  dialog.innerHTML = '<div class="consult-heading"><h2 id="round-consult-title">' + uiText("Consulte ton cours", "Zoek op in je cursus") + '</h2>' +
    '<button class="text-button" type="button" data-action="close-consult">' + uiText("Fermer", "Sluiten") + '</button></div>' +
    '<p>' + escapeHtml(source.lesson || source.top_category || "Univers français 1") + '</p><ul>' + courseItems.map(function (item) {
      const dutch = item.type === "vocabulary" ? dutchAnswers(item.nl, item).join(" / ") : item.nl || item.prompt || "";
      const french = item.type === "vocabulary" || item.type === "phrase" ? answerList(item.fr, item).join(" / ") :
        item.fr || item.answer || item.infinitive || "";
      return '<li><span>' + escapeHtml(dutch) + '</span><strong>' + escapeHtml(french) + '</strong></li>';
    }).join("") + '</ul>';
  dialog.addEventListener("close", function () { dialog.remove(); });
  document.body.appendChild(dialog);
  dialog.showModal();
}

function finishSession() {
  const session = state.session;
  settleActiveTime(true);
  if (session.mode === "test") {
    session.results.forEach(function (result) { recordAttempt(result.question, result.correct, result.graded); });
  }
  state.progress.lastCompleted = {
    title: session.title,
    mode: session.mode,
    at: new Date().toISOString(),
    questions: session.question_count,
    question_count: session.question_count,
    attempt_count: session.attempt_count,
    available_count: session.available_count,
    active_duration_seconds: session.active_duration_seconds
  };
  session.finishedAt = new Date().toISOString();
  saveProgress();
  syncSessionSnapshot();
  clearActiveSession();
  renderSummary();
}

function recordSyncAttempt(question, correct, graded, rawAnswer) {
  const session = state.session;
  if (!session || !session.identity_verified) return null;
  if (question.variantId) return recordVariantEvidence(question, graded, rawAnswer);
  const stableIds = question.stableItemIds || (question.stableItemId ? [question.stableItemId] : []);
  if (!stableIds.length) return null;
  const item = question.item || {};
  const path = session.course_path;
  const attemptNumber = session.sync_attempts.filter(function (attempt) {
    return attempt.item_id === stableIds[0] && attempt.item_variant === (question.itemVariant || "");
  }).length + 1;
  const before = masteryStatusForQuestion(question);
  const beforeLevel = masteryLevelForQuestion(question);
  const attempt = {
    client_attempt_id: createClientId(),
    item_id: stableIds[0],
    equivalent_item_ids: stableIds,
    legacy_item_id: question.itemId || "",
    item_variant: question.itemVariant || "",
    item_type: item.type || EXERCISES[session.exerciseKey].type,
    trajectory: path.trajectory,
    top_category: item.top_category || path.top_category,
    lesson: item.lesson || path.lesson,
    block: item.block || path.block,
    subsection: item.subsection || path.subsection,
    exercise_key: question.exerciseKey || session.exerciseKey,
    mode: session.mode,
    prompt: question.prompt,
    correct_answers: question.answers.slice(),
    submitted_answer: session.assignment_id && !correct && rawAnswer != null ? formatSubmittedAnswer(question, rawAnswer).slice(0, 1000) : null,
    was_correct: correct,
    attempt_number: attemptNumber,
    created_at: new Date().toISOString(),
    client_session_id: session.client_session_id,
    identity_subject: session.identity_subject
  };
  session.sync_attempts.push(attempt);
  appendMasteryAttempt(attempt);
  appendVerbEvidence(attempt);
  const after = masteryStatusForQuestion(question);
  const afterLevel = masteryLevelForQuestion(question);
  syncSessionSnapshot();
  return { before: before, after: after, beforeLevel: beforeLevel, afterLevel: afterLevel };
}

function recordVariantEvidence(question, graded, rawAnswer) {
  const session = state.session;
  if (!graded) return null;
  if (!graded.evidence.length) {
    syncSessionSnapshot();
    return null;
  }
  const byId = window.MonParcoursExerciseVariants.itemIndex(state.data);
  const before = masteryStatusForQuestion(question);
  const beforeLevel = masteryLevelForQuestion(question);
  const path = session.course_path;
  graded.evidence.forEach(function (entry) {
    const ids = entry.targets.map(function (target) { return typeof target === "string" ? target : target.item_id; });
    const item = byId.get(ids[0]);
    if (!item) return;
    const variant = entry.key ? question.variantId + ":" + entry.key : question.itemVariant || question.variantId;
    const attemptNumber = session.sync_attempts.filter(function (attempt) {
      return attempt.item_id === ids[0] && attempt.item_variant === variant;
    }).length + 1;
    const attempt = {
      client_attempt_id: createClientId(), item_id: ids[0], equivalent_item_ids: ids,
      client_submission_id: session.current_submission_id,
      legacy_item_id: question.variantId, item_variant: variant, item_type: item.type,
      trajectory: path.trajectory, top_category: path.top_category, lesson: path.lesson,
      block: path.block, subsection: path.subsection, exercise_key: question.exerciseKey || "curated",
      mode: session.mode, prompt: question.prompt, correct_answers: entry.accepted_answers.slice(),
      submitted_answer: session.assignment_id && !entry.correct && rawAnswer != null ? formatSubmittedAnswer(question, rawAnswer).slice(0, 1000) : null,
      was_correct: entry.correct, attempt_number: attemptNumber, created_at: new Date().toISOString(),
      client_session_id: session.client_session_id, identity_subject: session.identity_subject
    };
    session.sync_attempts.push(attempt);
    appendMasteryAttempt(attempt);
    appendVerbEvidence(attempt);
  });
  const after = masteryStatusForQuestion(question);
  const afterLevel = masteryLevelForQuestion(question);
  syncSessionSnapshot();
  return { before: before, after: after, beforeLevel: beforeLevel, afterLevel: afterLevel };
}

function syncSessionSnapshot() {
  const session = state.session;
  if (!session || !session.identity_verified || !window.MonParcoursSync) return;
  settleActiveTime(false);
  persistActiveSession();
  const path = session.course_path;
  window.MonParcoursSync.enqueueSession({
    client_session_id: session.client_session_id,
    identity_provider: session.identity_provider,
    identity_subject: session.identity_subject,
    session: {
      client_session_id: session.client_session_id,
      assignment_id: session.assignment_id,
      assignment_round_number: session.assignment_round_number,
      assignment_round_selected_item_ids: session.assignment_round_selected_item_ids,
      assignment_round_reasons: session.assignment_round_reasons,
      assignment_round_consulted_item_ids: roundConsultedItemIds(session),
      course_key: path.course_key,
      trajectory: path.trajectory,
      top_category: path.top_category,
      lesson: path.lesson,
      block: path.block,
      subsection: path.subsection,
      exercise_key: session.exerciseKey,
      mode: session.mode,
      question_count: session.question_count,
      attempt_count: session.attempt_count,
      question_submissions: (session.question_submissions || []).slice(),
      active_duration_seconds: Math.max(0, Math.floor(Number(session.active_duration_seconds || 0))),
      started_at: session.startedAt,
      finished_at: session.finishedAt || null
    },
    attempts: session.sync_attempts.slice()
  });
}

function roundConsultedItemIds(session) {
  if (!session.assignment_round_number) return [];
  const round = roundsForAssignment(assignmentById(session.assignment_id)).find(function (entry) {
    return entry.number === session.assignment_round_number;
  });
  return round ? Object.keys(round.items).filter(function (id) { return round.items[id].consulted; }) : [];
}

function renderSummary() {
  state.view = "summary";
  const session = state.session;
  if (session.assignment_round_number) {
    const assignment = assignmentById(session.assignment_id);
    const assignmentState = assignment && assignmentProgress(assignment);
    const progress = assignmentState && assignmentState.rounds;
    const waiting = assignmentState && assignmentState.status === "pending_review";
    const headingFr = waiting ? "Terminé pour toi" : progress && progress.completed ? "Devoir terminé !" : "Passage terminé !";
    const headingNl = waiting ? "Voor jou afgewerkt" : progress && progress.completed ? "Taak afgerond!" : "Ronde afgerond!";
    app.innerHTML = '<section class="summary-card round-summary"><h1>' + uiText(headingFr, headingNl) + '</h1>' +
      (progress ? roundStatusHtml(progress, !waiting && progress.completed, false, assignmentState.pendingReports) : '') + '<p>' +
      uiText("La progression est enregistrée et sera synchronisée.", "De voortgang is bewaard en wordt gesynchroniseerd.") + '</p>' +
      '<div class="summary-actions">' + (progress && !progress.completed ? '<button class="button button-primary" type="button" data-action="launch-assignment" data-id="' + escapeAttr(session.assignment_id) + '">' +
        uiText("Passage suivant", "Volgende ronde") + '</button>' : '') +
      '<button class="button button-secondary" type="button" data-action="view-assignments">' + uiText("Mes devoirs", "Mijn taken") + '</button></div></section>';
    focusApp();
    return;
  }
  const results = session.mode === "test" ? session.results : [];
  const wrong = results.filter(function (result) { return !result.correct; });
  const correctCount = results.length - wrong.length;
  const score = results.length ? Math.round((correctCount / results.length) * 100) : 0;
  const headingNl = session.mode === "test" ? (score >= 80 ? "Sterk resultaat." : score >= 60 ? "Goed op weg." : "Nog even oefenen.") : "Sessie afgerond.";
  const headingFr = session.mode === "test" ? (score >= 80 ? "Excellent résultat !" : score >= 60 ? "Tu es sur la bonne voie." : "Encore un peu d'entraînement.") : "Session terminée.";
  const madeCount = session.answered_variant_ids && session.answered_variant_ids.length
    ? session.answered_variant_ids.length : uniqueAnsweredExercises(session.sync_attempts);
  const remaining = Math.max(0, session.available_count - session.question_count);
  const coverageTextNl = session.question_count === session.available_count
    ? "Je oefende alle " + session.available_count + " beschikbare oefeningen."
    : "Je oefende " + session.question_count + " van de " + session.available_count + " beschikbare oefeningen.";
  const coverageTextFr = session.question_count === session.available_count
    ? "Tu as travaillé les " + session.available_count + " exercices disponibles."
    : "Tu as travaillé " + session.question_count + " des " + session.available_count + " exercices disponibles.";
  const storageNoteNl = session.identity_verified
    ? "Je voortgang is lokaal bewaard. Online synchronisatie gebeurt automatisch."
    : "Je voortgang is lokaal bewaard op dit toestel.";
  const storageNoteFr = session.identity_verified
    ? "Ta progression est enregistrée et sera synchronisée automatiquement."
    : "Ta progression est enregistrée sur cet appareil.";

  app.innerHTML =
    '<section class="summary-card"><p class="eyebrow">' + uiText(modeLabelFr(session.mode), modeLabel(session.mode)) + '</p><h1>' + uiText(headingFr, headingNl) + '</h1>' +
      '<div class="summary-coverage"><strong>' + uiText(coverageTextFr, coverageTextNl) + '</strong><span>' + uiText("Exercices réellement faits : " + madeCount + ".", "Werkelijk gemaakte oefeningen: " + madeCount + ".") + '</span><span>' + uiText("Pas sélectionnés dans cette session : " + remaining + ".", "Nog niet in deze sessie geselecteerd: " + remaining + ".") + '</span><span>' + uiText("Tentatives : " + session.attempt_count + ".", "Aantal pogingen: " + session.attempt_count + ".") + '</span><span>' + uiText("Temps actif : " + formatActiveDurationFr(session.active_duration_seconds) + ".", "Actieve oefentijd: " + formatActiveDuration(session.active_duration_seconds) + ".") + '</span></div>' +
      '<p class="sync-note">' + uiText(storageNoteFr, storageNoteNl) + '</p>' +
      (session.mode === "test" ? '<div class="score-ring" style="--score:' + score + '"><span><strong>' + score + '%</strong><small>' + uiText(correctCount + " sur " + results.length + " correctes", correctCount + " van " + results.length + " juist") + '</small></span></div>' : '') +
      (session.mode === "test" && wrong.length ? '<div class="review-list"><h2>' + uiText("Revois tes erreurs", "Bekijk je fouten") + '</h2>' + wrong.map(function (result) {
        return '<article><span><small>' + uiText("Question", "Vraag") + '</small><strong>' + escapeHtml(result.question.prompt) + '</strong></span>' +
          '<span><small>' + uiText("Ta réponse", "Jouw antwoord") + '</small><del>' + escapeHtml(formatSubmittedAnswer(result.question, result.answer)) + '</del></span>' +
          '<span><small>' + uiText("Réponse correcte", "Correct") + '</small><ins>' + escapeHtml(formatAnswers(result.question)) + '</ins></span></article>';
      }).join("") + '</div>' : session.mode === "test" ? '<p class="perfect-note">' + uiText("Aucune erreur à retravailler.", "Geen fouten om opnieuw te oefenen.") + '</p>' : '') +
      '<div class="summary-actions">' +
        (wrong.length ? '<button class="button button-primary" type="button" data-action="practice-test-errors">' + uiText("Retravailler mes erreurs", "Oefen mijn fouten") + '</button>' : "") +
        '<button class="button button-secondary" type="button" data-action="home">' + uiText("Retour à l'accueil", "Terug naar start") + '</button>' +
      '</div>' +
    '</section>';
  focusApp();
}

function uniqueAnsweredExercises(attempts) {
  const identities = new Set();
  (attempts || []).forEach(function (attempt) {
    identities.add(String(attempt.item_id || "") + "\u001f" + String(attempt.item_variant || ""));
  });
  return identities.size;
}

function formatActiveDuration(value) {
  const seconds = Math.max(0, Math.floor(Number(value || 0)));
  if (seconds < 60) return seconds + " s";
  if (seconds < 3600) return Math.floor(seconds / 60) + " min " + String(seconds % 60).padStart(2, "0") + " s";
  return Math.floor(seconds / 3600) + " u " + String(Math.floor((seconds % 3600) / 60)).padStart(2, "0") + " min";
}

function formatActiveDurationFr(value) {
  const seconds = Math.max(0, Math.floor(Number(value || 0)));
  if (seconds < 60) return seconds + " s";
  if (seconds < 3600) return Math.floor(seconds / 60) + " min " + String(seconds % 60).padStart(2, "0") + " s";
  return Math.floor(seconds / 3600) + " h " + String(Math.floor((seconds % 3600) / 60)).padStart(2, "0") + " min";
}

function practiceTestErrors() {
  const wrongQuestions = state.session.results.filter(function (result) { return !result.correct; }).map(function (result) {
    return Object.assign({}, result.question, { reviewCount: 0 });
  });
  beginSession(shuffle(wrongQuestions), "learn", state.session.exerciseKey, "Mes erreurs de test", { availableCount: wrongQuestions.length, titleFr: "Mes erreurs de test", titleNl: "Mijn testfouten", assignmentId: state.session.assignment_id });
}

function renderProgress() {
  state.view = "progress";
  const accuracy = state.progress.attempted ? Math.round((state.progress.correct / state.progress.attempted) * 100) : 0;
  const overall = masterySummaryForItems(allCourseItems());
  app.innerHTML =
    breadcrumbHtml([{ label: "Start", labelFr: "Accueil", action: "home" }]) +
    '<section class="page-heading"><p class="eyebrow">' + uiText("Sur cet appareil", "Op dit toestel") + '</p><h1>' + uiText("Ma progression", "Mijn voortgang") + '</h1><p class="lede">' + uiText("Tes résultats restent enregistrés dans ce navigateur.", "Je resultaten blijven bewaard in deze browser.") + '</p></section>' +
    '<section class="mastery-overview"><small>' + uiText("Niveau de maîtrise", "Beheersingsniveau") + '</small><h2>' + overall.masteryLevel + '%</h2>' + masteryBar(overall, false) + '<p class="mastery-acquired-total">' + uiText(overall.acquired + " / " + overall.total + " acquis", overall.acquired + " / " + overall.total + " gekend") + '</p><div class="mastery-counts"><span>' + uiText("Nouveau", "Nieuw") + '<strong>' + overall.new + '</strong></span><span>' + uiText("En cours", "Aan het leren") + '<strong>' + overall.learning + '</strong></span><span>' + uiText("Acquis", "Gekend") + '<strong>' + overall.acquired + '</strong></span></div></section>' +
    '<section class="stat-grid"><article><small>' + uiText("Réponses", "Antwoorden") + '</small><strong>' + state.progress.attempted + '</strong></article>' +
      '<article><small>' + uiText("Correctes", "Juist") + '</small><strong>' + state.progress.correct + '</strong></article>' +
      '<article><small>' + uiText("Erreurs", "Fouten") + '</small><strong>' + state.progress.wrong + '</strong></article>' +
      '<article><small>' + uiText("Précision", "Nauwkeurigheid") + '</small><strong>' + accuracy + '%</strong></article></section>' +
    '<section class="progress-stack">' +
      state.data.trajectories.map(function (trajectory, trajectoryIndex) {
        const stats = trajectoryStats(trajectoryIndex);
        const trajectoryMastery = masterySummaryForItems(trajectory.items || []);
        return '<article class="progress-card"><header><div><p class="eyebrow">' + escapeHtml(trajectory.trajectory) + '</p><h2>' + uiText("Niveau de maîtrise : " + trajectoryMastery.masteryLevel + "%", "Beheersingsniveau: " + trajectoryMastery.masteryLevel + "%") + '</h2></div><strong>' + trajectoryMastery.acquired + ' / ' + trajectoryMastery.total + ' ' + uiText("acquis", "gekend") + '</strong></header>' +
          masteryBar(trajectoryMastery, false) +
          '<div class="category-progress">' + trajectory.units.map(function (unit) {
            const category = categoryStats(trajectoryIndex, unit.top_category);
            const unitMastery = masterySummaryForItems(itemsForUnit(trajectory, unit));
            return '<div><span>' + contentIcon(contentTypeKey(unit.top_category)) + escapeHtml(unit.top_category) + '</span><strong>' + unitMastery.masteryLevel + '% ' + uiText("maîtrise", "beheersing") + ' · ' + unitMastery.acquired + ' ' + uiText("acquis", "gekend") + '</strong></div>';
          }).join("") + '</div></article>';
      }).join("") +
    '</section><button class="text-button danger" type="button" data-action="reset-progress">' + uiText("Effacer ma progression locale", "Wis mijn lokale voortgang") + '</button>';
  focusApp();
}

function renderDifficult() {
  const difficult = getDifficultItems("vocabulary");
  app.innerHTML =
    breadcrumbHtml([{ label: "Start", labelFr: "Accueil", action: "home" }]) +
    '<section class="page-heading"><p class="eyebrow">' + uiText("À revoir", "Extra aandacht") + '</p><h1>' + uiText("Mes mots difficiles", "Mijn moeilijke woorden") + '</h1>' +
    '<p class="lede">' + uiText("Les mots difficiles apparaissent automatiquement ici.", "Woorden waarop je fouten maakte, komen hier automatisch terecht.") + '</p></section>' +
    (difficult.length
      ? '<div class="difficult-list">' + difficult.map(function (item) {
          const stats = state.progress.items[item._id];
          return '<article><span><strong>' + escapeHtml(item.fr) + '</strong><small>' + escapeHtml(item.nl) + '</small></span><span class="mistake-badge">' + uiText(stats.wrong + "× faux", stats.wrong + "× fout") + '</span></article>';
        }).join("") + '</div><button class="button button-primary page-action" type="button" data-action="practice-difficult">' + uiText("Travailler mes mots difficiles", "Oefen mijn moeilijke woorden") + '</button>'
      : '<article class="empty-panel"><h2>' + uiText("Pas encore de mots difficiles", "Nog geen moeilijke woorden") + '</h2><p>' + uiText("Un mot apparaîtra ici après une erreur.", "Wanneer je een woord fout beantwoordt, verschijnt het hier.") + '</p><button class="button button-secondary" type="button" data-action="home">' + uiText("Choisir un exercice", "Kies een oefening") + '</button></article>');
  focusApp();
}

function practiceDifficult() {
  const items = getDifficultItems("vocabulary");
  if (!items.length) return renderDifficult();
  state.selectedScope = { unitOrder: 0, block: "", subsection: "", title: "Mes mots difficiles" };
  const questions = buildQuestions(items, "vocab-nl-fr");
  beginSession(selectQuestions(questions, questions.length), "learn", "vocab-nl-fr", "Mes mots difficiles", { availableCount: questions.length, titleFr: "Mes mots difficiles", titleNl: "Mijn moeilijke woorden" });
}

function continueLastSession() {
  const last = state.progress.lastSession;
  if (!last) return;
  if (last.assignmentId) {
    launchAssignment(last.assignmentId);
    return;
  }
  state.trajectoryIndex = last.trajectoryIndex;
  state.selectedUnitOrder = last.unitOrder;
  state.selectedScope = last.scope;
  const trajectory = currentTrajectory();
  const unit = currentUnit();
  if (!unit) return renderHome();
  const items = itemsForScope(trajectory, unit, last.scope).filter(function (item) {
    return item.type === EXERCISES[last.exerciseKey].type;
  });
  const availableCount = questionCountForItems(items, last.exerciseKey);
  const requestedCount = last.question_count || Math.min(20, availableCount);
  const allQuestions = buildQuestionsForItems(items, last.exerciseKey, requestedCount);
  beginSession(selectQuestions(allQuestions, requestedCount), last.mode, last.exerciseKey, last.title, { availableCount: availableCount, titleFr: last.titleFr || last.title, titleNl: last.titleNl || last.title });
}

function isDynamicNumberItem(item) {
  return item && item.type === "number" && item.dynamic_range === true && Array.isArray(item.range) && item.range.length === 2;
}

function dynamicNumberCount(item) {
  if (!isDynamicNumberItem(item)) return 1;
  return Math.max(0, Number(item.range[1]) - Number(item.range[0]) + 1);
}

function exerciseItemCount(items) {
  return items.length;
}

function questionCountForItems(items, exerciseKey) {
  if (exerciseKey === "assignment-mixed") return items.length;
  if (exerciseKey === "number-nl-fr" || exerciseKey === "number-fr-nl") {
    return items.reduce(function (total, item) { return total + dynamicNumberCount(item); }, 0);
  }
  return buildQuestions(items, exerciseKey).length;
}

function buildQuestionsForItems(items, exerciseKey, requestedCount) {
  if (exerciseKey !== "number-nl-fr" && exerciseKey !== "number-fr-nl") return buildQuestions(items, exerciseKey);
  const regularItems = items.filter(function (item) { return !isDynamicNumberItem(item); });
  const dynamicItems = items.filter(isDynamicNumberItem);
  const questions = buildQuestions(regularItems, exerciseKey);
  let remaining = Math.max(0, Number(requestedCount == null ? 30 : requestedCount) - questions.length);
  dynamicItems.forEach(function (item, index) {
    const remainingSpecs = dynamicItems.length - index;
    const count = Math.min(dynamicNumberCount(item), Math.ceil(remaining / remainingSpecs));
    questions.push.apply(questions, buildDynamicNumberQuestions(item, exerciseKey, count));
    remaining -= count;
  });
  return mergeEquivalentQuestions(questions);
}

function buildDynamicNumberQuestions(item, exerciseKey, count) {
  const assignment = assignmentById(state.activeAssignmentId);
  const useEngine = Boolean(window.MonParcoursExerciseVariants && (!assignment || assignment.use_exercise_variants === true));
  const trajet = (item._trajectoryIndex || 0) + 1;
  const questions = dynamicNumberValues(item, count).map(function (value) {
    const displayValue = formatNumberValue(value);
    const french = belgianNumber(value);
    const regional = frenchRegionalNumber(value);
    const answers = exerciseKey === "number-nl-fr"
      ? unique([french, regional])
      : unique([displayValue, String(value)]);
    const base = {
      itemId: item._id,
      itemIds: [item._id],
      stableItemId: item.id,
      stableItemIds: [item.id],
      exerciseKey: exerciseKey,
      itemVariant: String(value),
      item: item,
      groupPath: [item._trajectoryIndex, item.top_category, item.lesson, item.block, item.subsection, item.type].join("::"),
      reviewCount: 0
    };
    if (useEngine) Object.assign(base, {
      variantId: "T" + trajet + "-NUM-GENERATED-" + String(value).padStart(3,"0"),
      variantKind: "number", variantScoring: "single", variantTargets: [item.id],
      variantEvidencePolicy: "mastery", numberValueFormattingTolerance: trajet >= 5
    });
    return makeQuestion(
      base,
      exerciseKey === "number-nl-fr" ? displayValue : french,
      answers,
      exerciseKey === "number-nl-fr" ? "Schrijf het getal in het Frans" : "Schrijf het cijfer"
    );
  });
  if (item.year_rules && (questions.length >= 5 || useEngine && Math.random() < 0.2)) {
    const value = 1600 + Math.floor(Math.random() * 426);
    const answers = yearNumberAnswers(value);
    const question = questions[questions.length - 1];
    question.prompt = exerciseKey === "number-nl-fr" ? "Année / Jaartal " + value : answers[0];
    question.answers = exerciseKey === "number-nl-fr" ? answers : [String(value),formatNumberValue(value)];
    question.itemVariant = "year:" + value;
    if (useEngine) question.variantId = "T" + trajet + "-NUM-YEAR-" + value;
  }
  return questions;
}

function dynamicNumberValues(item, requestedCount) {
  const minimum = Number(item.range[0]);
  const maximum = Number(item.range[1]);
  const available = maximum - minimum + 1;
  const count = Math.min(available, Math.max(0, Number(requestedCount) || 0));
  if (count === available) return Array.from({ length: available }, function (_, index) { return minimum + index; });
  const values = new Set();
  function add(value) {
    const number = Number(String(value).replace(/\s/g, ""));
    if (Number.isInteger(number) && number >= minimum && number <= maximum && values.size < count) values.add(number);
  }
  const buckets = maximum === 100 ? [[0,20],[21,69],[70,79],[80,89],[90,100]] :
    maximum === 1000 ? [[0,99],[100,199],[200,499],[500,799],[800,1000]] :
      [[0,999],[1000,9999],[10000,49999],[50000,100000]];
  const offset = Math.floor(Math.random() * buckets.length);
  for (let index = 0; index < count && values.size < count; index++) {
    const bucket = buckets[(index + offset) % buckets.length];
    add(bucket[0] + Math.floor(Math.random() * (bucket[1] - bucket[0] + 1)));
  }
  while (values.size < count) add(minimum + Math.floor(Math.random() * available));
  return Array.from(values);
}

function formatNumberValue(value) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

function belgianNumber(value) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0 || number > 100000) return "";
  if (number < 1000) return belgianNumberBelowThousand(number);
  const thousands = Math.floor(number / 1000);
  const remainder = number % 1000;
  let prefix = thousands === 1 ? "mille" : belgianNumberBelowThousand(thousands).replace(/(?:cents|vingts)$/, function (match) { return match.slice(0, -1); }) + "-mille";
  return remainder ? prefix + "-" + belgianNumberBelowThousand(remainder) : prefix;
}

function belgianNumberBelowThousand(number) {
  const small = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"];
  if (number < small.length) return small[number];
  if (number < 20) return "dix-" + small[number - 10];
  if (number < 100) {
    const tens = Math.floor(number / 10) * 10;
    const remainder = number % 10;
    const tensWords = { 20: "vingt", 30: "trente", 40: "quarante", 50: "cinquante", 60: "soixante", 70: "septante", 80: "quatre-vingt", 90: "nonante" };
    if (!remainder) return tens === 80 ? "quatre-vingts" : tensWords[tens];
    return tensWords[tens] + (remainder === 1 && tens !== 80 ? "-et-un" : "-" + small[remainder]);
  }
  const hundreds = Math.floor(number / 100);
  const remainder = number % 100;
  const prefix = hundreds === 1 ? "cent" : small[hundreds] + "-cent" + (remainder ? "" : "s");
  return remainder ? prefix + "-" + belgianNumberBelowThousand(remainder) : prefix;
}

function frenchRegionalNumber(value) {
  const number = Number(value);
  if (number >= 1000) {
    const thousands = Math.floor(number / 1000), remainder = number % 1000;
    const prefix = thousands === 1 ? "mille" : frenchRegionalNumber(thousands).replace(/(?:cents|vingts)$/, function (word) { return word.slice(0,-1); }) + "-mille";
    return remainder ? prefix + "-" + frenchRegionalNumber(remainder) : prefix;
  }
  if (number >= 100) {
    const hundreds = Math.floor(number / 100), remainder = number % 100;
    const prefix = hundreds === 1 ? "cent" : belgianNumber(hundreds) + "-cent" + (remainder ? "" : "s");
    return remainder ? prefix + "-" + frenchRegionalNumber(remainder) : prefix;
  }
  if (number >= 70 && number < 80) return number === 71 ? "soixante-et-onze" : "soixante-" + belgianNumber(number - 60);
  if (number >= 90) return "quatre-vingt-" + belgianNumber(number - 80);
  return belgianNumber(number);
}

function yearNumberAnswers(value) {
  if (value >= 2000) return unique([belgianNumber(value), frenchRegionalNumber(value)]);
  const first = Math.floor(value / 100), last = value % 100;
  const hundred = first > 1 && !last ? "-cents" : "-cent";
  return unique([belgianNumber(first) + hundred + (last ? "-" + belgianNumber(last) : ""),
    frenchRegionalNumber(first) + hundred + (last ? "-" + frenchRegionalNumber(last) : ""),
    belgianNumber(value), frenchRegionalNumber(value)]);
}

// The À retenir master uses ellipses to illustrate a relationship pattern.
// Those ellipses are not answers a pupil can supply. Use concrete examples
// in direct practice while keeping the original course/mastery IDs unchanged.
function trajet2FamilyQuestions(base, item) {
  const scenarios = {
    "uf1-item-000221": [
      ["Lucas is de broer van Emma.", "Lucas est le frère d’Emma."],
      ["Hugo is de halfbroer van Emma.", "Hugo est le demi-frère d’Emma."]
    ],
    "uf1-item-000222": [
      ["Emma is de zus van Lucas.", "Emma est la sœur de Lucas."],
      ["Lola is de halfzus van Hugo.", "Lola est la demi-sœur de Hugo."]
    ],
    "uf1-item-000223": [
      ["Julie is de mama van Lucas.", "Julie est la maman de Lucas."],
      ["Marie is de schoonmoeder van Lucas.", "Marie est la belle-mère de Lucas."]
    ],
    "uf1-item-000224": [
      ["Marc is de papa van Emma.", "Marc est le papa d’Emma."],
      ["Pierre is de schoonvader van Lucas.", "Pierre est le beau-père de Lucas."]
    ],
    "uf1-item-000225": [
      ["Paul is de oom van Lucas.", "Paul est l’oncle de Lucas."],
      ["Marie is de tante van Emma.", "Marie est la tante d’Emma."]
    ],
    "uf1-item-000226": [
      ["Hugo is de neef van Emma.", "Hugo est le cousin d’Emma."],
      ["Lola is de nicht van Lucas.", "Lola est la cousine de Lucas."]
    ],
    "uf1-item-000227": [
      ["Pierre is de opa van Emma.", "Pierre est le papi d’Emma."],
      ["Anne is de oma van Lucas.", "Anne est la mamie de Lucas."]
    ],
    "uf1-item-000228": [
      ["Marc en Julie zijn de ouders van Emma.", "Marc et Julie sont les parents d’Emma."],
      ["Paul en Marie zijn de ouders van Lucas.", "Paul et Marie sont les parents de Lucas."]
    ],
    "uf1-item-000229": [
      ["Pierre en Anne zijn de grootouders van Emma.", "Pierre et Anne sont les grands-parents d’Emma."],
      ["Paul en Julie zijn de grootouders van Lucas.", "Paul et Julie sont les grands-parents de Lucas."]
    ]
  };
  const examples = scenarios[item.id] || [];
  return examples.map(function (pair, index) {
    return makeQuestion(Object.assign({}, base, { itemVariant: "family:" + (index + 1) }),
      pair[0], [pair[1]], "Schrijf de volledige Franse zin");
  });
}

function buildQuestions(items, exerciseKey) {
  if (exerciseKey === "verb-rule-recognition") {
    const model = window.MonParcoursVerbMastery;
    const representative = items.find(function (item) { const type = model && model.classification(item.id); return type && type.ruleId === "present_er"; });
    if (!representative) return [];
    return model.PERSONS.map(function (person) {
      const base = { itemId: representative._id, itemIds: [representative._id], stableItemId: representative.id, exerciseKey: exerciseKey,
        stableItemIds: [representative.id], itemVariant: "rule:present_er:" + person, item: representative,
        groupPath: [representative._trajectoryIndex, representative.top_category, representative.lesson, "present_er", "recognition"].join("::"), reviewCount: 0 };
      return makeQuestion(base, "verbe en -ER — " + person, [model.ER_ENDINGS[person], model.ER_ENDINGS[person].slice(1)],
        "Geef de uitgang van de regel");
    });
  }
  const questions = [];
  items.forEach(function (item) {
    if (isDynamicNumberItem(item) && (exerciseKey === "number-nl-fr" || exerciseKey === "number-fr-nl")) {
      questions.push.apply(questions, buildDynamicNumberQuestions(item, exerciseKey, Math.min(30, dynamicNumberCount(item))));
      return;
    }
    const base = {
      itemId: item._id,
      itemIds: [item._id],
      stableItemId: item.id,
      stableItemIds: [item.id],
      exerciseKey: exerciseKey,
      item: item,
      groupPath: [item._trajectoryIndex, item.top_category, item.lesson, item.block, item.subsection, item.type].join("::"),
      reviewCount: 0
    };
    if (exerciseKey === "vocab-nl-fr") questions.push(makeQuestion(base, item.nl, answerList(item.fr, item), "Vertaal naar het Frans"));
    if (exerciseKey === "vocab-fr-nl") questions.push(makeQuestion(base, item.fr, dutchAnswers(item.nl, item), "Vertaal naar het Nederlands"));
    if (exerciseKey === "verb-nl-inf") questions.push(makeQuestion(base, item.nl, answerList(item.infinitive, item), "Geef de Franse infinitief"));
    if (exerciseKey === "verb-fr-nl") questions.push(makeQuestion(base, item.infinitive, dutchAnswers(item.nl, item), "Vertaal naar het Nederlands"));
    if (exerciseKey === "phrase-nl-fr") {
      const familyExamples = trajet2FamilyQuestions(base, item);
      if (familyExamples.length) questions.push.apply(questions, familyExamples);
      else questions.push(makeQuestion(base, item.nl, answerList(item.fr, item), "Schrijf de volledige Franse zin"));
    }
    if (exerciseKey === "grammar") {
      const candidate = (state.variantBank && state.variantBank.variants || []).find(function (variant) {
        if (variant.evidence_policy === "practice_only" || variant.scoring === "integrative") return false;
        if (!["grammar", "conjugation"].includes(variant.kind)) return false;
        return window.MonParcoursExerciseVariants &&
          window.MonParcoursExerciseVariants.targetsForVariant(variant).includes(item.id);
      });
      if (candidate && window.MonParcoursExerciseVariants)
        questions.push(window.MonParcoursExerciseVariants.compileVariant(candidate, state.data));
    }
    if (exerciseKey === "number-nl-fr") questions.push(makeQuestion(base, item.nl, answerList(item.fr, item), "Schrijf het getal in het Frans"));
    if (exerciseKey === "number-fr-nl") questions.push(makeQuestion(base, item.fr, [item.nl], "Schrijf het cijfer"));
    if (exerciseKey === "number-recognition" && item._trajectoryIndex === 1 && !item.dynamic_range) {
      const n = Number(item.nl);
      const choices = [n, (n + 5) % 21, (n + 11) % 21, (n + 17) % 21]
        .map(String).sort(function (left, right) {
          return (Number(left) * 7 + n * 13) % 23 - (Number(right) * 7 + n * 13) % 23;
        });
      questions.push(Object.assign(makeQuestion(base, item.fr, [item.nl], "Kies het juiste cijfer"), {
        choices: choices
      }));
    }
    if (exerciseKey === "verb-nl-conj" || exerciseKey === "verb-fr-conj") {
      (item.conjugations || []).forEach(function (conjugation) {
        concreteConjugations(conjugation).forEach(function (variant) {
          const dutchSentence = exerciseKey === "verb-nl-conj" && trajet2DutchConjugationPrompt(item,variant.subject);
          const prompt = dutchSentence ||
            (exerciseKey === "verb-nl-conj" ? item.nl : item.infinitive) + " — " + variant.subject;
          questions.push(makeQuestion(Object.assign({}, base, { itemVariant: variant.subject }), prompt,
            variant.accepted_answers || [variant.form],
            dutchSentence ? "Vertaal en vervoeg de volledige zin" : "Vervoeg het werkwoord"));
        });
      });
    }
  });
  return mergeEquivalentQuestions(questions);
}

// Exact Dutch finite forms for Trajet 2. A Dutch cue must not show the French infinitive or subject.
const TRAJET2_NL_CONJUGATIONS = Object.freeze({
  partir: ["vertrek","vertrekt","vertrekt","vertrekken","vertrekken","vertrekken"],
  mentir: ["lieg","liegt","liegt","liegen","liegen","liegen"],
  sentir: ["ruik","ruikt","ruikt","ruiken","ruiken","ruiken"],
  servir: ["dien op","dient op","dient op","dienen op","dienen op","dienen op"],
  sortir: ["ga uit","gaat uit","gaat uit","gaan uit","gaan uit","gaan uit"],
  dormir: ["slaap","slaapt","slaapt","slapen","slapen","slapen"],
  finir: ["eindig","eindigt","eindigt","eindigen","eindigen","eindigen"],
  choisir: ["kies","kiest","kiest","kiezen","kiezen","kiezen"],
  grandir: ["groei","groeit","groeit","groeien","groeien","groeien"],
  grossir: ["verdik","verdikt","verdikt","verdikken","verdikken","verdikken"],
  maigrir: ["vermager","vermagert","vermagert","vermageren","vermageren","vermageren"],
  réagir: ["reageer","reageert","reageert","reageren","reageren","reageren"],
  réfléchir: ["denk na","denkt na","denkt na","denken na","denken na","denken na"],
  remplir: ["vul in","vult in","vult in","vullen in","vullen in","vullen in"],
  rougir: ["bloos","bloost","bloost","blozen","blozen","blozen"]
});
const TRAJET2_NL_PERSONS = Object.freeze({
  je: ["ik",0,""], tu: ["jij",1,""], il: ["hij",2,""],
  elle: ["zij",2," (enkelvoud)"], on: ["men",2,""],
  nous: ["wij",3,""], vous: ["jullie",4,""],
  ils: ["zij",5," (jongens of gemengde groep)"],
  elles: ["zij",5," (alleen meisjes)"]
});
function trajet2DutchConjugationPrompt(item, subject) {
  if (item._trajectoryIndex !== 1 || !item.infinitive) return null;
  const forms = TRAJET2_NL_CONJUGATIONS[item.infinitive];
  const person = TRAJET2_NL_PERSONS[subject];
  return forms && person ? person[0] + " " + forms[person[1]] + person[2] : null;
}

function concreteConjugations(conjugation) {
  const subject = String(conjugation.subject || "").trim();
  const form = String(conjugation.form || "").trim();
  if (!subject.includes("/")) return [{ subject: subject, form: form,
    accepted_answers: conjugation.accepted_answers }];
  if (!form.startsWith(subject + " ")) return [];
  const ending = form.slice(subject.length).trim();
  return subject.split("/").map(function (person) {
    const name = person.trim();
    return { subject: name, form: name + " " + ending,
      accepted_answers: (conjugation.accepted_answers || [form]).map(function (answer) {
        return name + " " + answer.slice(subject.length).trim();
      }) };
  });
}

function makeQuestion(base, prompt, answers, instruction, context) {
  return Object.assign({}, base, { prompt: prompt, answers: unique(answers), instruction: instruction, context: context || "" });
}

function grammarRuleQuestion(base, item) {
  if (/^gebruik het bepaald lidwoord:/.test(item.answer || "")) return Object.assign(makeQuestion(base,
    "aimer / adorer / détester + [ … ] + nom", ["le / la / l’ / les"],
    "Welk lidwoord gebruik je?"), { choices: ["un / une / des", "le / la / l’ / les", "de / d’"] });
  if (item.answer === "gebruik de infinitief") return Object.assign(makeQuestion(base,
    "aimer / adorer / détester + [ … ]", ["infinitif"], "Welke werkwoordvorm gebruik je?"),
    { choices: ["infinitif", "verbe conjugué"] });
  if (/^articles (in)?définis$|^article contracté|^adjectifs possessifs$/.test(item.category || "")) {
    const choices = unique(allCourseItems().filter(function (goal) {
      return goal.type === "grammar_rule" && goal.category === item.category &&
        (item.category !== "adjectifs possessifs" || goal.prompt.split("+")[0] === item.prompt.split("+")[0]);
    }).map(function (goal) { return goal.answer; }));
    if (choices.length > 1) return Object.assign(makeQuestion(base, item.prompt, answerList(item.answer,item),
      "Kies de grammaticale vorm · " + item.category), { choices: choices });
  }
  return makeQuestion(base, item.prompt,
    answerList(item.answer, item), "Vul de regel aan · " + item.category);
}

function mergeEquivalentQuestions(questions) {
  const grouped = new Map();
  questions.forEach(function (question) {
    const key = [question.groupPath, question.instruction, normalizeAnswer(question.prompt, true), question.context].join("||");
    if (!grouped.has(key)) {
      grouped.set(key, Object.assign({}, question, {
        answers: question.answers.slice(),
        itemIds: question.itemIds.slice(),
        stableItemIds: question.stableItemIds.slice()
      }));
      return;
    }
    const existing = grouped.get(key);
    existing.answers = unique(existing.answers.concat(question.answers));
    existing.itemIds = unique(existing.itemIds.concat(question.itemIds));
    existing.stableItemIds = unique(existing.stableItemIds.concat(question.stableItemIds));
  });
  return Array.from(grouped.values());
}

function formatAnswers(question) {
  if (question.variantScoring === "multi_gap") return question.gaps.map(function (gap, index) {
    return (index + 1) + ": " + unique(gap.accepted_answers || []).join(" / ");
  }).join(" · ");
  return unique(question.answers).join(", ");
}

function formatSubmittedAnswer(question, answer) {
  if (question.variantScoring === "multi_gap" && Array.isArray(answer)) return answer.map(function (value, index) {
    return (index + 1) + ": " + (String(value || "").trim() || "—");
  }).join(" · ");
  return String(answer || "Aucune réponse / Geen antwoord");
}

function answerList(primary, item) {
  // The master explicitly distinguishes these communicative reactions from
  // direct reproduction. The curated Actes bank owns its wider answer sets.
  if (item.type === "phrase" && ["uf1-item-000665", "uf1-item-000670", "uf1-item-000830"].includes(item.id))
    return [primary];
  const explicit = Array.isArray(item.accepted_answers) ? item.accepted_answers : [];
  // Natural alternatives reported in Actes de parole, with strict spelling.
  const alternatives = {
    "uf1-item-000523": ["Quel est ton nom de famille ?", "Quel est votre nom de famille ?"],
    "uf1-item-000529": ["Quels sont vos loisirs ?"]
  };
  const extra = item.type === "phrase" ? alternatives[item.id] || [] : [];
  return unique((explicit.length ? explicit : [primary]).concat(extra));
}

function dutchAnswers(value, item) {
  const explicit = item && Array.isArray(item.accepted_answers_nl) ? item.accepted_answers_nl : [];
  return unique(explicit.length ? explicit : [value]);
}

function selectQuestions(questions, requestedCount) {
  const scored = questions.map(function (question) {
    const stats = (question.itemIds || [question.itemId]).reduce(function (total, itemId) {
      const itemStats = state.progress.items[itemId] || { wrong: 0, correct: 0 };
      total.wrong += itemStats.wrong;
      total.correct += itemStats.correct;
      return total;
    }, { wrong: 0, correct: 0 });
    const weight = 1 + Math.max(0, stats.wrong - stats.correct);
    return { question: question, score: Math.pow(Math.random(), 1 / weight) };
  });
  scored.sort(function (a, b) { return b.score - a.score; });
  const limit = Math.min(requestedCount == null ? 20 : requestedCount, scored.length);
  return scored.slice(0, limit).map(function (entry) {
    return Object.assign({}, entry.question, { reviewCount: 0 });
  });
}

function requeueQuestion(question) {
  if (question.reviewCount >= 1) return;
  question.reviewCount += 1;
  const copy = Object.assign({}, question);
  const queue = state.session.questions;
  const minimum = state.session.index + 2;
  const insertion = Math.min(queue.length, minimum + Math.floor(Math.random() * 3));
  queue.splice(insertion, 0, copy);
}

function normalizedPhrasePunctuation(text) {
  // Commas, semicolons and colons do not determine whether a phrase is understood.
  // Accents, spelling, conjugations and word order remain strictly checked.
  return text.replace(/[,;:]/g, " ").replace(/\s+/g, " ").trim();
}

function isCorrect(answer, accepted, isPhrase) {
  const candidate = normalizeAnswer(answer, true);
  const phraseCandidate = isPhrase ? normalizedPhrasePunctuation(candidate) : candidate;
  return accepted.some(function (value) {
    const expected = normalizeAnswer(value, true);
    const phraseExpected = isPhrase ? normalizedPhrasePunctuation(expected) : expected;
    // A model slot must be replaced by a real value, never copied literally.
    if (/\[(nom|âge|classe|groupe|lieu)\]/.test(expected))
      return matchesPhraseSlot(phraseCandidate, phraseExpected);
    return expected === candidate || expected.replace(/œ/g, "oe") === candidate ||
      Boolean(isPhrase && (phraseExpected === phraseCandidate ||
        phraseExpected.replace(/œ/g, "oe") === phraseCandidate));
  });
}

// A bracketed value in Actes de parole is a model slot, not a literal answer.
// Require an actual name, age, class, group or place, while preserving
// strict spelling and grammar for the surrounding French sentence.
function matchesPhraseSlot(candidate, template) {
  const slot = /\[(nom|âge|classe|groupe|lieu)\]/.exec(template);
  if (!slot) return false;
  const before = template.slice(0, slot.index);
  const after = template.slice(slot.index + slot[0].length);
  if (!candidate.startsWith(before) || !candidate.endsWith(after) ||
      candidate.length <= before.length + after.length) return false;
  const answer = candidate.slice(before.length, candidate.length - after.length).trim();
  if (!answer || ["nom", "prénom", "prenom", "naam", "âge", "age", "leeftijd",
    "classe", "klas", "groupe", "groep", "lieu", "plaats"].includes(answer) ||
    /[[\](){}]/.test(answer)) return false;
  if (slot[1] === "âge") {
    if (/^(?:[1-9]\d?|1[01]\d|120)$/.test(answer)) return true;
    const ageWords = ["zéro", "zero", "un", "une", "deux", "trois", "quatre",
      "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze",
      "treize", "quatorze", "quinze", "seize", "vingt", "trente",
      "quarante", "cinquante", "soixante", "septante", "huitante",
      "octante", "nonante", "cent", "et"];
    const words = answer.split(/[\s-]+/);
    return words.some(function (word) { return word !== "et"; }) &&
      words.every(function (word) { return ageWords.includes(word); });
  }
  if (slot[1] === "nom" || slot[1] === "lieu")
    return /^[\p{L}][\p{L}' -]{0,69}$/u.test(answer);
  return /^[\p{L}\d][\p{L}\d' -]{0,29}$/u.test(answer);
}

function splitAnswerArticle(value, french) {
  const match = french ? /^(le|la|les|un|une|des)\s+(.+)$|^(l')(.+)$/u.exec(value) :
    /^(de|het|een)\s+(.+)$/u.exec(value);
  return match ? { article: match[1] || match[3], stem: match[2] || match[4] } :
    { article: "", stem: value };
}

function oneSmallSpellingDifference(left, right) {
  if (left.length < 5 || right.length < 5 || left.slice(0, 2) !== right.slice(0, 2) ||
      left.includes(" ") || right.includes(" ") || Math.abs(left.length - right.length) > 1) return false;
  let a = 0, b = 0, differences = 0;
  while (a < left.length && b < right.length) {
    if (left[a] === right[b]) { a += 1; b += 1; continue; }
    differences += 1;
    if (differences > 1) return false;
    if (left.length > right.length) a += 1;
    else if (right.length > left.length) b += 1;
    else { a += 1; b += 1; }
  }
  return differences + (a < left.length || b < right.length ? 1 : 0) === 1;
}

function revisionGrammarHint(rawAnswer, question) {
  if (!question || typeof rawAnswer !== "string") return null;
  const value = normalizeAnswer(rawAnswer, true);
  const hints = {
    "T1-REV-004": /\bnous allons\b/.test(value) ? ["Tu utilises aller. Pour « nous avons », conjugue avoir.", "Je gebruikt aller. Voor ‘wij hebben’ gebruik je avoir: nous avons."] : null,
    "T1-REV-005": /\bemma est\b/.test(value) ? ["Pour exprimer « avoir quelque chose », utilise avoir : Emma a.", "Bij ‘iets hebben’ gebruik je avoir: Emma a, niet Emma est."] : null,
    "T1-REV-006": /\bjouent le basket\b/.test(value) ? ["Avec jouer et un sport : jouer au basket.", "Bij een sport gebruik je jouer au: jouer au basket."] : null,
    "T1-REV-008": /\bmon frère et (je|j')\b/.test(value) ? ["Après « et », dis « moi », pas « je ». Le sujet vaut « nous ».", "Na ‘et’ gebruik je moi, niet je. ‘Mon frère et moi’ wordt vervoegd als nous."] :
      /\bhabitent\b/.test(value) ? ["« Mon frère et moi » = nous. Choisis la terminaison -ons.", "‘Mon frère et moi’ = nous: gebruik de uitgang -ons (habitons)."] :
      /\bdans turnhout\b/.test(value) ? ["Pour une ville, utilise « à Turnhout ».", "Bij een stad gebruik je à Turnhout, niet dans Turnhout."] : null,
    "T1-REV-009": /\bles filles danser\b/.test(value) ? ["« Danser » est l'infinitif. Conjugue avec elles : dansent.", "Danser is de infinitief. Bij elles hoort dansent."] : null,
    "T1-REV-010": /\bj'aime le dessiner\b/.test(value) ? ["Après aimer, utilise directement l'infinitif sans article.", "Na aimer komt rechtstreeks een infinitief, zonder lidwoord: aimer dessiner."] : null
  };
  const pair = Object.prototype.hasOwnProperty.call(hints, question.variantId) ? hints[question.variantId] : null;
  return pair ? {fr:pair[0],nl:pair[1]} : null;
}

function sentenceCorrectionHint(rawAnswer, question, detailed) {
  if (!question || question.variantScoring !== "integrative" || typeof rawAnswer !== "string") return null;
  if (!detailed) return { fr: "Relis ta phrase. Vérifie les verbes, les articles et les petits mots.", nl: "Lees je zin nog eens na. Controleer werkwoorden, lidwoorden en kleine woorden." };
  const specific = revisionGrammarHint(rawAnswer, question);
  if (specific) return specific;
  const entered = normalizeAnswer(rawAnswer, true);
  if (question.variantId === "T1-REV-003") {
    if (/\bj'aime\b/.test(entered))
      return { fr: "Qui aime ? Lucas = il. N'utilise pas « j'aime ».", nl: "Wie houdt ervan? Lucas = hij. Gebruik dus niet « j'aime »." };
    if (/\bau le (foot|football)\b/.test(entered))
      return { fr: "Attention : on dit « aimer le foot », pas « aimer au le foot ».", nl: "Let op: het is « aimer le foot », niet « aimer au le foot »." };
    if (/\bador(e|ent|es|ons|ez)\b/.test(entered))
      return { fr: "« Adorer » est plus fort que « aimer ». Traduis précisément « houdt van ».", nl: "« Adorer » is sterker dan « aimer ». Vertaal « houdt van » zo precies mogelijk." };
    if (/\bjeu vidéo\b/.test(entered) || !/\bles jeux vidéo\b/.test(entered))
      return { fr: "Vérifie l'article et le pluriel dans « les jeux vidéo ».", nl: "Controleer het lidwoord en het meervoud bij « les jeux vidéo »." };
  }
  const expected = String((question.answers || [])[0] || "");
  const modelWords = normalizeAnswer(expected, true).split(/\s+/);
  const actualWords = entered.split(/\s+/);
  if (modelWords.length !== actualWords.length)
    return { fr: "Vérifie les petits mots (articles, prépositions) et les mots manquants ou en trop.", nl: "Controleer de kleine woorden (lidwoorden, voorzetsels) en of er woorden ontbreken of te veel staan." };
  if (modelWords.some(function (word, index) { return word !== actualWords[index]; }))
    return { fr: "Regarde les accords, les conjugaisons et l'orthographe de ta phrase.", nl: "Controleer de vervoegingen, overeenkomsten en spelling in je zin." };
  return null;
}

// Specific first-error guidance for Trajet 2 negation: never give the full answer immediately.
function trajet2NegationHint(question, rawAnswer, graded) {
  if (!question || !/^T2-GRAM-/.test(question.variantId || "")) return null;
  if (graded && graded.correct) return null;
  const article = /^T2-GRAM-ART-/.test(question.variantId);
  const etre = /^T2-GRAM-ETRE-/.test(question.variantId);
  const norm = function(value) {
    return String(value == null ? "" : value).toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g," ").trim().replace(/[.!?]+$/,"");
  };
  if (question.variantScoring === "multi_gap" && graded && graded.gapResults) {
    const index = graded.gapResults.findIndex(function(gap) { return !gap.correct; });
    if (index < 0) return null;
    if (article) {
      if (index === 0) return {fr:"Vérifie l’article de la phrase affirmative.",
        nl:"Controleer het lidwoord in de bevestigende zin (eerste invulvak). Kijk welk soort lidwoord gevraagd wordt."};
      return {fr:"Vérifie l’article après la négation.",
        nl:"Controleer het tweede lidwoord: un/une/des wordt doorgaans de/d’; le/la/les blijft staan."};
    }
    if (index === 0) return {fr:"Vérifie ne ou n’ devant le verbe conjugué.",
      nl:"Controleer het eerste ontkenningswoord: vóór een klinker of stomme h schrijf je n’, anders ne."};
    return {fr:"Que veut dire la phrase : pas, plus ou jamais ?",
      nl:"Controleer het tweede ontkenningswoord: gaat het om niet (pas), niet meer (plus) of nooit (jamais)?"};
  }
  const parse = function(value) {
    return norm(value).match(/(?:^|\s)(ne\s+|n')([^\s]+)\s+(pas|plus|jamais)\b/);
  };
  const expected = (question.answers || []).map(parse).find(Boolean);
  const actual = parse(rawAnswer);
  if (!actual) {
    const typed = norm(rawAnswer);
    if (expected && new RegExp("\\b"+expected[3]+"\\b").test(typed)) {
      return {fr:"Vérifie le premier mot de la négation et sa place.",
        nl:"Je tweede ontkenningswoord lijkt juist. Controleer ne/n’ en zet het direct vóór het vervoegde werkwoord."};
    }
    return {fr:"Encadre le verbe conjugué avec les deux mots de la négation.",
      nl:"Gebruik beide ontkenningswoorden: ne/n’ vóór het vervoegde werkwoord en pas, plus of jamais erna."};
  }
  if (expected && actual[3] !== expected[3]) return {fr:"Vérifie le sens de la négation.",
    nl:"Je gebruikt een ontkenning, maar controleer de betekenis: niet, niet meer of nooit."};
  if (expected && actual[2] !== expected[2]) return {fr:"Vérifie le verbe conjugué.",
    nl:"Je hebt het juiste tweede ontkenningswoord gekozen. Controleer het werkwoord en de vervoeging."};
  if (expected && actual[1].trim() !== expected[1].trim()) return {fr:"Vérifie ne ou n’ devant le verbe.",
    nl:"Je tweede ontkenningswoord is juist. Controleer of je ne of n’ moet schrijven vóór het werkwoord."};
  if (question.variantId === "T2-GRAM-MIX-003" && /\b(?:de|du)\s+(?:coca|cola)\b/.test(norm(rawAnswer)))
    return {fr:"Après aimer, garde l’article défini, même dans une phrase négative.",
      nl:"Je ontkenning is juist. Na aimer blijft het bepaald lidwoord le/la/les staan, ook in een ontkennende zin. Gebruik hier niet de of du."};
  if (article || etre) return etre ?
    {fr:"Avec être, garde l’article de la phrase affirmative.",
      nl:"De ontkenning is juist opgebouwd. Na être blijft het lidwoord uit de bevestigende zin staan."} :
    {fr:"Vérifie l’article après la négation.",
      nl:"De ontkenning is juist opgebouwd. Controleer het lidwoord: un/une/des wordt doorgaans de/d’, maar le/la/les blijft staan."};
  return {fr:"La négation est bien construite. Vérifie le reste de la phrase.",
    nl:"De ontkenning is juist opgebouwd. Controleer de rest van je antwoord: kleine woorden, spelling en ontbrekende of overtollige woorden."};
}

function nearCorrectHint(rawAnswer, question) {
  if (question && question.variantKind === "number" && question.numberValueFormattingTolerance &&
      window.MonParcoursExerciseVariants.grade(question, rawAnswer).valueCorrect)
    return { fr: "La valeur est correcte. Vérifie les traits d’union.", nl: "De getalswaarde is juist. Controleer de koppeltekens." };
  if (!question || !question.item || question.item.type !== "vocabulary") return null;
  const french = question.exerciseKey === "vocab-nl-fr";
  const dutch = question.exerciseKey === "vocab-fr-nl";
  if (!french && !dutch) return null;
  const session = state.session;
  const roundState = session && session.assignment_round_number ? currentRoundItemState(session, question) : null;
  const attempts = Math.max(1, Number(roundState ? roundState.item.wrong_count || 1 :
    session && session.questionAttempts || 1));
  const candidate = normalizeAnswer(rawAnswer, true);

  // These are valid French words but do not practise the specific textbook word
  // explicitly requested in this exercise.
  if (french && question.item.id === "uf1-item-000151" && candidate === "la mère")
    return attempts >= 2 ?
      { fr: "Tu as écrit « mère » (moeder). Le cours demande le mot pour « mama » : maman.",
        nl: "« La mère » betekent moeder. Hier wordt het cursuswoord voor mama gevraagd: « la maman »." } :
      { fr: "« Mère » et « maman » ne sont pas le même mot dans cette liste.",
        nl: "De vraag zegt mama, niet moeder. Zoek het juiste woord uit de cursus." };
  if (french && question.item.id === "uf1-item-000156" && candidate === "le père")
    return attempts >= 2 ?
      { fr: "« Père » signifie vader. Ici on demande « papa » : le papa.",
        nl: "« Le père » betekent vader. Hier wordt het cursuswoord voor papa gevraagd: « le papa »." } :
      { fr: "Vérifie la différence entre « père » et « papa » dans ton cours.",
        nl: "Controleer het verschil tussen vader en papa in je cursus." };
  if (french && question.item.id === "uf1-item-000170" &&
      /\bjeu\s+vid[ée]o\b/i.test(candidate))
    return { fr: "Tu parles de plusieurs jeux : ajoute la marque du pluriel à « jeu ».",
      nl: "Het gaat over meerdere spelletjes: bij « jeu » ontbreekt de meervouds-s." };

  for (const answer of question.answers || []) {
    const expected = normalizeAnswer(answer, true);
    if (candidate === expected) return null;
    const source = splitAnswerArticle(expected, french);
    const typed = splitAnswerArticle(candidate, french);
    if (source.article && source.stem === typed.stem && source.article !== typed.article) {
      const model = attempts >= 2 ? " Het juiste lidwoord is « " + source.article + " »." : "";
      return { fr: "Presque ! Vérifie l’article." + (attempts >= 2 ? " L’article correct est « " + source.article + " »." : ""),
        nl: "Bijna! Het woord klopt, maar het lidwoord niet." + model };
    }
    if (french && normalizeAnswer(candidate, false) === normalizeAnswer(expected, false)) {
      return attempts >= 2 ?
        { fr: "Ce sont les accents. Écriture exacte : « " + answer + " ».",
          nl: "Alle letters kloppen; alleen de accenten verschillen. Correct gespeld: « " + answer + " »." } :
        { fr: "Presque ! Vérifie précisément les accents (é, è, ê, î…).",
          nl: "Bijna! Controleer de accenten nauwkeurig: bijvoorbeeld é en è zijn verschillend." };
    }
    if (source.article === typed.article && oneSmallSpellingDifference(typed.stem, source.stem)) {
      return attempts >= 2 ?
        { fr: "Il y a une petite faute de lettres. Compare avec « " + answer + " ».",
          nl: "Er zit een kleine letterfout in. Vergelijk jouw antwoord met « " + answer + " »." } :
        { fr: "Presque ! Vérifie une lettre dans l’orthographe.",
          nl: "Bijna! Controleer één letter in de spelling." };
    }
  }
  return null;
}

function normalizeAnswer(value, strict) {
  let normalized = String(value)
    .normalize("NFC")
    .toLocaleLowerCase("fr")
    .replace(/[’‘\u0060´]/g, "'")
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([?!.,;:])/g, "$1")
    .trim().replace(/[.!?]+$/g, "")
    .trim();
  if (!strict) normalized = normalized.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return normalized;
}

function recordAttempt(question, correct, graded) {
  const progress = state.progress;
  const now = new Date().toISOString();
  const byStableId = question.variantId && graded
    ? new Map(allCourseItems().map(function (item) { return [item.id, item._id || item.id]; })) : null;
  const gradedItems = byStableId
    ? graded.evidence.flatMap(function (entry) {
      return entry.targets.map(function (target) {
        const id = typeof target === "string" ? target : target.item_id;
        return { itemId: byStableId.get(id) || id, correct: entry.correct };
      });
    })
    : (question.itemIds || [question.itemId]).map(function (itemId) { return { itemId: itemId, correct: correct }; });
  gradedItems.forEach(function (entry) {
    const itemId = entry.itemId;
    const itemStats = progress.items[itemId] || { attempts: 0, correct: 0, wrong: 0, last: null };
    itemStats.attempts += 1;
    itemStats.correct += entry.correct ? 1 : 0;
    itemStats.wrong += entry.correct ? 0 : 1;
    itemStats.last = now;
    progress.items[itemId] = itemStats;
  });
  progress.attempted += 1;
  progress.correct += correct ? 1 : 0;
  progress.wrong += correct ? 0 : 1;
  progress.updatedAt = now;
  saveProgress();
}

function allCourseItems() {
  if (!state.data) return [];
  return state.data.trajectories.reduce(function (items, trajectory) {
    return items.concat(trajectory.items || []);
  }, []);
}

function allExerciseItems() {
  return allCourseItems().filter(isExerciseItem);
}

function loadMasteryAttempts() {
  try {
    const stored = JSON.parse(localStorage.getItem(MASTERY_ATTEMPTS_KEY));
    return Array.isArray(stored) ? stored : [];
  } catch (error) {
    return [];
  }
}

function loadVerbEvidence() {
  try {
    const rows = JSON.parse(localStorage.getItem(VERB_EVIDENCE_KEY));
    return Array.isArray(rows) ? rows : [];
  } catch (error) { return []; }
}

function currentVerbEvidence() {
  const identity = currentStudentIdentity();
  const merged = new Map();
  state.verbEvidence.server.forEach(function (row) { if (row.client_attempt_id) merged.set(String(row.client_attempt_id), row); });
  state.mastery.localAttempts.forEach(function (row) {
    if (row.identity_subject === identity.subject && row.client_attempt_id &&
        window.MonParcoursVerbMastery && window.MonParcoursVerbMastery.classification(row.item_id)) merged.set(String(row.client_attempt_id), row);
  });
  state.verbEvidence.local.forEach(function (row) {
    if (row.identity_subject === identity.subject && row.client_attempt_id) merged.set(String(row.client_attempt_id), row);
  });
  return Array.from(merged.values());
}

function appendVerbEvidence(attempt) {
  if (!window.MonParcoursVerbMastery || !window.MonParcoursVerbMastery.classification(attempt.item_id)) return;
  if (state.verbEvidence.local.some(function (row) { return row.client_attempt_id === attempt.client_attempt_id; })) return;
  state.verbEvidence.local.push({ client_attempt_id: attempt.client_attempt_id, client_session_id: attempt.client_session_id,
    identity_subject: attempt.identity_subject, item_id: attempt.item_id, item_variant: attempt.item_variant,
    exercise_key: attempt.exercise_key, mode: attempt.mode, was_correct: attempt.was_correct, created_at: attempt.created_at });
  localStorage.setItem(VERB_EVIDENCE_KEY, JSON.stringify(state.verbEvidence.local));
}

function saveMasteryAttempts() {
  localStorage.setItem(MASTERY_ATTEMPTS_KEY, JSON.stringify(state.mastery.localAttempts));
}

function invalidateMasteryRecords() {
  if (state.mastery) state.mastery.records = null;
}

function appendMasteryAttempt(attempt) {
  if (!attempt || !attempt.client_attempt_id) return;
  if (state.mastery.localAttempts.some(function (entry) { return entry.client_attempt_id === attempt.client_attempt_id; })) return;
  state.mastery.localAttempts.push({
    client_attempt_id: attempt.client_attempt_id,
    client_session_id: attempt.client_session_id,
    identity_subject: attempt.identity_subject,
    item_id: attempt.item_id,
    equivalent_item_ids: (attempt.equivalent_item_ids || []).slice(),
    item_variant: attempt.item_variant || "",
    item_type: attempt.item_type || "",
    exercise_key: attempt.exercise_key || "",
    mode: attempt.mode,
    was_correct: attempt.was_correct === true,
    created_at: attempt.created_at
  });
  saveMasteryAttempts();
  invalidateMasteryRecords();
}

function legacyMasteryRows() {
  if (!state.data) return [];
  const byLegacy = new Map();
  allCourseItems().forEach(function (item) { byLegacy.set(item._id, item); });
  const rows = [];
  Object.keys(state.progress.items || {}).forEach(function (legacyId) {
    const direct = byLegacy.get(legacyId);
    let item = direct;
    let variant = "";
    if (!item) {
      byLegacy.forEach(function (candidate, candidateId) {
        if (!item && legacyId.indexOf(candidateId + "::") === 0) {
          item = candidate;
          variant = legacyId.slice(candidateId.length + 2);
        }
      });
    }
    const stats = state.progress.items[legacyId];
    if (!item || !stats || !stats.attempts) return;
    if (item.type === "verb") return; // Legacy totals mix lexical and conjugation; never infer lexical mastery from them.
    rows.push({
      item_id: item.id,
      item_variant: variant,
      practiced_attempts: stats.attempts,
      independent_attempts: 0,
      independent_correct: 0,
      independent_session_count: 0,
      latest_independent_correct: null
    });
  });
  return rows;
}

function currentMasteryRecords() {
  if (state.mastery.records) return state.mastery.records;
  const api = window.MonParcoursMastery;
  if (!api) return new Map();
  const identity = currentStudentIdentity();
  const attempts = state.mastery.localAttempts.filter(function (attempt) {
    if (attempt.identity_subject && attempt.identity_subject !== identity.subject) return false;
    const verbType = window.MonParcoursVerbMastery && window.MonParcoursVerbMastery.classification(attempt.item_id);
    return !verbType || ["verb-nl-inf", "verb-fr-nl"].includes(attempt.exercise_key) ||
      !attempt.exercise_key && !attempt.item_variant;
  });
  state.mastery.records = api.mergeMasterySources(
    state.mastery.serverRows,
    attempts,
    state.mastery.acceptedAttemptIds,
    legacyMasteryRows()
  );
  return state.mastery.records;
}

function masterySummaryForItems(items) {
  const api = window.MonParcoursMastery;
  if (api) return api.calculateMasterySummary(items || [], currentMasteryRecords());
  const total = new Set((items || []).map(function (item) { return item && item.id; }).filter(Boolean)).size;
  return { total: total, practiced: 0, new: total, learning: 0, acquired: 0, masteryLevel: 0, masteryScoreTotal: 0, percentages: { new: total ? 100 : 0, learning: 0, acquired: 0 } };
}

function masteryStatusForQuestion(question) {
  const api = window.MonParcoursMastery;
  if (!api || !question) return "new";
  const verbGoal = verbGoalForQuestion(question);
  if (verbGoal) return window.MonParcoursVerbMastery.calculate(verbGoal, currentVerbEvidence()).status;
  const itemId = question.stableItemId || (question.stableItemIds || [])[0];
  if (question.variantId) return api.getItemMastery(itemId, currentMasteryRecords()).status;
  const record = currentMasteryRecords().get(api.keyFor(itemId, question.itemVariant || ""));
  return api.getMasteryStatus(record);
}

function masteryLevelForQuestion(question) {
  const api = window.MonParcoursMastery;
  if (!api || !question) return 0;
  const verbGoal = verbGoalForQuestion(question);
  if (verbGoal) return window.MonParcoursVerbMastery.calculate(verbGoal, currentVerbEvidence()).level;
  const itemId = question.stableItemId || (question.stableItemIds || [])[0];
  if (question.variantId) return api.getItemMastery(itemId, currentMasteryRecords()).level;
  const record = currentMasteryRecords().get(api.keyFor(itemId, question.itemVariant || ""));
  return api.getMasteryLevel(record);
}

function verbGoalForQuestion(question) {
  const api = window.MonParcoursVerbMastery;
  if (!api || !question || !question.item || question.item.type !== "verb" || !question.itemVariant) return null;
  if (question.variantId && question.variantKind !== "conjugation") return null;
  return api.goalForItem(question.item);
}

function restoreMasteryServerCache() {
  const identity = currentStudentIdentity();
  state.mastery.serverRows = [];
  state.mastery.acceptedAttemptIds = [];
  try {
    const cache = JSON.parse(localStorage.getItem(MASTERY_SERVER_CACHE_KEY));
    if (cache && cache.identity_subject === identity.subject && Array.isArray(cache.items)) state.mastery.serverRows = cache.items;
  } catch (error) {
    /* Een beschadigde cache mag de lokale trainer niet blokkeren. */
  }
  invalidateMasteryRecords();
}

function restoreVerbServerCache() {
  state.verbEvidence.server = [];
  try {
    const cache = JSON.parse(localStorage.getItem(VERB_SERVER_CACHE_KEY));
    if (cache && cache.identity_subject === currentStudentIdentity().subject && Array.isArray(cache.items)) state.verbEvidence.server = cache.items;
  } catch (error) { /* Offline fallback remains local. */ }
}

async function refreshVerbEvidenceFromServer() {
  if (state.verbEvidence.refreshing || !window.MonParcoursSupabase || !window.MonParcoursSupabase.isConfigured() || !window.StudentIdentity) return false;
  const identity = currentStudentIdentity();
  const credential = window.StudentIdentity.getSyncCredential && window.StudentIdentity.getSyncCredential();
  if (!identity.verified || !credential) return false;
  state.verbEvidence.refreshing = true;
  try {
    const rows = await window.MonParcoursSupabase.rpc("get_student_verb_evidence", { p_identity_token: credential });
    if (!Array.isArray(rows) || currentStudentIdentity().subject !== identity.subject) return false;
    state.verbEvidence.server = rows;
    localStorage.setItem(VERB_SERVER_CACHE_KEY, JSON.stringify({ identity_subject: identity.subject, items: rows }));
    if (state.view === "home") renderHome();
    else if (state.view === "unit") renderUnit();
    else if (state.view === "assignment-detail") renderAssignmentDetail(state.activeAssignmentId);
    return true;
  } catch (error) { return false; }
  finally { state.verbEvidence.refreshing = false; }
}

async function refreshMasteryFromServer() {
  if (state.mastery.refreshing || !window.MonParcoursSupabase || !window.MonParcoursSupabase.isConfigured() || !window.StudentIdentity) return false;
  const identity = currentStudentIdentity();
  const credential = window.StudentIdentity.getSyncCredential && window.StudentIdentity.getSyncCredential();
  if (!identity || !identity.verified || identity.provider === "local" || !credential) return false;
  state.mastery.refreshing = true;
  try {
    const pendingIds = state.mastery.localAttempts.filter(function (attempt) {
      return attempt.identity_subject === identity.subject;
    }).map(function (attempt) { return attempt.client_attempt_id; }).filter(Boolean).slice(-5000);
    const result = await window.MonParcoursSupabase.rpc("get_student_mastery", {
      p_identity_token: credential,
      p_pending_attempt_ids: pendingIds
    });
    const rows = result && Array.isArray(result.items) ? result.items : [];
    const accepted = result && Array.isArray(result.accepted_pending_attempt_ids) ? result.accepted_pending_attempt_ids.map(String) : [];
    state.mastery.serverRows = rows;
    state.mastery.acceptedAttemptIds = accepted;
    if (accepted.length) {
      const acceptedSet = new Set(accepted);
      state.mastery.localAttempts = state.mastery.localAttempts.filter(function (attempt) {
        return attempt.identity_subject !== identity.subject || !acceptedSet.has(String(attempt.client_attempt_id));
      });
      saveMasteryAttempts();
      state.mastery.acceptedAttemptIds = [];
    }
    localStorage.setItem(MASTERY_SERVER_CACHE_KEY, JSON.stringify({ identity_subject: identity.subject, items: rows, updated_at: new Date().toISOString() }));
    invalidateMasteryRecords();
    if (state.view === "home") renderHome();
    else if (state.view === "unit") renderUnit();
    else if (state.view === "assignment-detail") renderAssignmentDetail(state.activeAssignmentId);
    return true;
  } catch (error) {
    return false;
  } finally {
    state.mastery.refreshing = false;
  }
}

function trajectoryStats(index) {
  const trajectory = state.data.trajectories[index];
  const ids = (trajectory.items || []).filter(isExerciseItem).map(function (item) { return item._id; });
  return statsForIds(ids, ids.length);
}

function categoryStats(trajectoryIndex, category) {
  const items = (state.data.trajectories[trajectoryIndex].items || []).filter(function (item) { return item.top_category === category; });
  return statsForIds(items.map(function (item) { return item._id; }), items.length);
}

function statsForIds(ids, total) {
  let practiced = 0;
  let correct = 0;
  let attempted = 0;
  ids.forEach(function (id) {
    const stats = state.progress.items[id];
    if (!stats) return;
    practiced += 1;
    correct += stats.correct;
    attempted += stats.attempts;
  });
  return {
    practiced: practiced,
    accuracy: attempted ? Math.round((correct / attempted) * 100) : 0,
    coverage: total ? Math.round((practiced / total) * 100) : 0
  };
}

function getDifficultItems(type) {
  const all = state.data ? state.data.trajectories.reduce(function (items, trajectory) {
    return items.concat(trajectory.items || []);
  }, []) : [];
  return all.filter(function (item) {
    const stats = state.progress.items[item._id];
    return item.type === type && stats && stats.wrong > 0 && stats.wrong >= stats.correct;
  }).sort(function (a, b) {
    return state.progress.items[b._id].wrong - state.progress.items[a._id].wrong;
  });
}

function itemsForUnit(trajectory, unit) {
  return (trajectory.items || []).filter(function (item) {
    return item.top_category === unit.top_category && item.lesson === unit.title;
  });
}

function itemsForScope(trajectory, unit, scope) {
  return itemsForUnit(trajectory, unit).filter(function (item) {
    if (scope.block && item.block !== scope.block) return false;
    if (scope.subsection && item.subsection !== scope.subsection) return false;
    if (scope.category && item.category !== scope.category) return false;
    if (scope.itemId && item.id !== scope.itemId) return false;
    return true;
  });
}

function exerciseItemsForScope(trajectory, unit, scope) {
  return itemsForScope(trajectory, unit, scope).filter(isExerciseItem);
}

function exerciseKeysForItems(items) {
  const available = [];
  Object.keys(TYPE_EXERCISES).forEach(function (type) {
    if (!items.some(function (item) { return item.type === type; })) return;
    TYPE_EXERCISES[type].forEach(function (key) {
      // Trajet 2 evaluates reading and understanding 0–20; spelling is only extra practice.
      if (key === "number-recognition" && !items.some(function (item) {
        return item.type === "number" && item._trajectoryIndex === 1 && !item.dynamic_range;
      })) return;
      if (key === "verb-rule-recognition" && !items.some(function (item) {
        const classification = window.MonParcoursVerbMastery && window.MonParcoursVerbMastery.classification(item.id);
        return classification && classification.ruleId === "present_er";
      })) return;
      available.push(key);
    });
  });
  return available;
}

function isExerciseItem(item) {
  return !/Kiosque|alphabet/i.test((item.top_category || "") + " " + (item.lesson || "")) &&
    (Object.prototype.hasOwnProperty.call(TYPE_EXERCISES, item.type) ||
    item.type === "sound_rule" && (
      item._trajectoryIndex === 5 && item.top_category === "Comment écrire ?" ||
      item._trajectoryIndex === 1 && item.category === "graphie du son [e]"
    ));
}

function currentTrajectory() {
  return state.data.trajectories[state.trajectoryIndex];
}

function currentUnit() {
  return currentTrajectory().units.find(function (unit) { return unit.order === state.selectedUnitOrder; });
}

function breadcrumbHtml(items) {
  return '<nav class="breadcrumbs" aria-label="Fil d’Ariane / Kruimelpad">' + items.map(function (item) {
    return '<button type="button" data-action="' + item.action + '">' + (item.labelFr ? uiText(item.labelFr, item.label) : escapeHtml(item.label)) + '</button><span>/</span>';
  }).join("") + '<strong>' + (currentUnit() ? escapeHtml(currentUnit().title) : uiText("Aperçu", "Overzicht")) + '</strong></nav>';
}

function modeLabel(mode) {
  return mode === "learn" ? "Leren" : mode === "practice" ? "Oefenen" : "Test jezelf";
}

function modeLabelFr(mode) {
  return mode === "learn" ? "Apprendre" : mode === "practice" ? "S'entraîner" : "Se tester";
}

function instructionFrench(instruction) {
  const value = String(instruction || "");
  const grammarInstructions = {
    "Welk lidwoord gebruik je?": "Quel article utilise-t-on ?",
    "Welke werkwoordvorm gebruik je?": "Quelle forme du verbe utilise-t-on ?",
    "Kies de infinitief na aimer, adorer of détester": "Choisis l'infinitif après aimer, adorer ou détester",
    "Vul het bepaald lidwoord na aimer, adorer of détester in": "Complète avec l'article défini après aimer, adorer ou détester",
    "Vul het onbepaald lidwoord in": "Complète avec l'article indéfini",
    "Vul het bepaald lidwoord in": "Complète avec l'article défini",
    "Vul de uitdrukking aan": "Complète l'expression",
    "Vul de plaatsuitdrukking aan": "Complète l'expression de lieu",
    "Zet het woord in het meervoud": "Mets le mot au pluriel",
    "Vervoeg het werkwoord in le futur proche": "Conjugue le verbe au futur proche",
    "Vervoeg het werkwoord in le passé récent": "Conjugue le verbe au passé récent",
    "Vervoeg in le passé composé": "Conjugue au passé composé",
    "Vul het juiste bezittelijk voornaamwoord in": "Complète avec l'adjectif possessif correct",
    "Vul het juiste hulpwerkwoord in": "Complète avec l'auxiliaire correct",
    "Vul het participe passé in": "Complète avec le participe passé",
    "Verbeter de zin volgens de grammaticale regel": "Corrige la phrase selon la règle grammaticale",
    "Kies lidwoorden volgens de context en de infinitief uit de opties": "Choisis les articles selon le contexte et l'infinitif parmi les options",
    "Gebruik onbepaald bij introductie, bepaald bij herhaling of na aimer": "Utilise l'indéfini à la première mention, le défini à la reprise ou après aimer",
    "Maak de zin ontkennend met ne ... pas": "Mets la phrase à la forme négative avec ne ... pas",
    "Maak de zin ontkennend met ne ... jamais": "Mets la phrase à la forme négative avec ne ... jamais",
    "Maak de zin ontkennend met ne ... plus": "Mets la phrase à la forme négative avec ne ... plus",
    "Let op het lidwoord na de ontkenning": "Fais attention à l'article après la négation",
    "Kies de ontkenning die bij de betekenis past": "Choisis la négation qui correspond au sens",
    "Vorm het juiste lidwoord met à of de": "Forme l'article correct avec à ou de",
    "Gebruik het bezittelijk voornaamwoord van de aangeduide persoon": "Utilise l'adjectif possessif de la personne indiquée",
    "Kies de juiste schrijfwijze": "Choisis la bonne orthographe",
    "Schrijf een volledige vraag": "Écris une question complète",
    "Schrijf de volledige vraag in de gevraagde vorm": "Écris la question complète dans la forme demandée"
  };
  if (value === "Schrijf het ontbrekende Franse deel of de volledige antwoordzin. Kies de ontkenning volgens de betekenis.")
    return "Écris la partie manquante ou la réponse complète. Choisis la négation selon le sens.";
  if (value === "Vul de juiste ontkenning in op basis van de betekenis")
    return "Complète avec la négation qui correspond au sens.";
  if (value.startsWith("Schrijf de volledige antwoordzin of alleen het ontbrekende deel. Gebruik "))
    return value.replace("Schrijf de volledige antwoordzin of alleen het ontbrekende deel. Gebruik ", "Écris la réponse complète ou la partie manquante. Utilise ");
  if (value.startsWith("Vul de twee ontbrekende ontkenningswoorden in: "))
    return value.replace("Vul de twee ontbrekende ontkenningswoorden in: ", "Complète avec les deux mots de la négation : ");
  if (value.startsWith("Vul beide lidwoorden in: vóór en na de ontkenning."))
    return "Complète les deux articles : avant et après la négation. Utilise un article " +
      (value.includes("een onbepaald") ? "indéfini" : "défini") + " dans la phrase affirmative.";
  if (value === "Maak de volledige zin ontkennend met ne ... pas. Let op het lidwoord.")
    return "Mets toute la phrase à la forme négative avec ne ... pas. Fais attention à l’article.";
  if (value === "Maak de volledige zin ontkennend met ne ... pas. Let op de klinker na de.")
    return "Mets toute la phrase à la forme négative avec ne ... pas. Fais attention à la voyelle après de.";
  if (grammarInstructions[value]) return grammarInstructions[value];
  if (value.indexOf("Kies de grammaticale vorm") === 0) return value.replace("Kies de grammaticale vorm", "Choisis la forme grammaticale");
  if (value === "Vul de zin aan") return "Complète la phrase";
  if (value === "Vertaal naar het Frans") return "Traduis en français";
  if (value === "Vertaal naar het Nederlands") return "Traduis en néerlandais";
  if (value === "Geef de Franse infinitief") return "Donne l'infinitif français";
  if (value === "Schrijf de volledige Franse zin") return "Écris la phrase française complète";
  if (value === "Schrijf het getal in het Frans") return "Écris le nombre en français";
  if (value === "Schrijf het cijfer") return "Écris le nombre en chiffres";
  if (value === "Vertaal en vervoeg de volledige zin") return "Traduis et conjugue la phrase complète";
  if (value === "Vervoeg het werkwoord") return "Conjugue le verbe";
  if (value === "Geef de uitgang van de regel") return "Donne la terminaison de la règle";
  if (value.indexOf("Vul de regel aan") === 0) return value.replace("Vul de regel aan", "Complète la règle");
  return value;
}

function insertAccent(accent) {
  const input = activeAnswerInput && activeAnswerInput.isConnected && !activeAnswerInput.disabled
    ? activeAnswerInput : document.querySelector("#answer-input");
  if (!input || typeof input.setSelectionRange !== "function") return;
  const start = input.selectionStart;
  const end = input.selectionEnd;
  input.value = input.value.slice(0, start) + accent + input.value.slice(end);
  input.setSelectionRange(start + accent.length, start + accent.length);
  input.focus();
}

function focusAnswer() {
  const input = document.querySelector("#answer-input");
  if (input) input.focus();
}

function focusApp() {
  app.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function shuffle(values) {
  const copy = values.slice();
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    const current = copy[index];
    copy[index] = copy[swap];
    copy[swap] = current;
  }
  return copy;
}

function unique(values) {
  return Array.from(new Set(values.filter(Boolean)));
}

function defaultProgress() {
  return {
    version: 1,
    attempted: 0,
    correct: 0,
    wrong: 0,
    items: {},
    settings: { strictAccents: true, sessionSize: 20 },
    lastSession: null,
    lastCompleted: null,
    updatedAt: null
  };
}

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Object.assign(defaultProgress(), saved || {}, {
      items: (saved && saved.items) || {},
      settings: Object.assign({ sessionSize: 20 }, saved && saved.settings, { strictAccents: true })
    });
  } catch (error) {
    return defaultProgress();
  }
}

function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
}

function escapeHtml(value) {
  return String(value == null ? "" : value).replace(/[&<>'"]/g, function (character) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[character];
  });
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/\n/g, " ");
}

function uiText(french, dutch, extraClass) {
  return '<span class="ui-bilingual' + (extraClass ? " " + escapeAttr(extraClass) : "") + '"><span class="ui-fr" lang="fr">' + escapeHtml(french) + '</span><span class="ui-nl" lang="nl">' + escapeHtml(dutch) + '</span></span>';
}

function uiHtml(frenchHtml, dutchHtml) {
  return '<span class="ui-bilingual ui-block"><span class="ui-fr" lang="fr">' + frenchHtml + '</span><span class="ui-nl" lang="nl">' + dutchHtml + '</span></span>';
}

function setUiMessage(element, french, dutch) {
  if (element) element.innerHTML = '<span class="ui-message">' + uiText(french, dutch, "ui-block") + '</span>';
}

initializeIdentity();
loadCourse();

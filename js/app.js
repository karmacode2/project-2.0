const splash = document.getElementById("splash-screen");
const app = document.getElementById("app");
const navButtons = document.querySelectorAll(".nav-btn");
const views = document.querySelectorAll(".view");

window.addEventListener("DOMContentLoaded", async () => {
  setTimeout(() => {
    splash.classList.add("fade-out");
    app.classList.remove("hidden");
  }, 1200);
  await initDefaultPin("5885");
  renderVault();
  renderEvents();
});

navButtons.forEach((b) => {
  b.addEventListener("click", () => {
    navButtons.forEach((x) => x.classList.remove("active"));
    views.forEach((v) => v.classList.remove("active"));
    b.classList.add("active");
    document.getElementById(b.dataset.target).classList.add("active");
  });
});

// 420 Flares
const flareForm = document.getElementById("flare-form");
const flaresList = document.getElementById("flares-list");
const savedFlares = JSON.parse(localStorage.getItem("cob_flares") || "[]");

function renderFlares() {
  if (!savedFlares.length) {
    flaresList.innerHTML = '<div class="card muted">No active 420 flares right now.</div>';
    return;
  }
  flaresList.innerHTML = savedFlares
    .map(
      (f) =>
        '<div class="card"><div class="card-head"><strong>420 · ' +
        f.sender +
        '</strong><span class="pill-gold">' +
        (f.priority === "urgent" ? "URGENT 🔥" : "CHILL") +
        "</span></div><p>📍 " +
        f.spot +
        " · ⏰ " +
        f.time +
        "</p>" +
        (f.note ? '<p class="muted" style="margin-top:4px">💬 ' + f.note + "</p>" : "") +
        "</div>"
    )
    .join("");
}

flareForm.addEventListener("submit", (e) => {
  e.preventDefault();
  savedFlares.unshift({
    id: "flr_" + Date.now(),
    sender: "Owner (You)",
    spot: document.getElementById("flare-spot").value.trim(),
    time: document.getElementById("flare-time").value.trim(),
    note: document.getElementById("flare-note").value.trim(),
    priority: document.getElementById("flare-priority").value
  });
  localStorage.setItem("cob_flares", JSON.stringify(savedFlares));
  flareForm.reset();
  renderFlares();
});

renderFlares();

// QR Invite
const qrModal = document.getElementById("qr-modal");
const btnInvite = document.getElementById("btn-invite");
const btnCloseQr = document.getElementById("btn-close-qr");
const btnNewInvite = document.getElementById("btn-new-invite");
const qrWrap = document.getElementById("qr-canvas-wrap");
const qrLinkText = document.getElementById("qr-link-text");

function generateInviteToken() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let token = "";
  for (let i = 0; i < 6; i++) token += chars[Math.floor(Math.random() * chars.length)];
  const url = window.location.origin + window.location.pathname + "?invite=" + token;
  qrWrap.innerHTML = "";
  if (typeof QRCode !== "undefined") {
    new QRCode(qrWrap, { text: url, width: 176, height: 176 });
  } else {
    qrWrap.innerHTML = '<span style="color:#09090b;font-weight:700">Token: ' + token + "</span>";
  }
  qrLinkText.textContent = url;
}

btnInvite.addEventListener("click", () => {
  qrModal.classList.remove("hidden");
  generateInviteToken();
});

btnNewInvite.addEventListener("click", generateInviteToken);
btnCloseQr.addEventListener("click", () => qrModal.classList.add("hidden"));

// Gang Upcoming Events
const EVENTS_KEY = "cob_gang_events";
const rawEvents = localStorage.getItem(EVENTS_KEY);
let gangEvents = rawEvents ? JSON.parse(rawEvents) : [];

function saveEvents() {
  localStorage.setItem(EVENTS_KEY, JSON.stringify(gangEvents));
  renderEvents();
}

function renderEvents() {
  const listEl = document.getElementById("events-list");
  if (!gangEvents.length) {
    listEl.innerHTML = '<div class="card muted">No upcoming gang events posted yet.</div>';
    return;
  }
  listEl.innerHTML = gangEvents
    .map(
      (ev, idx) =>
        '<div class="card"><div class="card-head"><strong>' +
        ev.title +
        '</strong><span class="pill-gold">' +
        ev.date +
        "</span></div><p>📍 " +
        ev.spot +
        ' · <span class="muted">By ' +
        ev.host +
        '</span></p><div class="event-foot"><button class="rsvp-btn" data-idx="' +
        idx +
        '">🙌 I\'m In (' +
        ev.going +
        ')</button><button class="del-tx" data-del="' +
        idx +
        '">×</button></div></div>'
    )
    .join("");
}

document.getElementById("event-form").addEventListener("submit", (e) => {
  e.preventDefault();
  gangEvents.unshift({
    title: document.getElementById("event-title").value.trim(),
    date: document.getElementById("event-date").value.trim(),
    spot: document.getElementById("event-spot").value.trim(),
    host: document.getElementById("event-host").value.trim(),
    going: 1
  });
  e.target.reset();
  saveEvents();
});

document.getElementById("events-list").addEventListener("click", (e) => {
  const rsvp = e.target.closest(".rsvp-btn");
  if (rsvp) {
    const idx = Number(rsvp.dataset.idx);
    if (gangEvents[idx]) {
      gangEvents[idx].going += 1;
      saveEvents();
    }
    return;
  }
  const del = e.target.closest(".del-tx");
  if (del) {
    const idx = Number(del.dataset.del);
    gangEvents.splice(idx, 1);
    saveEvents();
  }
});

// Vault PIN (5885) + Local Runway Engine
const PIN_HASH_KEY = "cob_vault_pin_hash";
const VAULT_KEY = "cob_vault_data";
const pinInput = document.getElementById("vault-pin-input");
const btnUnlock = document.getElementById("btn-unlock-vault");
const btnLock = document.getElementById("btn-lock-vault");
const vaultGate = document.getElementById("vault-gate");
const vaultContent = document.getElementById("vault-content");
const vaultHint = document.getElementById("vault-hint");
const rawVault = localStorage.getItem(VAULT_KEY);
let vaultState = rawVault ? JSON.parse(rawVault) : { stash: 0, burn: 0, tx: [] };

async function hashPin(pin) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pin));
  return Array.from(new Uint8Array(d))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function initDefaultPin(p) {
  if (!localStorage.getItem(PIN_HASH_KEY)) {
    localStorage.setItem(PIN_HASH_KEY, await hashPin(p));
  }
}

btnUnlock.addEventListener("click", async () => {
  const pin = pinInput.value.trim();
  if (pin.length < 4) {
    vaultHint.textContent = "Enter at least 4 digits.";
    return;
  }
  if ((await hashPin(pin)) === localStorage.getItem(PIN_HASH_KEY)) {
    pinInput.value = "";
    vaultHint.textContent = "";
    vaultGate.classList.add("hidden");
    vaultContent.classList.remove("hidden");
    renderVault();
  } else {
    vaultHint.textContent = "Wrong PIN. Try again.";
  }
});

btnLock.addEventListener("click", () => {
  vaultContent.classList.add("hidden");
  vaultGate.classList.remove("hidden");
});

function saveVault() {
  localStorage.setItem(VAULT_KEY, JSON.stringify(vaultState));
  renderVault();
}

function renderVault() {
  const heroCard = document.getElementById("vault-hero-card");
  const badgeEl = document.getElementById("runway-badge");
  const daysEl = document.getElementById("runway-days");
  const subEl = document.getElementById("runway-sub");
  const balEl = document.getElementById("vault-balance-tag");
  const txList = document.getElementById("vault-tx-list");
  balEl.textContent = "KES " + vaultState.stash.toLocaleString();
  heroCard.classList.remove("runway-low");
  badgeEl.textContent = "LOCAL RUNWAY";
  if (vaultState.burn > 0) {
    const days = Math.floor(vaultState.stash / vaultState.burn);
    daysEl.textContent = days + " DAYS";
    subEl.textContent =
      "KES " + vaultState.stash.toLocaleString() + " stash ÷ KES " + vaultState.burn.toLocaleString() + "/day";
    if (days < 5) {
      heroCard.classList.add("runway-low");
      badgeEl.textContent = "LOW RUNWAY ⚠️";
    }
  } else {
    daysEl.textContent = "-- DAYS";
    subEl.textContent = "Set stash & daily burn below";
  }
  txList.innerHTML = vaultState.tx
    .slice(0, 12)
    .map(
      (t, idx) =>
        '<div class="tx-row"><span>' +
        t.label +
        '</span><div class="tx-right"><span class="' +
        (t.type === "add" ? "tx-add" : "tx-spend") +
        '">' +
        (t.type === "add" ? "+" : "-") +
        "KES " +
        t.amount.toLocaleString() +
        '</span><button class="del-tx" data-idx="' +
        idx +
        '">×</button></div></div>'
    )
    .join("");
}

document.getElementById("vault-tx-list").addEventListener("click", (e) => {
  const btn = e.target.closest(".del-tx");
  if (!btn) return;
  const idx = Number(btn.dataset.idx);
  const item = vaultState.tx[idx];
  if (!item) return;
  vaultState.stash = item.type === "add" ? Math.max(0, vaultState.stash - item.amount) : vaultState.stash + item.amount;
  vaultState.tx.splice(idx, 1);
  saveVault();
});

document.getElementById("vault-setup-form").addEventListener("submit", (e) => {
  e.preventDefault();
  vaultState.stash = Math.max(0, Number(document.getElementById("vault-stash").value));
  vaultState.burn = Math.max(0, Number(document.getElementById("vault-burn").value));
  e.target.reset();
  saveVault();
});

document.getElementById("vault-tx-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const label = document.getElementById("tx-label").value.trim();
  const amount = Math.max(0, Number(document.getElementById("tx-amount").value));
  const type = document.getElementById("tx-type").value;
  if (!amount) return;
  vaultState.stash = type === "add" ? vaultState.stash + amount : Math.max(0, vaultState.stash - amount);
  vaultState.tx.unshift({ label, amount, type, at: Date.now() });
  e.target.reset();
  saveVault();
});

document.getElementById("vault-pin-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const nextPin = document.getElementById("new-pin-input").value.trim();
  const msg = document.getElementById("pin-save-msg");
  if (!/^\d{4,6}$/.test(nextPin)) {
    msg.textContent = "Use 4 to 6 numbers only.";
    return;
  }
  localStorage.setItem(PIN_HASH_KEY, await hashPin(nextPin));
  e.target.reset();
  msg.textContent = "New PIN saved! Next unlock uses your custom PIN.";
});

document.getElementById("btn-reset-vault").addEventListener("click", () => {
  vaultState = { stash: 0, burn: 0, tx: [] };
  saveVault();
});
if ("serviceWorker" in navigator) { window.addEventListener("load", () => { navigator.serviceWorker.register("./sw.js").catch(() => {}); }); }

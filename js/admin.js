import { services, studio } from "./config.js";
import {
  defaultAgendaFilter,
  listSlots,
  normalizeBookingRow,
  normalizeDate,
  normalizeStatus,
  reviewManualBooking,
  serviceById,
} from "./booking.js";

const demo = [
  {
    id: "demo-1",
    date: "2026-12-08",
    time: "10:00",
    minutes: 150,
    professional: "talita",
    client: "Cliente exemplo",
    phone: "",
    service: "Banho de Gel",
    serviceId: "banho-de-gel",
    payment: "aguardando",
    note: "Registro fictício para ver a tela.",
    by: "Laura",
    status: "agendado",
  },
  {
    id: "demo-2",
    date: "2026-12-08",
    time: "15:00",
    minutes: 40,
    professional: "steffane",
    client: "Visita demonstração",
    phone: "",
    service: "Design Personalizado",
    serviceId: "design",
    payment: "pago",
    note: "Não é uma cliente do studio.",
    by: "Steffane",
    status: "agendado",
  },
];

let rows = demo.map((row) => normalizeBookingRow(row));
let live = false;
let session = null;
let inlineEditId = "";

const $ = (id) => document.getElementById(id);

function statusLabel(value) {
  return { agendado: "Agendado", realizado: "Realizado", cancelado: "Cancelado" }[normalizeStatus(value)] || value;
}

function showAgendaNotice(text) {
  const box = $("agenda-aviso");
  if (!box) return;
  if (!text) {
    box.hidden = true;
    box.textContent = "";
    return;
  }
  box.hidden = false;
  box.textContent = text;
}

function applyRows(list) {
  rows = (list || []).map((row) => normalizeBookingRow(row));
}

function cellInput(row, key, placeholder, type = "text") {
  const td = document.createElement("td");
  const input = document.createElement("input");
  input.className = "admin-input";
  input.type = type;
  input.placeholder = placeholder;
  input.value = row[key] || "";
  input.setAttribute("data-field", key);
  td.append(input);
  return td;
}

function cellText(value) {
  const td = document.createElement("td");
  td.textContent = value || "—";
  return td;
}

function readInline(row, tr) {
  const next = { ...row };
  tr.querySelectorAll("[data-field]").forEach((input) => {
    const key = input.getAttribute("data-field");
    next[key] = input.value.trim();
  });
  const pay = tr.querySelector("select[data-field='payment']") || tr.querySelector("select");
  if (pay) next.payment = pay.value;
  next.date = normalizeDate(next.date);
  return next;
}

function paymentSelect(row) {
  const pay = document.createElement("td");
  const paySelect = document.createElement("select");
  paySelect.className = "admin-input";
  paySelect.setAttribute("data-field", "payment");
  for (const [value, label] of [
    ["aguardando", "Aguardando sinal"],
    ["sinal", "Sinal pago"],
    ["pago", "Pago"],
    ["pendente", "Pendente"],
  ]) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    if (row.payment === value) option.selected = true;
    paySelect.append(option);
  }
  pay.append(paySelect);
  return pay;
}

async function saveInline(row, tr) {
  if (inlineEditId !== row.id) {
    showAgendaNotice("Toque em Alteração antes de salvar.");
    return;
  }
  const next = readInline(row, tr);
  showAgendaNotice("");
  if (live && studio.scriptUrl) {
    const response = await fetch(studio.scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "admin",
        code: $("senha").value,
        op: "edit",
        booking: { ...next, id: row.id, override: true },
      }),
    });
    const data = await response.json();
    if (!data.ok) {
      showAgendaNotice(data.error || "Não foi possível salvar a alteração.");
      return;
    }
    applyRows(data.rows);
  } else {
    rows = rows.map((item) => (item.id === row.id ? normalizeBookingRow({ ...next, by: session?.name || next.by }) : item));
  }
  inlineEditId = "";
  render();
}

function agendaFromRows() {
  return {
    blocks: rows
      .filter((row) => normalizeStatus(row.status) !== "cancelado")
      .map((row) => ({
        date: normalizeDate(row.date),
        start: row.time,
        minutes: row.minutes,
        scope: row.professional,
      })),
  };
}

function actionButton(label, className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

function render() {
  const pro = $("filtro-pro").value;
  const day = $("filtro-dia").value;
  const body = $("linhas");
  body.replaceChildren();
  const visible = rows.filter((row) => {
    const date = normalizeDate(row.date);
    return (pro === "todas" || row.professional === pro) && (!day || date === day);
  });
  if (!visible.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 10;
    td.textContent = "Nenhum horário marcado nesse filtro.";
    tr.append(td);
    body.append(tr);
  }
  for (const row of visible) {
    const tr = document.createElement("tr");
    const status = normalizeStatus(row.status);
    const editing = inlineEditId === row.id;
    tr.classList.add(`is-${status}`);
    if (editing) tr.classList.add("is-editing");
    const date = normalizeDate(row.date);
    if (editing) {
      tr.append(cellInput(row, "date", "", "date"));
      const timeCell = cellInput({ ...row, time: row.time || "" }, "time", "", "time");
      timeCell.querySelector("input").value = row.time || "";
      tr.append(timeCell);
    } else {
      tr.append(cellText(date ? date.split("-").reverse().join("/") : ""));
      tr.append(cellText(row.time));
    }
    tr.append(cellText(row.professional === "talita" ? "Talita" : row.professional === "steffane" ? "Steffane" : row.professional));
    if (editing) {
      tr.append(cellInput(row, "client", "Nome"));
      tr.append(cellInput(row, "phone", "Contato", "tel"));
      tr.append(cellInput(row, "service", "Procedimento"));
      tr.append(paymentSelect(row));
      tr.append(cellInput(row, "note", "Observação"));
    } else {
      tr.append(cellText(row.client));
      tr.append(cellText(row.phone));
      tr.append(cellText(row.service));
      tr.append(cellText(payLabel(row.payment)));
      tr.append(cellText(row.note));
    }
    const statusCell = document.createElement("td");
    const pill = document.createElement("span");
    pill.className = `status-pill status-${status}`;
    pill.textContent = statusLabel(status);
    statusCell.append(pill);
    tr.append(statusCell);
    const actions = document.createElement("td");
    actions.className = "admin-actions";
    actions.append(
      actionButton("Alteração", "btn btn-ghost", () => {
        inlineEditId = row.id;
        showAgendaNotice("");
        showTab("agenda");
        render();
      }),
    );
    actions.append(actionButton("Salvar", "btn btn-ghost", () => saveInline(row, tr)));
    if (status !== "realizado") {
      actions.append(actionButton("Procedimento realizado", "btn btn-ghost", () => updateRow(row.id, "done")));
    }
    if (status !== "cancelado") {
      actions.append(actionButton("Procedimento cancelado", "btn btn-ghost", () => updateRow(row.id, "cancel")));
    }
    if (status === "cancelado" || status === "realizado") {
      actions.append(actionButton("Reabrir horário", "btn btn-ghost", () => updateRow(row.id, "reopen")));
    }
    tr.append(actions);
    body.append(tr);
  }
  renderFree(day, pro);
}

function payLabel(value) {
  return { pago: "Pago", sinal: "Sinal pago", aguardando: "Aguardando sinal", pendente: "Pendente" }[value] || value;
}

function renderFree(day, pro) {
  const box = $("livres");
  box.replaceChildren();
  if (!day) return;
  const people = pro === "todas" ? ["talita", "steffane"] : [pro];
  for (const id of people) {
    const sample = services.find((service) => service.professionalId === id && service.bookable !== false && service.durationMinutes);
    const result = listSlots({
      date: day,
      service: sample,
      agenda: agendaFromRows(),
      today: "2026-12-01",
      nowMinutes: 0,
    });
    const title = document.createElement("p");
    title.textContent = id === "talita" ? "Talita" : "Steffane";
    const line = document.createElement("p");
    if (result.kind !== "open") {
      line.textContent = result.kind === "off" ? "Não atende neste dia." : "Sem horários.";
    } else {
      const free = result.slots.filter((slot) => slot.status === "available").map((slot) => slot.time);
      line.textContent = free.length ? free.join(" · ") : "Nenhum horário livre para a duração de referência.";
    }
    box.append(title, line);
  }
}

function showTab(which) {
  $("painel-agenda").hidden = which !== "agenda";
  $("form-nova").hidden = which !== "nova";
  $("aba-agenda").className = which === "agenda" ? "btn btn-primary" : "btn btn-ghost";
  $("aba-nova").className = which === "nova" ? "btn btn-primary" : "btn btn-ghost";
}

function selectedManualService() {
  return serviceById($("m-servico").value);
}

function refreshProfessionalHint() {
  const service = selectedManualService();
  $("m-pro").textContent = service ? `Profissional: ${service.professionalId === "talita" ? "Talita" : "Steffane"}` : "";
  if (service && document.activeElement !== $("m-procedimento")) $("m-procedimento").value = service.name;
}

async function updateRow(id, action) {
  showAgendaNotice("");
  if (live && studio.scriptUrl) {
    const response = await fetch(studio.scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "admin", code: $("senha").value, op: action, id }),
    });
    const data = await response.json();
    if (!data.ok) {
      showAgendaNotice(data.error === "codigo" ? "O código não conferiu." : data.error || "Não foi possível atualizar.");
      return;
    }
    applyRows(data.rows);
  } else if (action === "cancel") {
    rows = rows.map((row) => (row.id === id ? { ...row, status: "cancelado", by: session.name } : row));
  } else if (action === "done") {
    rows = rows.map((row) => (row.id === id ? { ...row, status: "realizado", by: session.name } : row));
  } else if (action === "reopen") {
    rows = rows.map((row) => (row.id === id ? { ...row, status: "agendado", by: session.name } : row));
  } else if (action === "paid") {
    rows = rows.map((row) => (row.id === id ? { ...row, payment: "pago", by: session.name } : row));
  }
  if (inlineEditId === id && action !== "edit") inlineEditId = "";
  render();
}

async function saveManual(event) {
  event.preventDefault();
  const service = selectedManualService();
  const draft = {
    date: $("m-data").value,
    time: $("m-hora").value,
    minutes: service?.durationMinutes || 0,
    professionalId: service?.professionalId,
    agenda: agendaFromRows(),
    override: $("m-override").checked,
  };
  // A aba Nova marcação sempre cria um horário novo. Edição é na própria linha.
  const review = reviewManualBooking(draft);
  const warning = $("m-aviso");
  if (!review.ok) {
    warning.hidden = false;
    warning.textContent = `Este horário foge da regra (${review.problems.join(", ")}). Marque a caixa para encaixar mesmo assim.`;
    $("m-override-label").hidden = false;
    return;
  }
  warning.hidden = review.problems.length === 0;
  if (review.problems.length) {
    warning.textContent = `Encaixe fora da regra (${review.problems.join(", ")}), registrado por ${session.name}.`;
  }
  const payload = {
    date: draft.date,
    time: draft.time,
    minutes: draft.minutes,
    professional: service.professionalId,
    client: $("m-cliente").value.trim() || "Cliente sem nome",
    phone: $("m-telefone").value.trim(),
    service: $("m-procedimento").value.trim() || service.name,
    serviceId: service.id,
    payment: $("m-pagamento").value,
    note: $("m-nota").value.trim(),
    by: session.name,
    status: "agendado",
    override: draft.override,
  };
  if (live && studio.scriptUrl) {
    const response = await fetch(studio.scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "admin", code: $("senha").value, op: "book", booking: payload }),
    });
    const data = await response.json();
    if (!data.ok) {
      warning.hidden = false;
      warning.textContent = data.error || "Não foi possível gravar.";
      return;
    }
    applyRows(data.rows);
  } else {
    rows.push(normalizeBookingRow({ ...payload, id: `demo-${Date.now()}` }));
  }
  $("m-salvar").textContent = "Bloquear horário";
  $("m-override").checked = false;
  $("m-override-label").hidden = true;
  $("filtro-dia").value = payload.date;
  showTab("agenda");
  render();
}

function fillServices() {
  const select = $("m-servico");
  for (const service of services.filter((item) => item.bookable !== false)) {
    const option = document.createElement("option");
    option.value = service.id;
    option.textContent = service.name;
    select.append(option);
  }
  refreshProfessionalHint();
}

function openPanel(person) {
  session = person;
  $("quem-entrou").textContent = `${person.name} entrou. Dá para ver as duas agendas.`;
  $("filtro-pro").value = defaultAgendaFilter(person.role);
  $("demo-note").hidden = live;
  $("painel").hidden = false;
  $("login-form").hidden = true;
  render();
}

async function enter(event) {
  event.preventDefault();
  $("login-error").hidden = true;
  if (!studio.scriptUrl) {
    live = false;
    const choice = $("demo-papel")?.value || "okaasan";
    const people = {
      okaasan: { name: "Laura", role: "okaasan" },
      talita: { name: "Talita", role: "talita" },
      steffane: { name: "Steffane", role: "steffane" },
    };
    openPanel(people[choice]);
    return;
  }
  const response = await fetch(studio.scriptUrl, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action: "admin", code: $("senha").value, op: "list" }),
  });
  const data = await response.json();
  if (!data.ok) {
    $("login-error").hidden = false;
    $("login-error").textContent = "O código não conferiu ou foi revogado.";
    return;
  }
  live = true;
  applyRows(data.rows);
  openPanel(data.admin);
}

const papel = document.createElement("div");
papel.className = "field";
papel.innerHTML = `<label for="demo-papel">Na demonstração, entrar como</label>
  <select id="demo-papel">
    <option value="okaasan">Laura</option>
    <option value="talita">Talita</option>
    <option value="steffane">Steffane</option>
  </select>`;
$("login-form").insertBefore(papel, $("login-form").querySelector("button"));

fillServices();
$("login-form").addEventListener("submit", enter);
$("filtro-pro").addEventListener("change", render);
$("filtro-dia").addEventListener("change", render);
$("aba-agenda").addEventListener("click", () => showTab("agenda"));
$("aba-nova").addEventListener("click", () => {
  inlineEditId = "";
  showTab("nova");
});
$("m-servico").addEventListener("change", refreshProfessionalHint);
$("form-nova").addEventListener("submit", saveManual);

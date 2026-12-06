import { services, studio } from "./config.js";
import { defaultAgendaFilter, listSlots, reviewManualBooking, serviceById } from "./booking.js";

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
    by: "Okaasan",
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
  },
];

let rows = demo.map((row) => ({ ...row }));
let live = false;
let session = null;
let editingId = "";

const $ = (id) => document.getElementById(id);

function cellInput(row, key, placeholder) {
  const td = document.createElement("td");
  const input = document.createElement("input");
  input.className = "admin-input";
  input.type = key === "phone" ? "tel" : "text";
  input.placeholder = placeholder;
  input.value = row[key] || "";
  input.setAttribute("data-field", key);
  td.append(input);
  return td;
}

function readInline(row, tr) {
  const next = { ...row };
  tr.querySelectorAll("[data-field]").forEach((input) => {
    next[input.getAttribute("data-field")] = input.value.trim();
  });
  const pay = tr.querySelector("select");
  if (pay) next.payment = pay.value;
  return next;
}

async function saveInline(row, tr) {
  const next = readInline(row, tr);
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
    if (!data.ok) return;
    rows = data.rows;
  } else {
    rows = rows.map((item) => (item.id === row.id ? { ...next, by: session?.name || next.by } : item));
  }
  render();
}

function payLabel(value) {
  return { pago: "Pago", sinal: "Sinal pago", aguardando: "Aguardando sinal", pendente: "Pendente" }[value] || value;
}

function agendaFromRows() {
  return {
    blocks: rows.map((row) => ({
      date: row.date,
      start: row.time,
      minutes: row.minutes,
      scope: row.professional,
    })),
  };
}

function render() {
  const pro = $("filtro-pro").value;
  const day = $("filtro-dia").value;
  const body = $("linhas");
  body.replaceChildren();
  const visible = rows.filter((row) => (pro === "todas" || row.professional === pro) && (!day || row.date === day));
  if (!visible.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 9;
    td.textContent = "Nenhum horário marcado nesse filtro.";
    tr.append(td);
    body.append(tr);
  }
  for (const row of visible) {
    const tr = document.createElement("tr");
    const fixed = [row.date.split("-").reverse().join("/"), row.time, row.professional === "talita" ? "Talita" : "Steffane"];
    for (const text of fixed) {
      const td = document.createElement("td");
      td.textContent = text;
      tr.append(td);
    }
    tr.append(cellInput(row, "client", "Nome"));
    tr.append(cellInput(row, "phone", "Contato"));
    tr.append(cellInput(row, "service", "Procedimento"));
    const pay = document.createElement("td");
    const paySelect = document.createElement("select");
    paySelect.className = "admin-input";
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
    const noteCell = cellInput(row, "note", "Observação");
    const actions = document.createElement("td");
    const save = document.createElement("button");
    save.type = "button";
    save.className = "btn btn-ghost";
    save.textContent = "Salvar";
    save.addEventListener("click", () => saveInline(row, tr));
    actions.append(save);
    if (row.payment !== "pago") {
      const paid = document.createElement("button");
      paid.type = "button";
      paid.className = "btn btn-ghost";
      paid.textContent = "Marcar pago";
      paid.addEventListener("click", () => updateRow(row.id, "paid"));
      actions.append(paid);
    }
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "btn btn-ghost";
    cancel.textContent = "Liberar";
    cancel.addEventListener("click", () => updateRow(row.id, "cancel"));
    actions.append(cancel);
    tr.append(pay, noteCell, actions);
    body.append(tr);
  }
  renderFree(day, pro);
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

function startEdit(row) {
  editingId = row.id;
  $("m-cliente").value = row.client;
  $("m-telefone").value = row.phone || "";
  $("m-servico").value = row.serviceId || "";
  $("m-data").value = row.date;
  $("m-hora").value = row.time;
  $("m-pagamento").value = row.payment;
  $("m-nota").value = row.note || "";
  $("m-salvar").textContent = "Salvar alteração";
  refreshProfessionalHint();
  $("m-procedimento").value = row.service || "";
  showTab("nova");
}

async function updateRow(id, action) {
  if (live && studio.scriptUrl) {
    const response = await fetch(studio.scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "admin", code: $("senha").value, op: action, id }),
    });
    const data = await response.json();
    if (!data.ok) {
      $("login-error").hidden = false;
      $("login-error").textContent = "O código não conferiu.";
      return;
    }
    rows = data.rows;
  } else if (action === "cancel") {
    rows = rows.filter((row) => row.id !== id);
  } else {
    rows = rows.map((row) => (row.id === id ? { ...row, payment: "pago", by: session.name } : row));
  }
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
  if (editingId) {
    const current = rows.find((row) => row.id === editingId);
    draft.agenda = {
      blocks: draft.agenda.blocks.filter(
        (block) => !(block.date === current.date && block.start === current.time && block.scope === current.professional),
      ),
    };
  }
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
    id: editingId,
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
    override: draft.override,
  };
  if (live && studio.scriptUrl) {
    const response = await fetch(studio.scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "admin", code: $("senha").value, op: editingId ? "edit" : "book", booking: payload }),
    });
    const data = await response.json();
    if (!data.ok) {
      warning.hidden = false;
      warning.textContent = data.error || "Não foi possível gravar.";
      return;
    }
    rows = data.rows;
  } else if (editingId) {
    rows = rows.map((row) => (row.id === editingId ? { ...row, ...payload } : row));
  } else {
    rows.push({ ...payload, id: `demo-${Date.now()}` });
  }
  editingId = "";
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
      okaasan: { name: "Okaasan", role: "okaasan" },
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
  rows = data.rows;
  openPanel(data.admin);
}

const papel = document.createElement("div");
papel.className = "field";
papel.innerHTML = `<label for="demo-papel">Na demonstração, entrar como</label>
  <select id="demo-papel">
    <option value="okaasan">Okaasan</option>
    <option value="talita">Talita</option>
    <option value="steffane">Steffane</option>
  </select>`;
$("login-form").insertBefore(papel, $("login-form").querySelector("button"));

fillServices();
$("login-form").addEventListener("submit", enter);
$("filtro-pro").addEventListener("change", render);
$("filtro-dia").addEventListener("change", render);
$("aba-agenda").addEventListener("click", () => showTab("agenda"));
$("aba-nova").addEventListener("click", () => showTab("nova"));
$("m-servico").addEventListener("change", refreshProfessionalHint);
$("form-nova").addEventListener("submit", saveManual);

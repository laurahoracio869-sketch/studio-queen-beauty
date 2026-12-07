import { gallery, professionals, serviceGroups, services, studio } from "./config.js";
import {
  addDays,
  buildRequest,
  formatDateBR,
  isValidPhone,
  listSlots,
  normalizeDate,
  normalizeTime,
  professionalById,
  publicMarks,
  salvadorClock,
  serviceById,
  weekdayIndex,
  whatsAppUrl,
} from "./booking.js";

const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
const WEEK = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];

const state = {
  agenda: { blocks: [] },
  agendaError: "",
  serviceId: "",
  comboOn: false,
  comboId: "",
  addonIds: new Set(),
  date: "",
  time: "",
  month: "",
};

const $ = (id) => document.getElementById(id);

function pad(n) {
  return String(n).padStart(2, "0");
}

function iso(year, month, day) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function clock() {
  return salvadorClock();
}

function selectedService() {
  return serviceById(state.serviceId);
}

function selectedCombo() {
  if (!state.comboOn) return null;
  const service = selectedService();
  const combo = serviceById(state.comboId);
  if (!service || !combo) return null;
  if (service.kind !== "cilios" && service.kind !== "sobrancelhas") return null;
  if (combo.kind !== "unhas") return null;
  return combo;
}

function renderServices() {
  const root = $("service-lists");
  root.replaceChildren();
  for (const group of serviceGroups) {
    const items = services.filter((service) => service.group === group.id);
    if (!items.length) continue;
    const section = document.createElement("section");
    section.className = "menu";
    const header = document.createElement("header");
    const title = document.createElement("h3");
    title.textContent = group.title;
    const who = document.createElement("p");
    who.textContent = group.subtitle;
    header.append(title, who);
    if (group.note) {
      const note = document.createElement("p");
      note.className = "menu-note";
      note.textContent = group.note;
      header.append(note);
    }
    const list = document.createElement("ul");
    list.className = "price-list";
    for (const service of items) {
      const marks = publicMarks(service);
      const li = document.createElement("li");
      const text = document.createElement("div");
      const name = document.createElement("h3");
      name.textContent = service.name;
      if (service.summary) {
        const summary = document.createElement("p");
        summary.className = "summary";
        summary.textContent = service.summary;
        text.append(name, summary);
      } else {
        text.append(name);
      }
      if (service.bookable !== false) {
        const duration = document.createElement("p");
        duration.className = "duration";
        duration.textContent =
          marks.durationLabel === "a confirmar" ? "Duração a confirmar" : `Duração ${marks.durationLabel}`;
        text.append(duration);
      }
      if (service.note) {
        const tag = document.createElement("p");
        tag.className = "duration";
        tag.textContent = service.note;
        text.append(tag);
      }
      const price = document.createElement("p");
      price.className = "price";
      price.textContent = marks.priceLabel;
      li.append(text, price);
      list.append(li);
    }
    section.append(header, list);
    root.append(section);
  }
}

function renderGallery() {
  const section = $("galeria");
  const list = $("gallery-list");
  if (!gallery.length) {
    section.hidden = true;
    return;
  }
  section.hidden = false;
  list.replaceChildren();
  for (const photo of gallery) {
    const img = document.createElement("img");
    img.src = photo.src;
    img.alt = photo.alt;
    img.loading = "lazy";
    if (photo.frame) img.className = photo.frame;
    list.append(img);
  }
}

function selectedAddons() {
  return services.filter((service) => state.addonIds.has(service.id));
}

function fillSelects() {
  const serviceSelect = $("servico");
  const nailSelect = $("unha");
  const extras = $("complementos");
  for (const group of serviceGroups) {
    const options = services.filter((service) => service.group === group.id && service.bookable !== false);
    if (!options.length) continue;
    const optgroup = document.createElement("optgroup");
    optgroup.label = group.subtitle || group.title;
    for (const service of options) {
      const option = document.createElement("option");
      option.value = service.id;
      option.textContent = `${service.name} · ${service.price}`;
      optgroup.append(option);
    }
    serviceSelect.append(optgroup);
  }
  for (const service of services.filter((item) => item.kind === "unhas" && item.bookable !== false)) {
    const option = document.createElement("option");
    option.value = service.id;
    option.textContent = service.name;
    nailSelect.append(option);
  }
  if (nailSelect.options.length) state.comboId = nailSelect.value;
  if (!extras) return;
  extras.replaceChildren();
  for (const service of services.filter((item) => item.bookable === false)) {
    const label = document.createElement("label");
    label.className = "check";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = service.id;
    input.addEventListener("change", () => {
      if (input.checked) state.addonIds.add(service.id);
      else state.addonIds.delete(service.id);
      renderPreview();
    });
    const text = document.createElement("span");
    text.textContent = `${service.name} · ${service.price}`;
    label.append(input, text);
    extras.append(label);
  }
}

function currentMonthParts() {
  const [year, month] = state.month.split("-").map(Number);
  return { year, month };
}

function renderCalendar() {
  const { year, month } = currentMonthParts();
  const today = clock().date;
  const horizon = addDays(today, studio.horizonDays);
  const first = `${year}-${pad(month)}-01`;
  const offset = (weekdayIndex(first) + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const minMonth = today.slice(0, 7);
  const maxMonth = horizon.slice(0, 7);

  const root = $("calendar");
  root.replaceChildren();

  const nav = document.createElement("div");
  nav.className = "cal-nav";
  const prev = document.createElement("button");
  prev.type = "button";
  prev.textContent = "‹";
  prev.setAttribute("aria-label", "Mês anterior");
  prev.disabled = state.month <= minMonth;
  prev.addEventListener("click", () => shiftMonth(-1));
  const title = document.createElement("strong");
  title.textContent = `${MONTHS[month - 1]} ${year}`;
  const next = document.createElement("button");
  next.type = "button";
  next.textContent = "›";
  next.setAttribute("aria-label", "Próximo mês");
  next.disabled = state.month >= maxMonth;
  next.addEventListener("click", () => shiftMonth(1));
  nav.append(prev, title, next);

  const week = document.createElement("div");
  week.className = "cal-week";
  for (const name of WEEK) {
    const span = document.createElement("span");
    span.textContent = name;
    week.append(span);
  }

  const grid = document.createElement("div");
  grid.className = "cal-grid";
  for (let i = 0; i < offset; i += 1) {
    const empty = document.createElement("span");
    grid.append(empty);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = iso(year, month, day);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "day";
    button.textContent = String(day);
    const closed = studio.closedDates.includes(date);
    const past = date < today;
    const beyond = date > horizon;
    if (date === today) button.classList.add("is-today");
    if (closed) button.classList.add("is-closed");
    if (past || beyond) button.disabled = true;
    button.setAttribute("aria-pressed", date === state.date ? "true" : "false");
    button.setAttribute("aria-label", `${day} de ${MONTHS[month - 1]}${closed ? ", sem atendimento" : ""}`);
    button.addEventListener("click", () => {
      state.date = date;
      state.time = "";
      renderCalendar();
      renderSlots();
      renderPreview();
    });
    grid.append(button);
  }
  root.append(nav, week, grid);
}

function shiftMonth(delta) {
  const { year, month } = currentMonthParts();
  const next = new Date(Date.UTC(year, month - 1 + delta, 1));
  state.month = next.toISOString().slice(0, 7);
  renderCalendar();
}

function slotMessage(result, service) {
  if (state.agendaError) return state.agendaError;
  if (!service) return "Escolha o serviço.";
  if (!state.date) return "Escolha o dia.";
  if (result.kind === "past") return "Essa data já passou.";
  if (result.kind === "closed") return "Não há atendimento nesta data.";
  if (result.kind === "off") {
    return `${result.professional.name} atende de segunda a sábado. Neste dia não há horário de cílios nem de sobrancelha.`;
  }
  if (result.kind === "unconfigured") return "A duração deste serviço está a confirmar.";
  const free = result.slots.filter((slot) => slot.status === "available").length;
  if (free === 0) return "Não há horários disponíveis nesta data.";
  return free === 1 ? "1 horário livre." : `${free} horários livres.`;
}

function renderSlots() {
  const root = $("slots");
  const flag = $("hours-flag");
  root.replaceChildren();
  const service = selectedService();
  const now = clock();
  const result =
    service && state.date
      ? listSlots({
          date: state.date,
          service,
          agenda: state.agenda,
          today: now.date,
          nowMinutes: now.minutes,
          comboService: selectedCombo(),
        })
      : { kind: "empty", slots: [], hoursUnconfirmed: false };

  flag.hidden = !(state.date && result.hoursUnconfirmed && result.kind === "open");
  const note = document.createElement("p");
  note.className = "slot-note";
  note.textContent = slotMessage(result, service);
  root.append(note);

  if (result.kind !== "open") return;
  for (const slot of result.slots) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "slot";
    const time = document.createElement("span");
    time.textContent = slot.time;
    button.append(time);
    if (slot.status === "indisponivel") {
      button.disabled = true;
      const label = document.createElement("small");
      label.textContent = "indisponível";
      button.append(label);
    } else {
      button.setAttribute("aria-pressed", slot.time === state.time ? "true" : "false");
      button.addEventListener("click", () => {
        state.time = slot.time;
        renderSlots();
        renderPreview();
      });
    }
    root.append(button);
  }
}

function syncComboFields() {
  const service = selectedService();
  const show = service && (service.kind === "cilios" || service.kind === "sobrancelhas");
  $("combo-field").hidden = !show;
  const open = show && state.comboOn;
  $("unha").hidden = !open;
  $("unha-label").hidden = !open;
  $("combo-hint").hidden = !open;
  if (!show) state.comboOn = false;
}

function readBooking() {
  const name = $("nome").value.trim();
  const phone = $("telefone").value.trim();
  const service = selectedService();
  if (!name) return { error: "Escreva seu nome." };
  if (!isValidPhone(phone)) return { error: "Informe o WhatsApp, com DDD." };
  if (!service) return { error: "Escolha o serviço." };
  if (!state.date) return { error: "Escolha o dia." };
  if (state.agendaError) return { error: state.agendaError };
  if (!state.time) return { error: "Escolha um horário livre." };
  return { name, phone, service, date: state.date, time: state.time };
}

function renderPreview() {
  const preview = $("preview");
  const send = $("send");
  const sendSite = $("send-site");
  const name = $("nome").value.trim();
  const service = selectedService();
  const messageReady = Boolean(name && service && state.date && state.time && !state.agendaError);
  const ready = messageReady && isValidPhone($("telefone").value.trim());
  sendSite.disabled = !ready;
  if (!messageReady) {
    preview.textContent = "A mensagem aparece aqui quando o horário estiver escolhido.";
    send.href = `https://wa.me/${studio.whatsapp}`;
    send.setAttribute("aria-disabled", "true");
    return;
  }
  const text = buildRequest({
    name,
    service,
    date: state.date,
    time: state.time,
    comboService: selectedCombo(),
    addons: selectedAddons(),
  });
  preview.textContent = text;
  send.href = whatsAppUrl(text);
  send.setAttribute("aria-disabled", ready ? "false" : "true");
}

function showError(message) {
  const el = $("form-error");
  el.hidden = !message;
  el.textContent = message;
}

function showSiteConfirmation({ service, date, time }) {
  const professional = professionalById(service.professionalId);
  $("book-success-summary").textContent = [
    `Serviço: ${service.name}`,
    `Profissional: ${professional.name}`,
    `Dia: ${formatDateBR(date)}`,
    `Horário: ${time}`,
  ].join("\n");
  $("book-form").hidden = true;
  $("book-success").hidden = false;
  $("book-success").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function resetSiteConfirmation() {
  $("book-form").hidden = false;
  $("book-success").hidden = true;
  $("book-success-summary").textContent = "";
}

function bind() {
  $("nome").addEventListener("input", () => {
    showError("");
    renderPreview();
  });
  $("telefone").addEventListener("input", () => {
    showError("");
    renderPreview();
  });
  $("servico").addEventListener("change", (event) => {
    state.serviceId = event.target.value;
    state.time = "";
    syncComboFields();
    showError("");
    renderSlots();
    renderPreview();
  });
  $("combo").addEventListener("change", (event) => {
    state.comboOn = event.target.checked;
    state.time = "";
    syncComboFields();
    renderSlots();
    renderPreview();
  });
  $("unha").addEventListener("change", (event) => {
    state.comboId = event.target.value;
    state.time = "";
    renderSlots();
    renderPreview();
  });
  $("send").addEventListener("click", async (event) => {
    event.preventDefault();
    const booking = readBooking();
    if (booking.error) {
      showError(booking.error);
      return;
    }
    const text = buildRequest({
      name: booking.name,
      service: booking.service,
      date: booking.date,
      time: booking.time,
      comboService: selectedCombo(),
      addons: selectedAddons(),
    });
    if (studio.scriptUrl) {
      const saved = await reserveSlot(booking);
      if (saved.conflict) {
        showError(saved.error || "Esse horário acabou de ser ocupado. Escolha outro.");
        await loadAgenda();
        return;
      }
      if (saved.ok) markSlotTaken(booking);
    }
    window.open(whatsAppUrl(text), "_blank", "noopener");
  });
  $("send-site").addEventListener("click", async () => {
    const booking = readBooking();
    if (booking.error) {
      showError(booking.error);
      return;
    }
    if (!studio.scriptUrl) {
      showError("Não foi possível registrar o pedido no site. Tente de novo ou envie pelo WhatsApp.");
      return;
    }
    $("send-site").disabled = true;
    const saved = await reserveSlot(booking);
    if (saved.conflict) {
      showError(saved.error || "Esse horário acabou de ser ocupado. Escolha outro.");
      await loadAgenda();
      renderPreview();
      return;
    }
    if (!saved.ok) {
      showError("Não foi possível registrar o pedido no site. Tente de novo ou envie pelo WhatsApp.");
      renderPreview();
      return;
    }
    markSlotTaken(booking);
    showError("");
    showSiteConfirmation(booking);
  });
  $("book-again").addEventListener("click", () => {
    resetSiteConfirmation();
    showError("");
    renderSlots();
    renderPreview();
  });
  $("book-form").addEventListener("submit", (event) => event.preventDefault());
}

function markSlotTaken({ service, date, time }) {
  state.agenda.blocks.push({
    date,
    start: time,
    minutes: service.durationMinutes,
    scope: service.professionalId,
  });
  state.time = "";
  renderSlots();
  renderPreview();
}

async function reserveSlot({ name, phone, service, date, time }) {
  try {
    const response = await fetch(studio.scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "book",
        name,
        phone,
        service: service.name,
        professional: service.professionalId,
        date,
        time,
        minutes: service.durationMinutes,
      }),
    });
    const data = await response.json();
    if (data && data.ok === false) return { ok: false, conflict: true, error: data.error };
    return data;
  } catch {
    return { ok: false };
  }
}

async function loadAgenda() {
  try {
    const response = await fetch("./agenda.json", { cache: "no-store" });
    if (!response.ok) throw new Error("agenda");
    state.agenda = await response.json();
    if (studio.scriptUrl) {
      try {
        const remote = await fetch(`${studio.scriptUrl}?action=busy`);
        const data = await remote.json();
        if (data.ok && Array.isArray(data.blocks)) {
          state.agenda.blocks.push(
            ...data.blocks.map((block) => ({
              ...block,
              date: normalizeDate(block.date),
              start: block.allDay ? block.start : normalizeTime(block.start),
            })),
          );
        }
      } catch {
        /* a agenda local continua valendo */
      }
    }
    state.agendaError = "";
  } catch {
    state.agendaError = "Não foi possível carregar a agenda. Atualize a página ou chame no WhatsApp.";
  }
  renderSlots();
  renderPreview();
}

function init() {
  document.querySelectorAll("[data-notice]").forEach((node) => {
    node.textContent = studio.decemberNotice;
  });
  const now = clock();
  state.date = now.date;
  state.month = now.date.slice(0, 7);
  renderServices();
  renderGallery();
  fillSelects();
  bind();
  renderCalendar();
  renderSlots();
  renderPreview();
  loadAgenda();
}

init();

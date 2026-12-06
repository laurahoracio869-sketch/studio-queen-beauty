import { professionals, services, studio } from "./config.js";

const WEEKDAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export function timeToMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function weekdayIndex(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function weekdayKey(isoDate) {
  return WEEKDAY_KEYS[weekdayIndex(isoDate)];
}

export function formatDateBR(isoDate) {
  const [y, m, d] = isoDate.split("-");
  return `${d}/${m}/${y}`;
}

export function addDays(isoDate, days) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function salvadorClock(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Bahia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type) => parts.find((part) => part.type === type)?.value ?? "";
  let hour = get("hour");
  if (hour === "24") hour = "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(hour) * 60 + Number(get("minute")),
  };
}

export function isClosedDate(isoDate, config = studio) {
  return config.closedDates.includes(isoDate);
}

export function hoursAreUnconfirmed(isoDate, config = studio) {
  return isoDate >= config.hoursUnconfirmedFrom;
}

export function dayBounds(isoDate, config = studio) {
  const key = weekdayKey(isoDate);
  return {
    start: timeToMinutes(config.dayStart[key]),
    until: timeToMinutes(config.dayEnd[key].until),
    mode: config.dayEnd[key].mode,
  };
}

function appointmentFits(start, duration, bounds) {
  const end = start + duration;
  if (bounds.mode === "start") return start <= bounds.until;
  return end <= bounds.until;
}

export function overlapsLunch(startMin, endMin, config = studio) {
  const lunchStart = timeToMinutes(config.lunch.start);
  const lunchEnd = timeToMinutes(config.lunch.end);
  return startMin < lunchEnd && lunchStart < endMin;
}

/** Talita abre na própria agenda; Steffane na dela; okaasan vê as duas. */
export function defaultAgendaFilter(role) {
  if (role === "talita") return "talita";
  if (role === "steffane") return "steffane";
  return "todas";
}

/**
 * Marcação manual. problems lista o que foge da regra.
 * Com override, a marcação segue mesmo assim.
 */
export function reviewManualBooking({
  date,
  time,
  minutes,
  professionalId,
  agenda,
  config = studio,
  override = false,
}) {
  const problems = [];
  const start = timeToMinutes(time);
  const duration = Number(minutes);
  if (!date || !time || !duration || duration <= 0) problems.push("incompleto");
  if (date && isClosedDate(date, config)) problems.push("fechado");
  if (date && time && duration > 0) {
    const bounds = dayBounds(date, config);
    if (start < bounds.start || !appointmentFits(start, duration, bounds)) problems.push("expediente");
    if (overlapsLunch(start, start + duration, config)) problems.push("almoco");
  }
  const professional = professionalById(professionalId);
  if (professional && date && !professionalWorksOn(professional, date)) problems.push("folga");
  if (date && time && duration > 0 && intervalBusy(date, start, start + duration, professionalId, agenda)) {
    problems.push("ocupado");
  }
  return { ok: problems.length === 0 || Boolean(override), problems };
}

export function professionalById(id) {
  return professionals.find((person) => person.id === id) ?? null;
}

export function serviceById(id) {
  return services.find((service) => service.id === id) ?? null;
}

export function professionalWorksOn(professional, isoDate) {
  return professional.worksWeekdays.includes(weekdayIndex(isoDate));
}

export function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}min`;
  if (rest === 0) return `${hours}h`;
  return `${hours}h${String(rest).padStart(2, "0")}`;
}

export function publicMarks(service) {
  return {
    durationLabel: service.durationConfirmed
      ? formatDuration(service.durationMinutes)
      : "a confirmar",
    priceLabel: service.price ? service.price : "a confirmar",
  };
}

function overlaps(a0, a1, b0, b1) {
  return a0 < b1 && b0 < a1;
}

function blockInterval(block) {
  if (block.allDay) return [0, 24 * 60];
  const start = timeToMinutes(block.start);
  return [start, start + Number(block.minutes)];
}

function blockHits(block, isoDate, professionalId) {
  if (block.date !== isoDate) return false;
  if (block.scope === "studio") return true;
  return block.scope === professionalId;
}

export function intervalBusy(isoDate, startMin, endMin, professionalId, agenda) {
  return (agenda.blocks ?? []).some((block) => {
    if (!blockHits(block, isoDate, professionalId)) return false;
    const [b0, b1] = blockInterval(block);
    return overlaps(startMin, endMin, b0, b1);
  });
}

function comboIsValid(service, comboService) {
  if (!comboService) return false;
  const lashesFirst = service.kind === "cilios" || service.kind === "sobrancelhas";
  return lashesFirst && comboService.kind === "unhas";
}

/**
 * Horários de um dia para um serviço.
 * status "indisponivel" não revela quem ocupou nem o que foi marcado.
 */
export function listSlots({
  date,
  service,
  agenda,
  config = studio,
  today,
  nowMinutes = null,
  comboService = null,
}) {
  const hoursUnconfirmed = hoursAreUnconfirmed(date, config);
  if (!date || !service) {
    return { kind: "empty", slots: [], hoursUnconfirmed };
  }
  if (date < today) {
    return { kind: "past", slots: [], hoursUnconfirmed };
  }
  if (isClosedDate(date, config)) {
    return { kind: "closed", slots: [], hoursUnconfirmed };
  }
  const professional = professionalById(service.professionalId);
  if (!professional || !professionalWorksOn(professional, date)) {
    return { kind: "off", professional, slots: [], hoursUnconfirmed };
  }
  if (!service.durationMinutes || service.durationMinutes <= 0) {
    return { kind: "unconfigured", professional, slots: [], hoursUnconfirmed };
  }

  const bounds = dayBounds(date, config);
  const step = config.slotStepMinutes;
  const useCombo = comboIsValid(service, comboService);
  const slots = [];

  for (let t = bounds.start; t < 24 * 60; t += step) {
    if (!appointmentFits(t, service.durationMinutes, bounds)) break;
    const end = t + service.durationMinutes;
    let status = "available";
    if (date === today && nowMinutes != null && t < nowMinutes) {
      status = "indisponivel";
    } else if (intervalBusy(date, t, end, service.professionalId, agenda)) {
      status = "indisponivel";
    } else if (overlapsLunch(t, end, config)) {
      status = "indisponivel";
    } else if (useCombo) {
      const nailStart = end;
      const nailEnd = nailStart + comboService.durationMinutes;
      const nailFits =
        bounds.mode === "start" ? nailStart <= bounds.until : nailEnd <= bounds.until;
      if (
        !nailFits ||
        overlapsLunch(nailStart, nailEnd, config) ||
        intervalBusy(date, nailStart, nailEnd, comboService.professionalId, agenda)
      ) {
        status = "indisponivel";
      }
    }
    slots.push({ time: minutesToTime(t), status });
  }

  return {
    kind: "open",
    slots,
    hoursUnconfirmed,
    lastStart: minutesToTime(bounds.until),
    professional,
  };
}

export function buildRequest({
  name,
  service,
  date,
  time,
  comboService = null,
  addons = [],
  config = studio,
}) {
  const professional = professionalById(service.professionalId);
  const lines = [
    "Olá! Quero confirmar este horário no Studio Queen Beauty e combinar o pagamento do sinal de 50%.",
    "",
    `Nome: ${name.trim().replace(/\s+/g, " ")}`,
    `Serviço: ${service.name}`,
    `Profissional: ${professional.name}`,
    `Data: ${formatDateBR(date)}`,
    `Horário: ${time}`,
    service.price ? `Valor: ${service.price}` : "Valor: a confirmar",
    service.durationConfirmed
      ? `Duração: ${formatDuration(service.durationMinutes)}`
      : "Duração: a confirmar",
  ];
  if (addons.length) {
    lines.push(`Complementos: ${addons.map((item) => `${item.name} (${item.price})`).join(", ")}`);
  }

  if (comboIsValid(service, comboService)) {
    const comboPro = professionalById(comboService.professionalId);
    lines.push(
      `No mesmo dia, depois desse horário: ${comboService.name} com ${comboPro.name}. As unhas ficam por último. De terça a sábado, a unha precisa começar até as 18h. No domingo e na segunda, tudo precisa caber até as 13h30.`,
    );
    if (!service.durationConfirmed || !comboService.durationConfirmed) {
      lines.push("O horário exato das unhas fica a confirmar.");
    }
  }

  lines.push("");
  lines.push(`O horário só fica confirmado depois do sinal de ${config.depositPercent}%.`);
  return lines.join("\n");
}

export function whatsAppUrl(text, config = studio) {
  return `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(text)}`;
}

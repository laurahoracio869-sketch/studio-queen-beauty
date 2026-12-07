import { professionals, services, studio } from "./config.js";

const WEEKDAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

const MONTHS_EN = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

function pad2(n) {
  return String(n).padStart(2, "0");
}

/** Converte data da planilha ou do Apps Script para yyyy-MM-dd. */
export function normalizeDate(value) {
  if (value == null || value === "") return "";
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(value);
    const get = (type) => parts.find((part) => part.type === type)?.value ?? "";
    return `${get("year")}-${get("month")}-${get("day")}`;
  }
  const s = String(value).trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const br = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (br) return `${br[3]}-${pad2(br[2])}-${pad2(br[1])}`;
  const eng = s.match(/^[A-Za-z]{3} ([A-Za-z]{3}) (\d{2}) (\d{4})\b/);
  if (eng) {
    const month = MONTHS_EN[eng[1].toLowerCase()];
    if (month) return `${eng[3]}-${month}-${eng[2]}`;
  }
  return s;
}

/**
 * Converte hora da planilha ou do Apps Script para HH:mm.
 * Em textos com GMT-0306 (valores de 1899), usa o relógio escrito, sem converter o fuso.
 */
export function normalizeTime(value) {
  if (value == null || value === "") return "";
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(value);
    const get = (type) => parts.find((part) => part.type === type)?.value ?? "";
    let hour = get("hour");
    if (hour === "24") hour = "00";
    return `${hour}:${get("minute")}`;
  }
  const s = String(value).trim();
  const plain = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (plain) return `${pad2(plain[1])}:${plain[2]}`;
  const wall = s.match(/^[A-Za-z]{3} [A-Za-z]{3} \d{2} \d{4} (\d{2}):(\d{2})(?::\d{2})?\s+GMT/i);
  if (wall) return `${wall[1]}:${wall[2]}`;
  const gmt = s.match(/\b(\d{2}):(\d{2})(?::\d{2})?\s+GMT/i);
  if (gmt) return `${gmt[1]}:${gmt[2]}`;
  const iso = s.match(/^\d{4}-\d{2}-\d{2}T(\d{2}):(\d{2})/);
  if (iso) {
    const parsed = new Date(s);
    if (!Number.isNaN(parsed.getTime())) {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "America/Sao_Paulo",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).formatToParts(parsed);
      const get = (type) => parts.find((part) => part.type === type)?.value ?? "";
      let hour = get("hour");
      if (hour === "24") hour = "00";
      return `${hour}:${get("minute")}`;
    }
  }
  const any = s.match(/\b(\d{1,2}):(\d{2})\b/);
  if (any) return `${pad2(any[1])}:${any[2]}`;
  return s;
}

export function normalizeStatus(value) {
  const s = String(value || "").trim().toLowerCase();
  if (s === "realizado") return "realizado";
  if (s === "cancelado") return "cancelado";
  return "agendado";
}

export function normalizeBookingRow(row) {
  if (!row) return row;
  return {
    ...row,
    date: normalizeDate(row.date),
    time: normalizeTime(row.time),
    status: normalizeStatus(row.status),
  };
}

export function timeToMinutes(hhmm) {
  const [h, m] = normalizeTime(hhmm).split(":").map(Number);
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
  const [y, m, d] = normalizeDate(isoDate).split("-");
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
  if (normalizeDate(block.date) !== normalizeDate(isoDate)) return false;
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

/** Aceita telefone brasileiro com 10 ou 11 dígitos, com ou sem DDI 55. */
export function digitsPhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length >= 12 && digits.startsWith("55")) return digits.slice(2);
  return digits;
}

export function isValidPhone(value) {
  const digits = digitsPhone(value);
  return digits.length === 10 || digits.length === 11;
}


/**
 * Preços, durações e horários do Studio Queen Beauty.
 * Preços: catálogo de 02/12/2026. Durações de unha: briefing.
 * durationConfirmed false = o número só calcula a grade e a página mostra "a confirmar".
 * Horários ocupados: agenda.json. Sem nome de cliente, serviço alheio ou motivo.
 */

export const studio = {
  name: "Studio Queen Beauty",
  city: "Salvador",
  state: "Bahia",
  neighborhood: "Castelo Branco",
  address: "Rua José Lima Piauhy Dourado, nº 11",
  whatsapp: "5571987957160",
  whatsappDisplay: "(71) 98795-7160",
  instagram: "studioqueenbeauty",
  depositPercent: 50,
  /** Abertura: 8h30 na semana, 8h no sábado, 9h no domingo. */
  dayStart: {
    sun: "09:00",
    mon: "08:30",
    tue: "08:30",
    wed: "08:30",
    thu: "08:30",
    fri: "08:30",
    sat: "08:00",
  },
  /**
   * mode "start": o atendimento pode começar até esse horário e o studio fica até terminar.
   * mode "finish": o atendimento precisa acabar até esse horário.
   * Domingo e segunda funcionam até no máximo 13h30. De terça a sábado, o último começa até 18h.
   */
  dayEnd: {
    sun: { until: "13:30", mode: "finish" },
    mon: { until: "13:30", mode: "finish" },
    tue: { until: "18:00", mode: "start" },
    wed: { until: "18:00", mode: "start" },
    thu: { until: "18:00", mode: "start" },
    fri: { until: "18:00", mode: "start" },
    sat: { until: "18:00", mode: "start" },
  },
  slotStepMinutes: 30,
  /**
   * Pausa confirmada: param às 12h e voltam a atender às 13h30.
   * Nenhum horário novo começa nesse intervalo nem atravessa o meio-dia.
   * Domingo e segunda o expediente acaba às 13h30, então nada passa das 12h.
   */
  lunch: { start: "12:00", end: "13:30" },
  /** Vazio até a publicação do Apps Script. A agenda estática continua valendo. */
  scriptUrl: "https://script.google.com/macros/s/AKfycbwClnx23J7BaI7fG7s2wCQoAdiJoD6jT8ov5PUF7ykuRnr4dn_c1LnK9Wne0pmRaIJb5A/exec",
  /** Desta data em diante o horário do dia a dia está a confirmar. */
  hoursUnconfirmedFrom: "2026-12-26",
  closedDates: ["2026-12-24", "2026-12-25", "2026-12-31"],
  decemberNotice:
    "O studio fecha nos dias 24, 25 e 31 de dezembro. Nos outros dias, o atendimento segue normal.",
  horizonDays: 90,
};

export const professionals = [
  {
    id: "talita",
    name: "Talita",
    fullName: "Talita Chagas da Silva",
    work: "Unhas",
    worksWeekdays: [0, 1, 2, 3, 4, 5, 6],
  },
  {
    id: "steffane",
    name: "Steffane",
    fullName: "Rayana Steffane Jesus dos Santos",
    work: "Cílios e sobrancelhas",
    worksWeekdays: [1, 2, 3, 4, 5, 6],
  },
];

export const serviceGroups = [
  { id: "cilios-nova", title: "Cílios", subtitle: "Nova aplicação · com a Steffane" },
  {
    id: "cilios-manutencao",
    title: "Cílios",
    subtitle: "Manutenção · com a Steffane",
    note: "A manutenção deve ser feita de 15 a 21 dias, com os cílios tendo 60% da extensão aplicada. Com esses dois requisitos, a manutenção é considerada.",
  },
  { id: "sobrancelhas", title: "Sobrancelhas", subtitle: "Com a Steffane" },
  { id: "unhas", title: "Unhas", subtitle: "Alongamento · com a Talita" },
  { id: "unhas-outros", title: "Unhas", subtitle: "Outros serviços · com a Talita" },
  { id: "extras", title: "Cuidados extras", subtitle: "Com a Steffane" },
  {
    id: "complementos",
    title: "Complementos",
    subtitle: "Entram junto de um serviço de unha, com a Talita",
  },
];

function service(partial) {
  return { bookable: true, durationConfirmed: false, summary: "", ...partial };
}

export const services = [
  service({
    id: "volume-brasileiro",
    group: "cilios-nova",
    name: "Volume Brasileiro",
    kind: "cilios",
    professionalId: "steffane",
    price: "R$ 130,00",
    durationMinutes: 120,
    summary: "É a técnica de cílios em Y. Proporciona um olhar natural e delicado, na medida certa.",
    note: "Manutenção de 15 a 21 dias",
  }),
  service({
    id: "volume-egipcio",
    group: "cilios-nova",
    name: "Volume Egípcio 5D",
    kind: "cilios",
    professionalId: "steffane",
    price: "R$ 145,00",
    durationMinutes: 120,
    summary: "Proporciona um olhar marcante sem pesar, realçando o olhar e deixando-o mais poderoso.",
    note: "Manutenção de 15 a 21 dias",
  }),
  service({
    id: "fox-eyes",
    group: "cilios-nova",
    name: "Fox Eyes",
    kind: "cilios",
    professionalId: "steffane",
    price: "R$ 140,00",
    durationMinutes: 120,
    summary:
      "São cílios popularmente famosos na gringa e agora no Brasil. Com uma curvatura diferente, trazem um efeito clean, deixando o olhar mais puxado e sexy.",
    note: "Manutenção de 15 a 21 dias",
  }),
  service({
    id: "manutencao-brasileiro",
    group: "cilios-manutencao",
    name: "Manutenção Volume Brasileiro",
    kind: "cilios",
    professionalId: "steffane",
    price: "R$ 80,00",
    durationMinutes: 90,
  }),
  service({
    id: "manutencao-fox",
    group: "cilios-manutencao",
    name: "Manutenção Volume Fox Eyes",
    kind: "cilios",
    professionalId: "steffane",
    price: "R$ 85,00",
    durationMinutes: 90,
  }),
  service({
    id: "manutencao-egipcio",
    group: "cilios-manutencao",
    name: "Manutenção Volume Egípcio",
    kind: "cilios",
    professionalId: "steffane",
    price: "R$ 90,00",
    durationMinutes: 90,
  }),
  service({
    id: "design",
    group: "sobrancelhas",
    name: "Design Personalizado",
    kind: "sobrancelhas",
    professionalId: "steffane",
    price: "R$ 25,00",
    durationMinutes: 40,
    summary: "Design estratégico das sobrancelhas, feito de acordo com seus traços naturais para realçar ainda mais a sua beleza.",
  }),
  service({
    id: "design-henna",
    group: "sobrancelhas",
    name: "Design com Henna",
    kind: "sobrancelhas",
    professionalId: "steffane",
    price: "R$ 40,00",
    durationMinutes: 50,
    summary:
      "Design estratégico das sobrancelhas com henna. A função da henna é pigmentar a pele, cobrindo falhas e dando um aspecto de sobrancelhas mais cheias. Duração na pele de 7 a 14 dias, dependendo da pele e dos cuidados.",
  }),
  service({
    id: "brow-lamination",
    group: "sobrancelhas",
    name: "Brow Lamination",
    kind: "sobrancelhas",
    professionalId: "steffane",
    price: "R$ 100,00",
    durationMinutes: 60,
    summary:
      "Essa técnica é capaz de deixar o olhar mais leve e natural, alinhando os fios e deixando as sobrancelhas com aspecto mais volumoso. Duração de 30 dias.",
  }),
  service({
    id: "gel-na-tips",
    group: "unhas",
    name: "Gel na Tips",
    kind: "unhas",
    professionalId: "talita",
    price: "R$ 130,00",
    durationMinutes: 180,
    durationConfirmed: true,
    summary: "Alongamento feito com tips (ponteiras) aplicadas na unha natural e cobertas com gel, para dar comprimento e formato.",
  }),
  service({
    id: "manutencao",
    group: "unhas",
    name: "Manutenção",
    kind: "unhas",
    professionalId: "talita",
    price: "R$ 90,00",
    durationMinutes: 120,
    summary: "Manutenção do alongamento, preenchendo a parte que cresceu e refazendo o acabamento.",
  }),
  service({
    id: "postica",
    group: "unhas",
    name: "Postiça Realista de Luxo",
    kind: "unhas",
    professionalId: "talita",
    price: "R$ 75,00",
    durationMinutes: 120,
    durationConfirmed: true,
    summary: "Unhas postiças de aparência natural, aplicadas sobre a unha natural.",
  }),
  service({
    id: "banho-de-gel",
    group: "unhas",
    name: "Banho de Gel",
    kind: "unhas",
    professionalId: "talita",
    price: "R$ 100,00",
    durationMinutes: 150,
    durationConfirmed: true,
    summary: "Camada de gel aplicada sobre a unha natural, sem alongar, para deixá-la mais resistente.",
  }),
  service({
    id: "pe-e-mao",
    group: "unhas-outros",
    name: "Pé e mão",
    kind: "unhas",
    professionalId: "talita",
    price: "R$ 50,00",
    durationMinutes: 120,
    durationConfirmed: true,
    summary: "Pé R$ 30,00 · Mão R$ 25,00",
  }),
  service({
    id: "pe",
    group: "unhas-outros",
    name: "Pé",
    kind: "unhas",
    professionalId: "talita",
    price: "R$ 30,00",
    durationMinutes: 60,
  }),
  service({
    id: "mao",
    group: "unhas-outros",
    name: "Mão",
    kind: "unhas",
    professionalId: "talita",
    price: "R$ 25,00",
    durationMinutes: 60,
  }),
  service({
    id: "remocao-unha",
    group: "unhas-outros",
    name: "Remoção",
    kind: "unhas",
    professionalId: "talita",
    price: "R$ 30,00",
    durationMinutes: 40,
    summary: "Retirada do alongamento ou do gel.",
  }),
  service({
    id: "remocao-cilios",
    group: "extras",
    name: "Remoção de Cílios",
    kind: "extra",
    professionalId: "steffane",
    price: "R$ 35,00",
    durationMinutes: 30,
    summary: "Remoção é a retirada dos cílios de forma química, com produto próprio para remover a extensão, ou manual, com a pinça.",
  }),
  service({
    id: "buco",
    group: "extras",
    name: "Buço",
    kind: "extra",
    professionalId: "steffane",
    price: "R$ 10,00",
    durationMinutes: 20,
    summary: "Epilação do buço de forma simples, com linha egípcia ou cera.",
  }),
  service({
    id: "recomposicao",
    group: "complementos",
    name: "Recomposição de unha",
    kind: "unhas",
    professionalId: "talita",
    price: "R$ 10,00 cada",
    bookable: false,
    durationMinutes: 0,
    summary: "Reconstrução de uma unha quebrada.",
  }),
  service({
    id: "encapsulada",
    group: "complementos",
    name: "Encapsulada",
    kind: "unhas",
    professionalId: "talita",
    price: "R$ 10,00",
    bookable: false,
    durationMinutes: 0,
    summary: "Decoração colocada entre camadas de gel, que fica protegida dentro da unha.",
  }),
  service({
    id: "esmaltacao-gel",
    group: "complementos",
    name: "Esmaltação em gel",
    kind: "unhas",
    professionalId: "talita",
    price: "R$ 10,00",
    bookable: false,
    durationMinutes: 0,
    summary: "Esmaltação feita com esmalte em gel.",
  }),
  service({
    id: "art-3d",
    group: "complementos",
    name: "Art 3D",
    kind: "unhas",
    professionalId: "talita",
    price: "R$ 5,00 a unidade",
    bookable: false,
    durationMinutes: 0,
    summary: "Decoração em relevo na unha.",
  }),
];

export const gallery = [
  { src: "img/chaves-logo.jpg", alt: "Chaves diante da logo dourada do Studio Queen Beauty" },
  { src: "img/sala.jpg", alt: "Sala do studio, com a maca e o nicho de esmaltes" },
  { src: "img/donas.jpg", alt: "Talita e Steffane, proprietárias do studio", frame: "faces" },
  { src: "img/donas-chaves.jpg", alt: "Talita e Steffane com as chaves do espaço", frame: "faces" },
  { src: "img/nicho-esmaltes.jpg", alt: "Nicho iluminado de esmaltes" },
  { src: "img/mesa-nicho.jpg", alt: "Mesa de unhas ao lado do nicho de esmaltes" },
  { src: "img/cafe.jpg", alt: "Cantinho do café, na parede com ramos dourados" },
  { src: "img/mesa-unhas.jpg", alt: "Mesa de atendimento de unhas" },
  { src: "img/unha-folhas.jpg", alt: "Unhas nude com folhas douradas" },
  { src: "img/unha-francesa.jpg", alt: "Francesinha branca com detalhe dourado" },
  { src: "img/unha-vermelha.jpg", alt: "Unhas vermelhas em gel" },
  { src: "img/unha-roxa.jpg", alt: "Unhas stiletto roxas cromadas" },
  { src: "img/unha-perolada.jpg", alt: "Unhas peroladas" },
  { src: "img/unha-francesinha.jpg", alt: "Francesinha preta" },
];

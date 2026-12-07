# Studio Queen Beauty

Site estático, em português, para pedir horário no Studio Queen Beauty, no Castelo Branco, em Salvador. Não há servidor nem etapa de build. A cliente pode enviar o pedido pelo WhatsApp, com uma mensagem pronta, ou continuar o agendamento pelo site. O horário só fica confirmado com o sinal de 50%.

## Abrir neste computador

Na pasta do site:

```bash
python3 -m http.server 8741
```

Abra [http://127.0.0.1:8741](http://127.0.0.1:8741).

Para checar as regras da agenda:

```bash
node --test tests/booking.test.js
```

## Publicar no GitHub Pages

O site é a pasta inteira, com `index.html` na raiz. Não há build.

1. Envie a branch para o GitHub (`git push`).
2. No repositório: **Settings → Pages**.
3. Em **Build and deployment**, escolha **Deploy from a branch**.
4. Branch `main` e pasta **`/ (root)`**.
5. Salve e espere o endereço `https://usuario.github.io/nome-do-repositorio/`.

O arquivo `.nojekyll` evita que o Pages ignore pastas. Não publique enquanto alguma duração que você queira fechar ainda estiver como **a confirmar**.

## Onde editar

### Preços, durações, horários e fotos — `js/config.js`

- **Preço:** `price`, no texto do catálogo, por exemplo `"R$ 130,00"`.
- **Duração:** `durationMinutes` calcula a grade. `durationConfirmed: true` só quando o número for o do briefing. Com `false`, a página mostra "a confirmar" e não trata o número como oficial.
- **Abertura:** `studio.dayStart`. Domingo 9h, sábado 8h, segunda a sexta 8h30.
- **Fechamento do dia:** `studio.dayEnd`. `mode: "start"` significa que o atendimento pode começar até aquele horário. `mode: "finish"` significa que precisa terminar até aquele horário. Domingo e segunda terminam às 13h30. De terça a sábado, o último começa até 18h.
- **Grade:** `studio.slotStepMinutes` (30).
- **Horário a confirmar a partir de uma data:** `studio.hoursUnconfirmedFrom` (`2026-12-26`).
- **Dias fechados:** `studio.closedDates`.
- **Aviso de dezembro:** `studio.decemberNotice`.
- **Serviço novo:** copie um item de `services`. `kind` é `unhas`, `cilios`, `sobrancelhas` ou `extra`. `professionalId` é `talita` ou `steffane`. `bookable: false` entra só na lista e nos complementos, sem horário próprio.
- **Fotos:** `gallery`, com `{ src, alt }`. As imagens ficam em `img/`, já reduzidas para no máximo 1600px.
- **Logo:** `img/logo.png`.
- **Fontes:** `css/fonts/`, referenciadas em `css/styles.css` como `./fonts` (o caminho não sobe da pasta do site).

O sinal está em `studio.depositPercent`. O WhatsApp é `studio.whatsapp` (`5571987957160`).

### Horários ocupados — `agenda.json`

O site mostra o intervalo só como **indisponível**. Não escreva nome de cliente, qual serviço foi marcado nem o motivo.

```json
{ "date": "2026-12-02", "start": "08:00", "minutes": 150, "scope": "talita" }
```

Dia inteiro:

```json
{ "date": "2026-12-20", "allDay": true, "scope": "studio" }
```

`scope`: `talita` trava só unhas, `steffane` trava só cílios e sobrancelhas, `studio` trava os dois. Datas anteriores a hoje, no horário de Salvador, ficam indisponíveis sozinhas.

## Regras que a agenda já aplica

- Cílios e sobrancelhas não têm horário no domingo.
- De terça a sábado, o último horário começa às 18h. Domingo e segunda, o atendimento acaba até 13h30.
- Abertura: 8h30 de segunda a sexta, 8h no sábado, 9h no domingo.
- Pausa do almoço das 12h às 13h30. O atendimento volta às 13h30. Domingo e segunda nada passa das 12h, porque o expediente acaba às 13h30.
- `studio.lunch` em `js/config.js` guarda esse intervalo. `studio.scriptUrl` fica vazio até o Apps Script estar no ar.
- 24, 25 e 31/12/2026 não têm atendimento. 26/12 abre como sábado: 8h, último início às 18h, com a Steffane.
- 21/12/2026 não tem horário livre. A página não explica o motivo.
- 27 a 30/12/2026 seguem o atendimento, com a marca "horário a confirmar".
- No mesmo dia, cílios primeiro e unhas por último.
- O pedido deixa claro o sinal de 50%.

## O que ainda está a confirmar

Em `js/config.js`, com `durationConfirmed: false`:

- Duração de todas as aplicações e manutenções de cílios.
- Duração de design, design com henna e brow lamination. O "30 dias" da laminação e os "7 a 14 dias" da henna são o tempo do resultado na pele, não o tempo do atendimento.
- Duração da manutenção de alongamento, de pé sozinho, de mão sozinha, da remoção de unha, da remoção de cílios e do buço.
- O horário a partir de 26/12/2026. A página segue a mesma semana e avisa que está a confirmar.

Os números que estão nesses serviços servem só para a grade não ficar vazia. Troque pelo valor oficial e marque `durationConfirmed: true`.

## Ligar a agenda online

Enquanto `studio.scriptUrl` estiver vazio, o site usa só o `agenda.json` e o WhatsApp. Quando o Apps Script estiver publicado, um horário pedido no site é gravado na planilha, some da grade para todo mundo e a okaasan recebe um e-mail. A cliente pode seguir para o WhatsApp para combinar o sinal de 50% ou escolher “Prosseguir com o agendamento pelo site”: o pedido fica registrado, aparece uma confirmação na página e o studio entra em contato pelo WhatsApp informado. Nos dois caminhos o horário só fica confirmado depois do sinal.

1. Entre em [script.google.com](https://script.google.com) com laurahoracio869@gmail.com.
2. Novo projeto. Cole o arquivo `Code.gs` que está junto do pacote interno (não vai no site público).
3. Crie uma planilha Google. Na primeira aba, importe `agenda-inicial.csv`. O nome da aba precisa ser `Agenda`.
4. No Apps Script, ligue essa planilha (Extensões → Apps Script, a partir da própria planilha).
5. Crie a aba `Acessos` com as colunas codigo, pessoa, papel e ativo. Cada uma tem o próprio código. Papel: `okaasan`, `talita` ou `steffane`. Para trocar um código, edite a célula. Para revogar, mude ativo para `nao`. Os códigos não entram no site.
6. Em Propriedades do script, crie `NOTIFY_EMAIL` com `laurahoracio869@gmail.com`.
7. Implantar → Nova implantação → App da Web. Executar como você. Quem pode acessar: qualquer pessoa.
8. Copie a URL que termina em `/exec` para `studio.scriptUrl` em `js/config.js` e publique o site de novo.
9. Abra `admin.html` e entre com o código. A Talita já vê a agenda de unhas; a Steffane, a de cílios e sobrancelhas. As duas agendas ficam no filtro. Em cada horário: Alteração, Salvar, Procedimento realizado e Procedimento cancelado (a linha cancelada não é apagada; some só da grade pública). Tudo fica registrado em `alteradoPor`.

A página pública só recebe intervalos ocupados. Nome, telefone e pagamento ficam na planilha.

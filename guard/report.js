const number = new Intl.NumberFormat('ru-RU')
const date = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long' })
const time = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short' })
const countries = Intl.DisplayNames && new Intl.DisplayNames('ru', { type: 'region' })

function el(tag, text) {
  const node = document.createElement(tag)
  if (text != null) node.textContent = text
  return node
}

function countryName(code) {
  if (!code || !/^[A-Z]{2}$/.test(code)) return 'Страна неизвестна'
  return countries ? countries.of(code) : code
}

function breakdown(title, rows, label) {
  const group = el('section')
  const heading = el('h3', title)
  heading.append(el('span', 'Визиты'))
  group.append(heading)
  if (!rows.length) {
    group.append(el('p', 'Пока нет визитов'))
    return group
  }
  const list = el('dl')
  for (const { name, visits } of rows) {
    const row = el('div')
    row.append(el('dt', label(name)), el('dd', number.format(visits)))
    list.append(row)
  }
  group.append(list)
  if (rows.length > 5) {
    const toggle = el('button', 'Показать все')
    toggle.setAttribute('aria-expanded', 'false')
    list.className = 'short'
    toggle.onclick = () => {
      const short = list.classList.toggle('short')
      toggle.setAttribute('aria-expanded', String(!short))
      toggle.textContent = short ? 'Показать все' : 'Свернуть'
    }
    group.append(toggle)
  }
  return group
}

function traffic({ since, periods }) {
  const section = el('section')
  const top = el('div')
  top.className = 'report-top'
  const title = el('h1', 'Посещаемость')
  title.tabIndex = -1
  const picker = el('div')
  picker.className = 'report-period'
  picker.setAttribute('role', 'group')
  picker.setAttribute('aria-label', 'Период посещений')
  top.append(title, picker)
  const metrics = el('dl')
  metrics.className = 'report-metrics'
  metrics.setAttribute('aria-live', 'polite')
  const origin = el('div')
  origin.className = 'report-origin'
  const note = el('p', 'Считаем посетителей по браузерам с ' + date.format(new Date(since)) +
    ' После 30 минут бездействия начинается новый визит.')
  section.append(top, metrics, note, origin)

  function select(key) {
    for (const button of picker.children) {
      button.setAttribute('aria-pressed', String(button.value === key))
    }
    const data = periods[key]
    metrics.replaceChildren()
    for (const [field, text] of [
      ['visitors', 'Посетители'], ['visits', 'Визиты'],
      ['catalog', 'Входы в каталог'], ['clicks', 'Нажатия «Скачать»']
    ]) {
      const metric = el('div')
      metric.append(el('dt', text), el('dd', number.format(data[field])))
      metrics.append(metric)
    }
    origin.replaceChildren(
      breakdown('Источники', data.sources, name => name || 'Прямой вход или источник неизвестен'),
      breakdown('Страны', data.countries, countryName)
    )
  }

  for (const [key, label] of [['week', '7 дней'], ['month', '30 дней'], ['all', 'Всё время']]) {
    const button = el('button', label)
    button.value = key
    button.onclick = () => select(key)
    picker.append(button)
  }
  select('all')
  return section
}

function downloads(data) {
  const section = el('section')
  section.className = 'report-downloads'
  section.append(el('h2', 'Скачивания за всё время'))
  if (!data) {
    section.append(el('p', 'Не удалось получить данные с GitHub.'))
    return section
  }
  const table = el('table')
  table.setAttribute('aria-label', 'Скачивания по плагинам и системам')
  const header = table.createTHead().insertRow()
  for (const text of ['Плагин', 'macOS', 'Windows', 'Всего']) {
    const cell = el('th', text)
    cell.scope = 'col'
    header.append(cell)
  }

  function appendRow(group, name, mac, windows) {
    const row = group.insertRow()
    const label = el('th', name)
    label.scope = 'row'
    row.append(label)
    for (const n of [mac, windows, mac + windows]) row.append(el('td', number.format(n)))
  }

  const body = table.createTBody()
  let macTotal = 0
  let winTotal = 0
  for (const { name, mac, windows } of data.rows) {
    appendRow(body, name, mac, windows)
    macTotal += mac
    winTotal += windows
  }
  appendRow(table.createTFoot(), 'Всего', macTotal, winTotal)
  const stamp = time.format(new Date(data.updatedAt))
  section.append(table, el('p', 'GitHub учитывает все версии плагинов и скачивания по прямым ссылкам. ' +
    (data.stale ? 'Не удалось обновить данные. Последняя проверка ' : 'Обновлено ') + stamp))
  return section
}

export function showReport(data, exit) {
  const report = el('main')
  report.id = 'report'
  const header = el('header')
  const logo = el('img')
  logo.src = '/assets/podlesny-twins.svg'
  logo.alt = 'Podlesny Twins'
  const close = el('button', 'Выйти')
  close.onclick = exit
  header.append(logo, close)
  report.append(header, traffic(data), downloads(data.downloads))
  document.body.append(report)
  report.querySelector('h1').focus({ preventScroll: true })
}

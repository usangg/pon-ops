const DISTRICTS = [
  'Луганск',
  'Алчевск',
  'Красный Луч',
  'Северодонецк',
  'Стаханов',
  'Краснодон',
  'Свердловск',
  'Ровеньки',
  'Антрацит',
  'Перевальск',
];

const VENDORS = {
  huawei: {
    name: 'Huawei',
    technology: 'GPON',
    snPrefix: 'HWTC',
    models: ['MA5800-X7', 'MA5608T'],
    ontModels: ['HG8010H', 'HG8245H', 'HG8245Q2'],
  },
  zte: {
    name: 'ZTE',
    technology: 'GPON',
    snPrefix: 'ZTEG',
    models: ['C320', 'C600'],
    ontModels: ['F601', 'F660', 'F670L'],
  },
  bdcom: {
    name: 'BDCOM',
    technology: 'EPON',
    snPrefix: 'BDCM',
    models: ['P3310C', 'P3600'],
    ontModels: ['EPON-ONU-1G', 'EPON-ONU-4G'],
  },
  alcatel: {
    name: 'Alcatel',
    technology: 'GPON',
    snPrefix: 'ALCL',
    models: ['7360 ISAM'],
    ontModels: ['G-010S-P', 'G-140W-C'],
  },
};

const OLT_DEFS = [
  {
    id: 'olt-lug-01',
    name: 'Луганск-1',
    vendor: 'huawei',
    model: 'MA5800-X7',
    district: 'Луганск',
    ip: '10.10.1.2',
    ports: 6,
    portDistricts: ['Луганск', 'Луганск', 'Луганск', 'Перевальск', 'Луганск', 'Луганск'],
  },
  {
    id: 'olt-lug-02',
    name: 'Луганск-2',
    vendor: 'huawei',
    model: 'MA5608T',
    district: 'Луганск',
    ip: '10.10.1.3',
    ports: 5,
    portDistricts: ['Луганск', 'Краснодон', 'Луганск', 'Луганск', 'Перевальск'],
  },
  {
    id: 'olt-alc-01',
    name: 'Алчевск-1',
    vendor: 'zte',
    model: 'C320',
    district: 'Алчевск',
    ip: '10.10.2.2',
    ports: 5,
    portDistricts: ['Алчевск', 'Алчевск', 'Перевальск', 'Алчевск', 'Алчевск'],
  },
  {
    id: 'olt-alc-02',
    name: 'Алчевск-2',
    vendor: 'zte',
    model: 'C600',
    district: 'Алчевск',
    ip: '10.10.2.3',
    ports: 4,
    portDistricts: ['Алчевск', 'Алчевск', 'Алчевск', 'Перевальск'],
  },
  {
    id: 'olt-krl-01',
    name: 'Красный Луч-1',
    vendor: 'bdcom',
    model: 'P3310C',
    district: 'Красный Луч',
    ip: '10.10.3.2',
    ports: 5,
    portDistricts: ['Красный Луч', 'Красный Луч', 'Антрацит', 'Красный Луч', 'Красный Луч'],
  },
  {
    id: 'olt-krl-02',
    name: 'Красный Луч-2',
    vendor: 'bdcom',
    model: 'P3600',
    district: 'Красный Луч',
    ip: '10.10.3.3',
    ports: 4,
    portDistricts: ['Красный Луч', 'Антрацит', 'Красный Луч', 'Красный Луч'],
  },
  {
    id: 'olt-svd-01',
    name: 'Северодонецк-1',
    vendor: 'alcatel',
    model: '7360 ISAM',
    district: 'Северодонецк',
    ip: '10.10.4.2',
    ports: 6,
    portDistricts: ['Северодонецк', 'Северодонецк', 'Северодонецк', 'Северодонецк', 'Северодонецк', 'Северодонецк'],
  },
  {
    id: 'olt-stk-01',
    name: 'Стаханов-1',
    vendor: 'zte',
    model: 'C320',
    district: 'Стаханов',
    ip: '10.10.5.2',
    ports: 5,
    portDistricts: ['Стаханов', 'Стаханов', 'Свердловск', 'Стаханов', 'Ровеньки'],
  },
];

const STREETS = {
  Луганск: ['ул. Октябрьская', 'ул. Советская', 'ул. Коцюбинского', 'ул. Ленина', 'кв. Мирный'],
  Алчевск: ['ул. Гагарина', 'ул. Ленина', 'пр. Металлургов', 'ул. Кирова', 'ул. Горького'],
  'Красный Луч': ['ул. Шахтёрская', 'ул. Коммунистическая', 'ул. Интернациональная', 'ул. Победы'],
  Северодонецк: ['пр. Химиков', 'ул. Гагарина', 'ул. Сиреневая', 'ул. Курчатова', 'ул. Донецкая'],
  Стаханов: ['ул. Кирова', 'ул. Тельмана', 'ул. Шевченко', 'ул. Лермонтова'],
  Краснодон: ['ул. Победы', 'ул. Молодогвардейская', 'ул. Первомайская'],
  Свердловск: ['ул. Энгельса', 'ул. Ленина', 'ул. Калинина'],
  Ровеньки: ['ул. Комсомольская', 'ул. Ленина', 'ул. Гагарина'],
  Антрацит: ['ул. Петровского', 'ул. Ворошилова', 'ул. Крупской'],
  Перевальск: ['ул. Ленина', 'ул. Комарова', 'ул. Шевченко'],
};

const OFFLINE_REASONS = [
  ['LOS', 35],
  ['Power', 20],
  ['DyingGasp', 15],
  ['AuthFail', 10],
  ['ConfigFail', 10],
  ['FiberCut', 5],
  ['Invalid', 5],
];

const DEGRADED_REASONS = [
  ['RxLow', 55],
  ['BudgetCritical', 15],
  ['Flapping', 15],
  ['TxHigh', 10],
  ['Invalid', 5],
];

export const REASON_TEXT = {
  LOS: 'LOS · потеря сигнала',
  Power: 'Отключение питания',
  DyingGasp: 'Dying gasp · питание',
  AuthFail: 'Ошибка авторизации',
  ConfigFail: 'Ошибка конфигурации',
  FiberCut: 'Обрыв волокна',
  Invalid: 'INVALID · нет ответа',
  RxLow: 'Низкий Rx',
  BudgetCritical: 'Критический бюджет',
  Flapping: 'Флаппинг линии',
  TxHigh: 'Повышенный Tx',
};

export const STATUS_TEXT = {
  online: 'В сети',
  degraded: 'Деградация',
  offline: 'Офлайн',
  free: 'Свободен',
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad = (value, width = 2) => String(value).padStart(width, '0');
const round = (value, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const pick = (items, random) => items[Math.floor(random() * items.length) % items.length];
const hex = (random, length) =>
  Array.from({ length }, () => Math.floor(random() * 16).toString(16)).join('').toUpperCase();

function weightedReason(pairs, random) {
  const roll = random() * 100;
  let acc = 0;
  for (const [reason, weight] of pairs) {
    acc += weight;
    if (roll <= acc) return reason;
  }
  return pairs[pairs.length - 1][0];
}

function portLabel(vendor, index) {
  if (vendor === 'bdcom') return `0/${index}`;
  if (vendor === 'alcatel') return `1/1/${index}`;
  return `0/1/${index}`;
}

function forcedStatus(portId, index) {
  if (portId === 'olt-lug-01-p4') return index < 7 ? 'offline' : 'online';
  if (portId === 'olt-krl-01-p3') return index < 6 ? 'offline' : 'degraded';
  if (portId === 'olt-stk-01-p4') return index < 5 ? 'offline' : index < 7 ? 'degraded' : 'online';
  return null;
}

function statusFor(portId, index, count, random) {
  const forced = forcedStatus(portId, index);
  if (forced) return forced;
  const roll = random();
  if (roll < 0.82) return 'online';
  if (roll < 0.96) return 'degraded';
  return 'offline';
}

function reasonFor(status, portId, index, random) {
  if (status === 'online') return null;
  if (status === 'offline') {
    if ((portId === 'olt-lug-01-p4' || portId === 'olt-krl-01-p3') && index < 6) {
      return random() < 0.72 ? 'FiberCut' : 'LOS';
    }
    return weightedReason(OFFLINE_REASONS, random);
  }
  return weightedReason(DEGRADED_REASONS, random);
}

function rxFor(status, reason, random) {
  if (status === 'online') return round(-13.2 - random() * 10.2);
  if (status === 'degraded') {
    if (reason === 'TxHigh') return round(-9.6 - random() * 2.2);
    if (reason === 'Flapping') return round(-21.8 - random() * 3.4);
    return round(-24.6 - random() * 3.8);
  }
  if (reason === 'FiberCut') return round(-27.2 - random() * 3.2);
  return round(-18.5 - random() * 11.5);
}

function historyFor(status, rx, now, random) {
  const points = [];
  for (let i = 0; i < 24; i += 1) {
    const at = new Date(now - (23 - i) * 15 * 60 * 1000).toISOString();
    if (status === 'offline' && i >= 21) {
      points.push({ at, rx: null });
      continue;
    }
    let base = rx;
    if (status === 'degraded') base += (i - 23) * 0.075;
    if (status === 'offline') base += (i - 20) * 0.18;
    const noise = (random() - 0.5) * (status === 'degraded' ? 0.55 : 0.32);
    points.push({ at, rx: round(clamp(base + noise, -33, -7), 2) });
  }
  return points;
}

function addressFor(district, random) {
  const street = pick(STREETS[district] || STREETS.Луганск, random);
  const house = 1 + Math.floor(random() * 120);
  const apartment = 1 + Math.floor(random() * 220);
  const entrance = 1 + Math.floor(random() * 8);
  return {
    address: `${street}, ${house}, кв. ${apartment}`,
    comment: `${entrance} подъезд`,
  };
}

function iso(ms) {
  return new Date(ms).toISOString();
}

export function buildData({ now = Date.now(), seed = 20261208 } = {}) {
  const random = mulberry32(seed);
  const districts = DISTRICTS.map((name, index) => ({ id: `district-${index + 1}`, name }));
  const olts = [];
  const ports = [];

  for (const def of OLT_DEFS) {
    const meta = VENDORS[def.vendor];
    const olt = {
      id: def.id,
      name: def.name,
      vendor: def.vendor,
      vendorName: meta.name,
      technology: meta.technology,
      model: def.model,
      district: def.district,
      ip: def.ip,
      status: 'online',
      uptimeDays: 40 + Math.floor(random() * 760),
      lastPoll: iso(now - (5 + random() * 55) * 1000),
      portIds: [],
    };

    for (let index = 0; index < def.ports; index += 1) {
      const portId = `${def.id}-p${index + 1}`;
      const free =
        (def.id === 'olt-lug-01' && index === 5) ||
        (def.id === 'olt-svd-01' && index === 5);
      const port = {
        id: portId,
        oltId: def.id,
        oltName: def.name,
        vendor: def.vendor,
        vendorName: meta.name,
        technology: meta.technology,
        label: portLabel(def.vendor, index + 1),
        district: def.portDistricts[index],
        splitter: pick(['1:8', '1:16', '1:32'], random),
        status: free ? 'free' : 'online',
        free,
        ontIds: [],
      };
      ports.push(port);
      olt.portIds.push(port.id);
    }
    olts.push(olt);
  }

  const activePorts = ports.filter((port) => !port.free);
  const counts = activePorts.map((_, index) => 7 + (index < 34 ? 1 : 0));
  const onts = [];
  let ontNumber = 0;

  for (let portIndex = 0; portIndex < activePorts.length; portIndex += 1) {
    const port = activePorts[portIndex];
    const olt = olts.find((item) => item.id === port.oltId);
    const count = counts[portIndex];

    for (let index = 0; index < count; index += 1) {
      ontNumber += 1;
      const status = statusFor(port.id, index, count, random);
      const reason = reasonFor(status, port.id, index, random);
      const rx = rxFor(status, reason, random);
      const tx = round(1.8 + random() * 2.6);
      const meta = VENDORS[port.vendor];
      const { address, comment } = addressFor(port.district, random);
      const id = `ont-${pad(ontNumber, 4)}`;
      const lastSeenMs =
        status === 'online'
          ? now - (5 + random() * 115) * 1000
          : status === 'degraded'
            ? now - (60 + random() * 840) * 1000
            : now - (600 + random() * 172200) * 1000;
      const statusSinceMs =
        status === 'online'
          ? now - (1 + random() * 20) * 86400 * 1000
          : status === 'degraded'
            ? now - (1 + random() * 36) * 3600 * 1000
            : now - (0.5 + random() * 48) * 3600 * 1000;
      const sn = `${meta.snPrefix}${hex(random, 8)}`;
      const ont = {
        id,
        sn,
        status,
        reason,
        reasonText: reason ? REASON_TEXT[reason] : null,
        rx,
        tx,
        budget: round(tx - rx, 2),
        margin: round(28 - (tx - rx), 2),
        vendor: port.vendor,
        vendorName: port.vendorName,
        technology: port.technology,
        model: pick(meta.ontModels, random),
        oltId: port.oltId,
        oltName: port.oltName,
        portId: port.id,
        portLabel: port.label,
        district: port.district,
        onuIndex: index + 1,
        address,
        comment,
        mac: `02:1A:${hex(random, 2)}:${hex(random, 2)}:${hex(random, 2)}:${hex(random, 2)}`,
        vlan: 100 + Math.floor(random() * 900),
        lineProfile: pick(['LINE-1G', 'LINE-100M', 'LINE-IPTV', 'LINE-BUSINESS'], random),
        serviceProfile: pick(['SRV-INTERNET', 'SRV-INTERNET+IPTV', 'SRV-BUSINESS'], random),
        ifIndex: 4194306560 + ontNumber,
        hostId: 84 + ontNumber,
        trafficIn: status === 'online' ? round(random() * 900, 2) : 0,
        trafficOut: status === 'online' ? round(random() * 300, 2) : 0,
        lastSeen: iso(lastSeenMs),
        statusSince: iso(statusSinceMs),
        uptimeDays: status === 'online' ? 1 + Math.floor(random() * 420) : status === 'degraded' ? 1 + Math.floor(random() * 180) : 0,
        history: historyFor(status, rx, now, random),
        duplicateGroup: null,
      };
      onts.push(ont);
      port.ontIds.push(id);
    }
  }

  const duplicatePairs = [
    [33, 186],
    [60, 241],
    [101, 276],
    [154, 220],
  ];
  duplicatePairs.forEach(([left, right], index) => {
    const group = `dup-${index + 1}`;
    const sn = onts[left].sn;
    onts[right].sn = sn;
    onts[left].duplicateGroup = group;
    onts[right].duplicateGroup = group;
  });

  for (const port of ports) {
    if (port.free) continue;
    const items = onts.filter((ont) => ont.portId === port.id);
    const offline = items.filter((ont) => ont.status === 'offline').length;
    const degraded = items.filter((ont) => ont.status === 'degraded').length;
    if (offline >= Math.max(1, Math.ceil(items.length * 0.5))) port.status = 'offline';
    else if (offline > 0 || degraded > 0) port.status = 'degraded';
    else port.status = 'online';
  }

  for (const olt of olts) {
    const items = onts.filter((ont) => ont.oltId === olt.id);
    const offline = items.filter((ont) => ont.status === 'offline').length;
    const ratio = items.length ? offline / items.length : 0;
    olt.status = ratio >= 0.12 ? 'degraded' : 'online';
  }

  const events = [];
  for (const ont of onts) {
    const base = { ontId: ont.id, oltId: ont.oltId, district: ont.district };
    if (ont.status === 'offline') {
      events.push({
        id: `ev-${ont.id}-offline`,
        at: ont.statusSince,
        severity: 'critical',
        title: `ONT ${ont.sn} офлайн`,
        detail: `${ont.reasonText} · ${ont.oltName} · ${ont.portLabel}`,
        ...base,
      });
      events.push({
        id: `ev-${ont.id}-last`,
        at: ont.lastSeen,
        severity: 'info',
        title: `Последний ответ ${ont.sn}`,
        detail: `${ont.oltName} · ${ont.portLabel} · ${ont.district}`,
        ...base,
      });
    } else if (ont.status === 'degraded') {
      events.push({
        id: `ev-${ont.id}-degraded`,
        at: ont.statusSince,
        severity: 'warning',
        title: `Деградация ${ont.sn}`,
        detail: `${ont.reasonText} · Rx ${ont.rx.toFixed(2)} dBm · ${ont.oltName}`,
        ...base,
      });
    } else if (random() < 0.1) {
      events.push({
        id: `ev-${ont.id}-online`,
        at: ont.statusSince,
        severity: 'ok',
        title: `ONT ${ont.sn} в сети`,
        detail: `${ont.oltName} · ${ont.portLabel} · ${ont.district}`,
        ...base,
      });
    }
  }
  events.sort((a, b) => new Date(b.at) - new Date(a.at));

  return {
    generatedAt: iso(now),
    districts,
    olts,
    ports,
    onts,
    events,
  };
}

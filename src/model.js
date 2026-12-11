import { buildData, REASON_TEXT, STATUS_TEXT } from './data.js';

const STATUS_ORDER = { offline: 0, degraded: 1, online: 2, free: 3 };
const round = (value, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits;

function avg(values) {
  const nums = values.filter((value) => typeof value === 'number' && Number.isFinite(value));
  if (!nums.length) return null;
  return round(nums.reduce((sum, value) => sum + value, 0) / nums.length, 2);
}

function rxTone(rx) {
  if (rx == null) return 'dim';
  if (rx > -10) return 'warn';
  if (rx >= -25) return 'good';
  if (rx >= -27) return 'warn';
  return 'bad';
}

function healthPct(online, degraded, total) {
  if (!total) return 0;
  return round(((online + degraded * 0.5) / total) * 100, 1);
}

function normalize(value) {
  return String(value ?? '').toLowerCase().trim();
}

function ontSummary(ont) {
  return {
    id: ont.id,
    sn: ont.sn,
    status: ont.status,
    reason: ont.reason,
    reasonText: ont.reasonText,
    rx: ont.rx,
    tx: ont.tx,
    budget: ont.budget,
    margin: ont.margin,
    rxTone: rxTone(ont.rx),
    vendor: ont.vendor,
    vendorName: ont.vendorName,
    technology: ont.technology,
    model: ont.model,
    oltId: ont.oltId,
    oltName: ont.oltName,
    portId: ont.portId,
    portLabel: ont.portLabel,
    district: ont.district,
    onuIndex: ont.onuIndex,
    address: ont.address,
    comment: ont.comment,
    mac: ont.mac,
    vlan: ont.vlan,
    lastSeen: ont.lastSeen,
    statusSince: ont.statusSince,
    uptimeDays: ont.uptimeDays,
    duplicateGroup: ont.duplicateGroup,
  };
}

export function createModel(data = buildData()) {
  const { olts, ports, onts, districts, events } = data;
  const oltById = new Map(olts.map((olt) => [olt.id, olt]));
  const portById = new Map(ports.map((port) => [port.id, port]));
  const ontById = new Map(onts.map((ont) => [ont.id, ont]));
  const oltOrder = new Map(olts.map((olt, index) => [olt.id, index]));

  function countsFor(items) {
    const counts = { online: 0, degraded: 0, offline: 0, free: 0 };
    for (const item of items) counts[item.status] += 1;
    return counts;
  }

  function statusBreakdown(items = onts) {
    const counts = countsFor(items);
    const total = items.length || 1;
    return [
      { key: 'online', label: STATUS_TEXT.online, count: counts.online, pct: round((counts.online / total) * 100, 1), color: 'var(--mint)' },
      { key: 'degraded', label: STATUS_TEXT.degraded, count: counts.degraded, pct: round((counts.degraded / total) * 100, 1), color: 'var(--amber)' },
      { key: 'offline', label: STATUS_TEXT.offline, count: counts.offline, pct: round((counts.offline / total) * 100, 1), color: 'var(--bad)' },
    ];
  }

  function portSummary(port) {
    const items = port.ontIds.map((id) => ontById.get(id)).filter(Boolean);
    const counts = countsFor(items);
    return {
      id: port.id,
      oltId: port.oltId,
      oltName: port.oltName,
      vendor: port.vendor,
      vendorName: port.vendorName,
      technology: port.technology,
      label: port.label,
      district: port.district,
      splitter: port.splitter,
      status: port.status,
      free: port.free,
      ontCount: items.length,
      online: counts.online,
      degraded: counts.degraded,
      offline: counts.offline,
      avgRx: avg(items.map((ont) => ont.rx)),
      worstRx: items.length ? round(Math.min(...items.map((ont) => ont.rx)), 2) : null,
      healthPct: healthPct(counts.online, counts.degraded, items.length),
    };
  }

  function oltSummary(olt) {
    const items = onts.filter((ont) => ont.oltId === olt.id);
    const counts = countsFor(items);
    const portItems = ports.filter((port) => port.oltId === olt.id);
    return {
      id: olt.id,
      name: olt.name,
      vendor: olt.vendor,
      vendorName: olt.vendorName,
      technology: olt.technology,
      model: olt.model,
      district: olt.district,
      ip: olt.ip,
      status: olt.status,
      uptimeDays: olt.uptimeDays,
      lastPoll: olt.lastPoll,
      portCount: portItems.length,
      busyPorts: portItems.filter((port) => !port.free).length,
      freePorts: portItems.filter((port) => port.free).length,
      ontCount: items.length,
      online: counts.online,
      degraded: counts.degraded,
      offline: counts.offline,
      avgRx: avg(items.map((ont) => ont.rx)),
      worstRx: items.length ? round(Math.min(...items.map((ont) => ont.rx)), 2) : null,
      healthPct: healthPct(counts.online, counts.degraded, items.length),
      districts: [...new Set(portItems.map((port) => port.district))],
    };
  }

  function districtStats() {
    return districts
      .map((district) => {
        const items = onts.filter((ont) => ont.district === district.name);
        const counts = countsFor(items);
        const oltIds = new Set(items.map((ont) => ont.oltId));
        return {
          name: district.name,
          oltCount: oltIds.size,
          onts: items.length,
          online: counts.online,
          degraded: counts.degraded,
          offline: counts.offline,
          avgRx: avg(items.map((ont) => ont.rx)),
          healthPct: healthPct(counts.online, counts.degraded, items.length),
        };
      })
      .filter((district) => district.onts > 0)
      .sort((a, b) => b.onts - a.onts);
  }

  function vendorStats() {
    return Object.entries(
      olts.reduce((acc, olt) => {
        acc[olt.vendor] ??= { vendor: olt.vendor, vendorName: olt.vendorName, technology: olt.technology, olts: 0, ports: 0, onts: 0, online: 0, degraded: 0, offline: 0 };
        acc[olt.vendor].olts += 1;
        return acc;
      }, {}),
    ).map(([, row]) => {
      const vendorOlts = olts.filter((olt) => olt.vendor === row.vendor);
      const items = onts.filter((ont) => ont.vendor === row.vendor);
      const counts = countsFor(items);
      return {
        ...row,
        ports: ports.filter((port) => port.vendor === row.vendor).length,
        onts: items.length,
        online: counts.online,
        degraded: counts.degraded,
        offline: counts.offline,
        avgRx: avg(items.map((ont) => ont.rx)),
        oltNames: vendorOlts.map((olt) => olt.name),
      };
    }).sort((a, b) => b.onts - a.onts);
  }

  function listOnts(query = {}) {
    const q = normalize(query.q);
    const olt = normalize(query.olt);
    const district = normalize(query.district);
    const status = normalize(query.status);
    const vendor = normalize(query.vendor);
    const port = normalize(query.port);
    const sort = normalize(query.sort) || 'rx';
    const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 25));
    let page = Math.max(1, Number(query.page) || 1);

    let items = onts.filter((ont) => {
      if (olt && normalize(ont.oltId) !== olt && normalize(ont.oltName) !== olt) return false;
      if (district && normalize(ont.district) !== district) return false;
      if (status && ont.status !== status) return false;
      if (vendor && normalize(ont.vendor) !== vendor && normalize(ont.vendorName) !== vendor) return false;
      if (port && normalize(ont.portId) !== port) return false;
      if (!q) return true;
      return [
        ont.sn,
        ont.address,
        ont.comment,
        ont.mac,
        ont.portLabel,
        ont.oltName,
        ont.district,
        ont.model,
        ont.vendorName,
      ].some((value) => normalize(value).includes(q));
    });

    items = items.slice().sort((a, b) => {
      if (sort === 'rx-desc') return b.rx - a.rx;
      if (sort === 'sn') return a.sn.localeCompare(b.sn, 'ru');
      if (sort === 'address') return a.address.localeCompare(b.address, 'ru');
      if (sort === 'lastSeen') return new Date(b.lastSeen) - new Date(a.lastSeen);
      if (sort === 'status') return STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.rx - b.rx;
      return a.rx - b.rx;
    });

    const total = items.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    if (page > pages) page = pages;
    const start = (page - 1) * pageSize;
    return {
      items: items.slice(start, start + pageSize).map(ontSummary),
      total,
      page,
      pageSize,
      pages,
    };
  }

  function getOnt(idOrSn) {
    const needle = normalize(idOrSn);
    const ont = ontById.get(idOrSn) || onts.find((item) => normalize(item.sn) === needle);
    if (!ont) return null;
    return {
      ...ont,
      rxTone: rxTone(ont.rx),
      olt: oltById.get(ont.oltId) ? oltSummary(oltById.get(ont.oltId)) : null,
      port: portById.get(ont.portId) ? portSummary(portById.get(ont.portId)) : null,
      events: events.filter((event) => event.ontId === ont.id).slice(0, 12),
    };
  }

  function listOlts() {
    return olts.map(oltSummary);
  }

  function getOlt(id) {
    const olt = oltById.get(id) || olts.find((item) => normalize(item.name) === normalize(id));
    if (!olt) return null;
    const summary = oltSummary(olt);
    return {
      ...summary,
      ports: ports
        .filter((port) => port.oltId === olt.id)
        .sort((a, b) => a.label.localeCompare(b.label, 'ru', { numeric: true }))
        .map(portSummary),
      problems: onts
        .filter((ont) => ont.oltId === olt.id && ont.status !== 'online')
        .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.rx - b.rx)
        .slice(0, 8)
        .map(ontSummary),
    };
  }

  function listPorts(query = {}) {
    const olt = normalize(query.olt);
    const district = normalize(query.district);
    const status = normalize(query.status);
    const items = ports
      .filter((port) => {
        if (olt && normalize(port.oltId) !== olt && normalize(port.oltName) !== olt) return false;
        if (district && normalize(port.district) !== district) return false;
        if (status && port.status !== status) return false;
        return true;
      })
      .sort((a, b) => (oltOrder.get(a.oltId) - oltOrder.get(b.oltId)) || a.label.localeCompare(b.label, 'ru', { numeric: true }))
      .map(portSummary);
    return { items, total: items.length };
  }

  function getPort(id) {
    const port = portById.get(id);
    if (!port) return null;
    const summary = portSummary(port);
    const items = port.ontIds
      .map((ontId) => ontById.get(ontId))
      .filter(Boolean)
      .sort((a, b) => a.onuIndex - b.onuIndex);
    const reasonCounts = {};
    for (const ont of items) {
      if (ont.reason) reasonCounts[ont.reason] = (reasonCounts[ont.reason] || 0) + 1;
    }
    return {
      ...summary,
      olt: oltById.get(port.oltId) ? oltSummary(oltById.get(port.oltId)) : null,
      onts: items.map(ontSummary),
      reasons: Object.entries(reasonCounts).map(([reason, count]) => ({ reason, text: REASON_TEXT[reason], count })).sort((a, b) => b.count - a.count),
    };
  }

  function search(rawQuery) {
    const query = normalize(rawQuery);
    if (query.length < 2) return { q: rawQuery || '', onts: [], olts: [], ports: [] };
    const ontMatches = onts
      .filter((ont) => [ont.sn, ont.address, ont.comment, ont.mac, ont.portLabel, ont.oltName, ont.district].some((value) => normalize(value).includes(query)))
      .slice(0, 8)
      .map(ontSummary);
    const oltMatches = olts
      .filter((olt) => [olt.name, olt.model, olt.vendorName, olt.district, olt.ip].some((value) => normalize(value).includes(query)))
      .slice(0, 5)
      .map(oltSummary);
    const portMatches = ports
      .filter((port) => [port.label, port.oltName, port.district, port.technology].some((value) => normalize(value).includes(query)))
      .slice(0, 5)
      .map(portSummary);
    return { q: rawQuery, onts: ontMatches, olts: oltMatches, ports: portMatches };
  }

  function macSearch(rawQuery) {
    const query = String(rawQuery || '').replace(/[^0-9a-f]/gi, '').toLowerCase();
    if (query.length < 4) return { q: rawQuery || '', items: [] };
    const items = onts
      .filter((ont) => normalize(ont.mac).replace(/[^0-9a-f]/g, '').includes(query))
      .slice(0, 30)
      .map(ontSummary);
    return { q: rawQuery, items };
  }

  function offlineReport() {
    const offlineOnts = onts.filter((ont) => ont.status === 'offline');
    const grouped = districts
      .map((district) => {
        const districtOnts = offlineOnts.filter((ont) => ont.district === district.name);
        const portMap = new Map();
        for (const ont of districtOnts) {
          if (!portMap.has(ont.portId)) portMap.set(ont.portId, []);
          portMap.get(ont.portId).push(ont);
        }
        const portRows = [...portMap.entries()]
          .map(([portId, portOnts]) => {
            const port = portById.get(portId);
            return {
              ...portSummary(port),
              reasons: [...new Set(portOnts.map((ont) => ont.reason).filter(Boolean))].map((reason) => ({ reason, text: REASON_TEXT[reason] })),
              onts: portOnts
                .sort((a, b) => a.onuIndex - b.onuIndex)
                .map(ontSummary),
            };
          })
          .sort((a, b) => b.offline - a.offline || a.label.localeCompare(b.label, 'ru', { numeric: true }));
        return {
          name: district.name,
          offline: districtOnts.length,
          ports: portRows,
        };
      })
      .filter((district) => district.offline > 0)
      .sort((a, b) => b.offline - a.offline);

    const affectedPorts = new Set(offlineOnts.map((ont) => ont.portId)).size;
    return {
      totalOffline: offlineOnts.length,
      affectedPorts,
      districts: grouped,
    };
  }

  function duplicates() {
    const groups = new Map();
    for (const ont of onts) {
      if (!groups.has(ont.sn)) groups.set(ont.sn, []);
      groups.get(ont.sn).push(ont);
    }
    const rows = [...groups.entries()]
      .filter(([, items]) => items.length > 1)
      .map(([sn, items]) => ({
        sn,
        count: items.length,
        onts: items
          .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.oltName.localeCompare(b.oltName, 'ru'))
          .map(ontSummary),
      }))
      .sort((a, b) => b.count - a.count || a.sn.localeCompare(b.sn));
    return {
      totalGroups: rows.length,
      totalRecords: rows.reduce((sum, row) => sum + row.count, 0),
      groups: rows,
    };
  }

  function reasonStats() {
    const counts = new Map();
    for (const ont of onts) {
      if (!ont.reason) continue;
      counts.set(ont.reason, (counts.get(ont.reason) || 0) + 1);
    }
    return [...counts.entries()]
      .map(([reason, count]) => ({ reason, text: REASON_TEXT[reason] || reason, count }))
      .sort((a, b) => b.count - a.count);
  }

  function rxHistogram() {
    const bins = [
      { label: '> −16', from: -16, to: 0, count: 0 },
      { label: '−16…−20', from: -20, to: -16, count: 0 },
      { label: '−20…−24', from: -24, to: -20, count: 0 },
      { label: '−24…−27', from: -27, to: -24, count: 0 },
      { label: '< −27', from: -40, to: -27, count: 0 },
    ];
    for (const ont of onts) {
      if (ont.rx == null) continue;
      const bin = bins.find((item) => ont.rx >= item.from && ont.rx < item.to) || bins[bins.length - 1];
      bin.count += 1;
    }
    return bins;
  }

  function stats() {
    const counts = countsFor(onts);
    const portsCounts = ports.reduce((acc, port) => {
      acc[port.status] = (acc[port.status] || 0) + 1;
      return acc;
    }, {});
    return {
      statuses: statusBreakdown(),
      vendors: vendorStats(),
      reasons: reasonStats(),
      rxBins: rxHistogram(),
      districts: districtStats(),
      worst: onts
        .slice()
        .sort((a, b) => a.rx - b.rx)
        .slice(0, 12)
        .map(ontSummary),
      ports: {
        total: ports.length,
        busy: ports.filter((port) => !port.free).length,
        free: ports.filter((port) => port.free).length,
        online: portsCounts.online || 0,
        degraded: portsCounts.degraded || 0,
        offline: portsCounts.offline || 0,
      },
      oltStatus: olts.reduce((acc, olt) => {
        acc[olt.status] = (acc[olt.status] || 0) + 1;
        return acc;
      }, {}),
      totals: counts,
    };
  }

  function overview() {
    const counts = countsFor(onts);
    const dup = duplicates();
    const busyPorts = ports.filter((port) => !port.free).length;
    const kpi = {
      olts: olts.length,
      ports: ports.length,
      busyPorts,
      freePorts: ports.length - busyPorts,
      onts: onts.length,
      online: counts.online,
      degraded: counts.degraded,
      offline: counts.offline,
      duplicates: dup.totalGroups,
      avgRx: avg(onts.map((ont) => ont.rx)),
      worstRx: round(Math.min(...onts.map((ont) => ont.rx)), 2),
      healthPct: healthPct(counts.online, counts.degraded, onts.length),
      districts: new Set(onts.map((ont) => ont.district)).size,
    };
    const problems = onts
      .filter((ont) => ont.status !== 'online' || ont.rx < -27)
      .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.rx - b.rx)
      .slice(0, 8)
      .map((ont) => ({ ...ontSummary(ont), severity: ont.status === 'offline' ? 'critical' : 'warning' }));
    return {
      generatedAt: data.generatedAt,
      kpi,
      statuses: statusBreakdown(),
      olts: listOlts(),
      districts: districtStats(),
      vendors: vendorStats(),
      problems,
      events: events.slice(0, 12),
      ports: stats().ports,
      duplicateSummary: { groups: dup.totalGroups, records: dup.totalRecords },
    };
  }

  function health() {
    const counts = countsFor(onts);
    return {
      ok: true,
      generatedAt: data.generatedAt,
      counts: {
        olts: olts.length,
        ports: ports.length,
        onts: onts.length,
        districts: new Set(onts.map((ont) => ont.district)).size,
        ...counts,
      },
    };
  }

  return {
    data,
    listOnts,
    getOnt,
    listOlts,
    getOlt,
    listPorts,
    getPort,
    search,
    macSearch,
    offline: offlineReport,
    duplicates,
    stats,
    overview,
    health,
    events: (limit = 50) => events.slice(0, limit),
  };
}

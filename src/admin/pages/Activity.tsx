import { Download } from 'lucide-react';
import { useState } from 'react';
import { download, toCsv } from '../../lib/files';
import { dateTime } from '../../lib/format';
import { useDb } from '../../store';
import { Button, PageHead, Panel, SearchBox, Select, Table } from '../ui';

export default function Activity() {
  const { audit } = useDb(), [q, setQ] = useState(''), [area, setArea] = useState('all');
  const rows = audit.filter((e) => (area === 'all' || e.area === area) && `${e.what} ${e.who}`.toLowerCase().includes(q.trim().toLowerCase()));
  return <><PageHead title="Activity" note="Everything the team changes is written down here."><Button icon={<Download />} onClick={() => download('blume-activity.csv', toCsv(rows.map((e) => ({ when: dateTime(e.at), who: e.who, what: e.what, area: e.area }))))}>Export</Button></PageHead>
    <Panel><div className="filters"><SearchBox value={q} onChange={setQ} placeholder="Find a change" /><Select aria-label="Area" value={area} onChange={(e) => setArea(e.target.value)}><option value="all">Everywhere</option>{[...new Set(audit.map((e) => e.area))].sort().map((a) => <option key={a}>{a}</option>)}</Select></div>
      <Table rows={rows} per={20} empty="Nothing matches that." columns={[{ key: 'what', name: 'What changed', cell: (e) => <b>{e.what}</b> }, { key: 'who', name: 'Who', small: true, sort: (e) => e.who, cell: (e) => e.who }, { key: 'area', name: 'Area', small: true, sort: (e) => e.area, cell: (e) => e.area }, { key: 'at', name: 'When', sort: (e) => e.at, cell: (e) => dateTime(e.at) }]} /></Panel></>;
}

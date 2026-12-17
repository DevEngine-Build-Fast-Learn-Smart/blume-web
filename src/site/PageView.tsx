import DOMPurify from 'dompurify';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router';
import type { Deletion } from '../data/types';
import { DAY, date, isEmail } from '../lib/format';
import { Ghost } from '../shared/art';
import { submit, uid, useDb } from '../store';
import { withBase } from '../lib/base';

/** Any page written in the admin, at its own address. */
export default function PageView() {
  const { pages, site } = useDb(), slug = useLocation().pathname.replace(/^\/|\/$/g, '');
  const page = pages.find((p) => p.slug === slug && p.status === 'published');
  const { html, heads } = useMemo(() => {
    const doc = new DOMParser().parseFromString(DOMPurify.sanitize(page?.html ?? ''), 'text/html');
    const heads = [...doc.querySelectorAll('h2')].map((h, i) => { h.id = `part-${i + 1}`; return { id: h.id, text: h.textContent ?? '' }; });
    doc.querySelectorAll('a[href^="/"]').forEach((a) => a.setAttribute('href', withBase(a.getAttribute('href')!)));
    return { html: doc.body.innerHTML, heads };
  }, [page]);
  useEffect(() => { document.title = page ? `${page.title} · Blume` : 'Page not found · Blume'; }, [page]);
  if (!page) return (
    <div className="lost"><Ghost id="unsure" size={190} live follow /><h1>This page wandered off</h1><p>It may have moved, or it was never here.</p><Link className="cta" to="/">Back to the start</Link></div>
  );
  return (
    <article className="doc">
      <header><h1>{page.title}</h1><p>{page.summary}</p><small>Last updated {date(page.updated)}</small></header>
      <div className="doc-body">
        <nav aria-label="On this page">{heads.map((h) => <a key={h.id} href={`#${h.id}`}>{h.text}</a>)}</nav>
        <div>
          <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
          {page.slug === 'data-deletion' && <DeletionForm />}
          <p className="doc-contact">Questions about this page? Write to <a href={`mailto:${site.contact}`}>{site.contact}</a>.</p>
        </div>
      </div>
    </article>
  );
}

function DeletionForm() {
  const [email, setEmail] = useState(''), [scope, setScope] = useState<Deletion['scope']>('Everything'), [reason, setReason] = useState(''), [error, setError] = useState(''), [done, setDone] = useState(false);
  if (done) return <div className="ask done" role="status"><Ghost id="calm" size={90} live /><h2>We have your request</h2><p>We'll write to {email.trim()} to check it's you, then finish within 30 days.</p></div>;
  return (
    <form className="ask" noValidate onSubmit={(e) => {
      e.preventDefault();
      if (!isEmail(email)) return setError('That email doesn\'t look complete');
      submit((d) => { d.deletions.unshift({ id: uid(), email: email.trim(), scope, reason: reason.trim(), at: Date.now(), due: Date.now() + 30 * DAY, status: 'new' }); });
      setDone(true);
    }}>
      <h2>Send a request</h2>
      <label htmlFor="del-email">The email on your account</label><input id="del-email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} aria-invalid={!!error} aria-describedby="del-error" /><span id="del-error" className="error" role="alert">{error}</span>
      <label htmlFor="del-scope">What should we delete?</label><select id="del-scope" value={scope} onChange={(e) => setScope(e.target.value as Deletion['scope'])}><option>Everything</option><option>Reflections only</option><option>Chats only</option></select>
      <label htmlFor="del-reason">Anything you'd like to tell us? You can leave this empty.</label><textarea id="del-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
      <button className="cta">Send request</button>
    </form>
  );
}

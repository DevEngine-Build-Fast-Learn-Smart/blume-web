import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { isEmail } from '../lib/format';
import { Ghost } from '../shared/art';
import { Button, Field, Input } from './ui';
import { withBase } from '../lib/base';

export default function Login({ onIn }: { onIn: () => void }) {
  const [email, setEmail] = useState(''), [pass, setPass] = useState(''), [show, setShow] = useState(false), [errors, setErrors] = useState<{ email?: string; pass?: string }>({});
  useEffect(() => { document.title = 'Sign in · Blume admin'; }, []);
  return (
    <div className="login">
      <div className="login-art" aria-hidden="true"><Ghost id="content" size={230} live follow /><div>{['calm', 'hopeful', 'loved', 'joyful'].map((g) => <Ghost key={g} id={g} size={86} live />)}</div></div>
      <form noValidate onSubmit={(e) => {
        e.preventDefault();
        const next = { email: isEmail(email) ? undefined : 'That email doesn\'t look complete', pass: pass ? undefined : 'Enter your password' };
        setErrors(next);
        if (!next.email && !next.pass) onIn();
      }}>
        <Link to="/" className="login-brand"><img src={withBase('/favicon.svg')} alt="" />BLUME</Link>
        <h1>Look after the garden</h1>
        <p>This is a preview, so any email and password will open it. Please don't type a real password.</p>
        <Field label="Email" error={errors.email}><Input type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} error={!!errors.email} /></Field>
        <Field label="Password" error={errors.pass}><span className="with-btn"><Input type={show ? 'text' : 'password'} autoComplete="off" value={pass} onChange={(e) => setPass(e.target.value)} error={!!errors.pass} /><button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? 'Hide the password' : 'Show the password'}>{show ? <EyeOff /> : <Eye />}</button></span></Field>
        <Button kind="main" type="submit">Sign in</Button>
        <Button onClick={onIn}>Look around with demo data</Button>
      </form>
    </div>
  );
}

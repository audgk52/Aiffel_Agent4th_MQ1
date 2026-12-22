import { useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import Login from './screens/Login.jsx';
import Home from './screens/Home.jsx';
import NewChecklist from './screens/NewChecklist.jsx';
import Checklist from './screens/Checklist.jsx';

const HOME = { name: 'home' };

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = 확인 중
  const [view, setView] = useState(HOME); // { name: 'home' | 'new' | 'checklist', id? }
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s) setExpired(false);
      else setView(HOME); // 다음에 로그인한 사람이 이전 화면을 보지 않게
    });
    return () => data.subscription.unsubscribe();
  }, []);

  function handleExpired() {
    setExpired(true);
    supabase.auth.signOut({ scope: 'local' });
  }

  if (session === undefined) return <main className="screen" />;
  if (!session) return <Login notice={expired ? '로그인이 만료됐어요. 다시 로그인해 주세요.' : ''} />;

  const goHome = () => setView(HOME);
  const openChecklist = (id) => setView({ name: 'checklist', id });
  if (view.name === 'new') {
    return (
      <NewChecklist
        onBack={goHome}
        onCreated={openChecklist}
        onExpired={handleExpired}
      />
    );
  }
  if (view.name === 'checklist') return <Checklist id={view.id} onBack={goHome} />;
  return <Home onNew={() => setView({ name: 'new' })} onOpen={openChecklist} />;
}

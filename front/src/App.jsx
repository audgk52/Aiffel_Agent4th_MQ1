import { useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import Login from './screens/Login.jsx';
import Home from './screens/Home.jsx';

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = 확인 중

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <main className="screen" />;
  return session ? <Home /> : <Login />;
}

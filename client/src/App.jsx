import { useEffect, useRef } from 'react';
import { AppProvider, useApp } from './store.jsx';
import Login from './screens/Login.jsx';
import { Home, Menu, Book, Tables, Ok, Cart, Paid, Feedback, Thanks, Profile } from './screens/Customer.jsx';
import { StaffShell, Kitchen, Desk, Admin } from './staff/Staff.jsx';
import { DesktopNav } from './components/Parts.jsx';

const CUSTOMER = { home: Home, menu: Menu, book: Book, tables: Tables, ok: Ok, cart: Cart, paid: Paid, fb: Feedback, thanks: Thanks, profile: Profile };
const STAFF = { k: Kitchen, f: Desk, a: Admin };

function Screen() {
  const { user, booting, S, toastState } = useApp();
  const last = useRef('');

  // the customer layout uses a body class in the stylesheet
  useEffect(() => {
    document.body.className = user && user.role === 'c' ? 'cx' : '';
  }, [user]);

  // scroll to top when the screen changes
  const key = (user ? user.role : 'x') + S.cs;
  useEffect(() => {
    if (last.current !== key) {
      last.current = key;
      window.scrollTo(0, 0);
    }
  }, [key]);

  let view = null;
  if (booting) view = null;
  else if (!user) view = <Login />;
  else if (user.role === 'c') {
    const V = CUSTOMER[S.cs] || Home;
    view = (
      <>
        {['home', 'menu', 'profile'].includes(S.cs) ? <DesktopNav /> : null}
        <V />
      </>
    );
  } else {
    const V = STAFF[user.role];
    view = (
      <StaffShell>
        <V />
      </StaffShell>
    );
  }

  return (
    <>
      <div id="root-inner">{view}</div>
      <div id="toast" role="status" className={toastState.on ? 'on' : ''}>{toastState.m}</div>
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Screen />
    </AppProvider>
  );
}

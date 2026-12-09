import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="container page-content">
      <div className="card">
        <h1 className="page-title">Welcome, {user?.name}</h1>
        <p className="page-subtitle">
          Authentication and protected routing are active. The Test Player, Persistent Timer,
          Result Breakdown, and Attempt History UI will be added in Step 7.
        </p>
      </div>
    </div>
  );
}

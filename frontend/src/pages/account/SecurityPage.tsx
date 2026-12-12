import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Button, Card } from '../../components/ui';
import { AccountLayout } from './AccountLayout';

export function SecurityPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <AccountLayout>
      <div className="space-y-5">
        <div>
          <h1 className="text-3xl font-semibold">Security</h1>
          <p className="mt-1 text-[15px] text-muted">How your account is protected</p>
        </div>
        <Card className="space-y-4 p-6">
          <h2 className="text-xl font-semibold">Sign-in</h2>
          <p className="text-sm text-muted">
            Signed in as <span className="text-text">{user?.email}</span>. Passwords are stored as salted bcrypt hashes, never in
            plain text, and sessions use signed tokens that expire after one day.
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              logout();
              navigate('/welcome');
            }}
          >
            Log out of this device
          </Button>
        </Card>
      </div>
    </AccountLayout>
  );
}

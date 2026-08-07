import { useRouter } from 'expo-router';
import { AuthForm } from '@src/components/ui/AuthForm';
import { useAuth } from '@src/context/AuthContext';

export default function ForgotPasswordScreen() {
  const { resetPassword } = useAuth();
  const router = useRouter();

  return (
    <AuthForm
      title="Reset your password"
      subtitle="We'll email you a link to set a new one."
      submitLabel="Send reset link"
      fields={['email']}
      onSubmit={(email) => resetPassword(email)}
      onSuccess={() => router.back()}
      // Deliberately does not say whether an account exists. Supabase returns
      // success either way to avoid confirming which addresses are registered,
      // and the copy has to match that or it leaks what the API withholds.
      successMessage="If there's an account with that email, a reset link is on its way. Check your inbox and spam folder."
    />
  );
}

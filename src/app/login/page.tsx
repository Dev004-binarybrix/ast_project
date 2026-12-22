import { loginAction } from "@/lib/actions";
import { Logo } from "@/components/logo";

const ERRORS: Record<string, string> = {
  invalid: "That username or password is not recognised.",
  disabled: "This account is disabled. Contact your administrator to re-enable it.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const message = error ? ERRORS[error] : null;

  return (
    <main className="grid min-h-screen place-items-center bg-[#f3f3f3] px-4 py-10">
      <section className="w-full max-w-[420px] rounded-[8px] bg-white px-8 py-8 shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
        <Logo href="/login" />
        <h1 className="mt-6 text-[28px] font-semibold leading-tight tracking-tight text-[#242424]">Sign in</h1>
        <p className="mt-1 text-sm text-[#616161]">Use your staff account to search parts and stock.</p>
        <form action={loginAction} className="mt-6">
          <label className="block text-sm font-medium text-[#242424]">
            Username or email
            <input
              name="username"
              autoComplete="username"
              required
              placeholder="name@atozautoparts.com"
              className="mt-1.5 h-10 w-full rounded-[4px] border border-[#d1d1d1] px-3 text-sm font-normal text-[#242424] placeholder:text-[#8a8a8a]"
            />
          </label>
          <label className="mt-4 block text-sm font-medium text-[#242424]">
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="••••••••"
              className="mt-1.5 h-10 w-full rounded-[4px] border border-[#d1d1d1] px-3 text-sm font-normal text-[#242424] placeholder:tracking-[0.2em] placeholder:text-[#616161]"
            />
          </label>
          <p className="mt-4 text-sm text-[#424242]">
            <span className="font-medium text-[#0f6cbd]">Forgot password?</span> Ask your administrator to reset it.
          </p>
          {message ? (
            <p className="mt-3 rounded-[4px] bg-[#fdf3f4] px-3 py-2 text-sm text-[#8b1e33]" role="alert">
              {message}
            </p>
          ) : null}
          <button
            type="submit"
            className="mt-4 h-10 w-full rounded-[4px] bg-[#0f6cbd] text-sm font-semibold text-white hover:bg-[#115ea3]"
          >
            Sign in
          </button>
        </form>
        <p className="mt-5 rounded-[4px] bg-[#f5f5f5] px-3 py-3 text-sm leading-5 text-[#616161]">
          Account disabled? Contact your administrator to re-enable it.
        </p>
      </section>
    </main>
  );
}

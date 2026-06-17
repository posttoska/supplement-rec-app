import { Link } from "react-router-dom";

export default function ExitPage() {
  return (
    <div className="mx-auto max-w-md px-6 py-20 text-center">
      <h1 className="text-2xl font-semibold text-slate-900">
        Your recommendations are saved
      </h1>
      <p className="mt-3 text-slate-600">
        We've kept your survey answers and recommendations on the server. Sign
        in any time to view them.
      </p>
      <div className="mt-8 flex flex-col items-center gap-2">
        <Link
          to="/auth/login"
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Sign in
        </Link>
        <Link
          to="/"
          className="rounded-md px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}

import { Logo } from "@/components/site/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div
        className="relative hidden bg-cover bg-center lg:block"
        style={{ backgroundImage: "url('https://images.unsplash.com/photo-1745526220488-6d7b179ac084?auto=format&fit=crop&w=1400&q=75')" }}
      >
        <div className="absolute inset-0 bg-[linear-gradient(0deg,#075e53e6,#075e5340)]" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <p className="eyebrow text-white">For tourism businesses</p>
          <p className="mt-3 text-4xl font-extrabold leading-tight">Showcase your company, packages and departures to travellers across Kenya.</p>
        </div>
      </div>
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12">
        <div className="mx-auto w-full max-w-[400px]">
          <Logo className="mb-10" />
          {children}
        </div>
      </div>
    </div>
  );
}

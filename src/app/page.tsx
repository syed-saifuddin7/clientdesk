
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Boxes,
  Check,
  ChevronRight,
  ClipboardList,
  Package,
  ShieldCheck,
  ShoppingCart,
  Users,
  Activity,
  Zap,
} from "lucide-react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
const features = [
  {
    icon: Users,
    title: "Customer Management",
    description:
      "Keep customer information, company details and relationships organized in one place.",
  },
  {
    icon: Package,
    title: "Product Management",
    description:
      "Manage your products, categories, brands, pricing and product images effortlessly.",
  },
  {
    icon: ShoppingCart,
    title: "Order Management",
    description:
      "Create orders, track their progress and keep every transaction organized.",
  },
  {
    icon: BarChart3,
    title: "Analytics & Reports",
    description:
      "Understand your business with revenue insights, customer growth and performance analytics.",
  },
  {
    icon: Activity,
    title: "Activity Logs",
    description:
      "Keep track of important changes and actions happening across your workspace.",
  },
  {
    icon: ShieldCheck,
    title: "Secure Workspace",
    description:
      "Keep your business data private with authenticated access and user-level data isolation.",
  },
];

const workflow = [
  {
    number: "01",
    title: "Organize your business",
    description:
      "Bring your customers, products and business information together.",
  },
  {
    number: "02",
    title: "Manage daily operations",
    description:
      "Create orders, monitor progress and keep your operations moving.",
  },
  {
    number: "03",
    title: "Make informed decisions",
    description:
      "Use analytics and insights to understand how your business is performing.",
  },
];

export default async function Home() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session) {
    redirect("/dashboard");
  }
  return (
    <main className="min-h-screen overflow-hidden bg-[#0b1020] text-white">
      {/* Background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-48 left-1/2 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-blue-600/10 blur-[140px]" />
        <div className="absolute top-[900px] -left-48 h-[400px] w-[400px] rounded-full bg-blue-500/5 blur-[120px]" />
      </div>

      {/* Navigation */}
      <header className="relative z-10 border-b border-white/[0.07]">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-8">
          <Link href="/" className="text-2xl font-bold tracking-tight">
            Client<span className="text-blue-500">Desk</span>
            <span className="ml-2 align-top text-[9px] font-medium tracking-widest text-gray-500">
              CRM
            </span>
          </Link>

          <div className="hidden items-center gap-9 text-sm text-gray-400 md:flex">
            <Link href="#features" className="transition hover:text-white">
              Features
            </Link>
            <Link href="#workflow" className="transition hover:text-white">
              How it works
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden rounded-lg px-4 py-2.5 text-sm font-medium text-gray-300 transition hover:text-white sm:block"
            >
              Sign in
            </Link>
            <Link
              href="/login"
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500"
            >
              Get started <ArrowRight className="ml-1 inline h-4 w-4" />
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-16 px-6 pb-28 pt-24 lg:grid-cols-2 lg:px-8 lg:pb-36 lg:pt-32">
        <div>
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/[0.08] px-4 py-2 text-xs font-medium text-blue-300">
            <Zap className="h-3.5 w-3.5" />
            Your business, organized
            <ChevronRight className="h-3.5 w-3.5" />
          </div>

          <h1 className="max-w-2xl text-5xl font-bold leading-[1.12] tracking-tight sm:text-6xl lg:text-[68px]">
            Run your business.
            <span className="mt-2 block bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
              Not your spreadsheets.
            </span>
          </h1>

          <p className="mt-7 max-w-xl text-base leading-8 text-gray-400 sm:text-lg">
            Manage customers, products and orders from one place. Get the
            clarity you need to stay organized and make better business
            decisions.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href="/login"
              className="rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-500"
            >
              Get started <ArrowRight className="ml-2 inline h-4 w-4" />
            </Link>
            <Link
              href="#features"
              className="rounded-xl border border-white/10 bg-white/[0.03] px-6 py-3.5 text-sm font-semibold text-gray-300 transition hover:border-white/20 hover:bg-white/[0.06]"
            >
              Explore features
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-gray-500">
            <span className="flex items-center gap-2">
              <Check className="h-4 w-4 text-blue-400" />
              One organized workspace
            </span>
            <span className="flex items-center gap-2">
              <Check className="h-4 w-4 text-blue-400" />
              Business insights
            </span>
          </div>
        </div>

        {/* Dashboard preview */}
        <div className="relative mx-auto w-full max-w-xl">
          <div className="absolute -inset-8 rounded-full bg-blue-500/10 blur-[90px]" />

          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#111827] shadow-2xl shadow-black/40">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
              <div>
                <p className="text-sm font-semibold">Overview</p>
                <p className="mt-1 text-[11px] text-gray-500">
                  Your business at a glance
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] text-gray-400">
                Dashboard preview
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3">
              {[
                { label: "Customers", value: "Customers", icon: Users },
                { label: "Products", value: "Products", icon: Boxes },
                { label: "Orders", value: "Orders", icon: ClipboardList },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"
                >
                  <item.icon className="mb-4 h-4 w-4 text-blue-400" />
                  <p className="text-xs font-semibold text-gray-200">
                    {item.value}
                  </p>
                  <p className="mt-1 text-[10px] text-gray-500">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>

            <div className="mx-5 mb-5 rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold">Business analytics</p>
                  <p className="mt-1 text-[10px] text-gray-500">
                    Visualize your business performance
                  </p>
                </div>
                <BarChart3 className="h-5 w-5 text-blue-400" />
              </div>

              <div className="flex h-32 items-end gap-2">
                {[35, 55, 42, 72, 58, 85, 65, 95, 75, 100, 80, 90].map(
                  (height, index) => (
                    <div
                      key={index}
                      className="flex-1 rounded-t-sm bg-gradient-to-t from-blue-700 to-blue-400 opacity-80"
                      style={{ height: `${height}%` }}
                    />
                  ),
                )}
              </div>

              <div className="mt-3 flex justify-between text-[9px] text-gray-600">
                <span>JAN</span>
                <span>MAR</span>
                <span>MAY</span>
                <span>JUL</span>
                <span>SEP</span>
                <span>DEC</span>
              </div>
            </div>

            <div className="mx-5 mb-5 flex items-center gap-3 rounded-xl border border-blue-500/15 bg-blue-500/[0.06] p-3">
              <div className="rounded-lg bg-blue-500/15 p-2">
                <ShieldCheck className="h-4 w-4 text-blue-400" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-200">
                  Your workspace, protected
                </p>
                <p className="mt-1 text-[10px] text-gray-500">
                  Secure access to your business data
                </p>
              </div>
            </div>
          </div>

          <div className="absolute -bottom-6 -left-6 hidden items-center gap-3 rounded-xl border border-white/10 bg-[#172033] p-4 shadow-xl sm:flex">
            <div className="rounded-lg bg-green-500/10 p-2">
              <Check className="h-5 w-5 text-green-400" />
            </div>
            <div>
              <p className="text-xs font-semibold">Everything organized</p>
              <p className="mt-1 text-[10px] text-gray-500">
                One workspace, less chaos
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="relative z-10 border-y border-white/[0.07] bg-white/[0.015] px-6 py-24 lg:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-400">
              Everything in one place
            </p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              Tools to keep your business moving
            </h2>
            <p className="mt-5 text-sm leading-7 text-gray-400 sm:text-base">
              Spend less time managing scattered information and more time
              focusing on what matters.
            </p>
          </div>

          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-2xl border border-white/[0.07] bg-[#111827]/70 p-7 transition duration-300 hover:-translate-y-1 hover:border-blue-500/30 hover:bg-[#151f32]"
              >
                <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl border border-blue-500/15 bg-blue-500/10 text-blue-400 transition group-hover:bg-blue-500/15">
                  <feature.icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold">
                  {feature.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-gray-400">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section
        id="workflow"
        className="relative z-10 mx-auto max-w-7xl px-6 py-24 lg:px-8"
      >
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-400">
            Simple by design
          </p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            From daily operations to better decisions
          </h2>
          <p className="mt-5 text-sm leading-7 text-gray-400 sm:text-base">
            A straightforward way to bring your business operations together.
          </p>
        </div>

        <div className="mt-16 grid gap-10 md:grid-cols-3 md:gap-6">
          {workflow.map((step, index) => (
            <div key={step.number} className="relative">
              <p className="text-5xl font-bold tracking-tight text-blue-500/20">
                {step.number}
              </p>
              <h3 className="mt-5 text-lg font-semibold">{step.title}</h3>
              <p className="mt-3 max-w-sm text-sm leading-7 text-gray-400">
                {step.description}
              </p>
              {index !== 2 && (
                <ArrowRight className="absolute right-0 top-5 hidden h-5 w-5 text-gray-700 md:block" />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 px-6 pb-24 lg:px-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-blue-950/80 via-[#111c32] to-[#111827] px-6 py-16 text-center sm:px-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10">
            <Boxes className="h-6 w-6 text-blue-400" />
          </div>
          <h2 className="mx-auto mt-6 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            Bring your business together.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-gray-400 sm:text-base">
            Start organizing your customers, products and orders with
            ClientDesk.
          </p>
          <Link
            href="/login"
            className="mt-8 inline-flex items-center rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-500"
          >
            Get started <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 px-6 py-8 sm:flex-row lg:px-8">
          <Link href="/" className="text-xl font-bold tracking-tight">
            Client<span className="text-blue-500">Desk</span>
          </Link>
          <p className="text-center text-xs text-gray-500">
            © {new Date().getFullYear()} ClientDesk. All rights reserved.
          </p>
          <Link
            href="/login"
            className="text-xs font-medium text-gray-400 transition hover:text-blue-400"
          >
            Sign in <ArrowRight className="ml-1 inline h-3 w-3" />
          </Link>
        </div>
      </footer>
    </main>
  );
}

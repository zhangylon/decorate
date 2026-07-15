import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export default async function HomePage() {
  const session = await auth();
  if (session?.user) {
    redirect("/app");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-10 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wider text-teal-600">
          Decorate
        </p>
        <h1 className="mt-3 text-4xl font-bold text-slate-900">
          自装装修，预算与采购一目了然
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-600">
          专为二手房全拆自装设计。即时记账、采购看板、站内通知，手机与电脑同步使用。
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/register"
            className="cursor-pointer rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white transition-colors duration-200 hover:bg-orange-600"
          >
            免费注册
          </Link>
          <Link
            href="/login"
            className="cursor-pointer rounded-lg border border-teal-600 px-6 py-3 font-semibold text-teal-700 transition-colors duration-200 hover:bg-teal-50"
          >
            登录
          </Link>
        </div>
      </div>
    </main>
  );
}

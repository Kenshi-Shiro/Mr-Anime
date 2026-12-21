import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <Logo />
      <p className="mt-10 text-7xl font-extrabold text-primary">404</p>
      <h1 className="mt-4 text-2xl font-bold">This page went off-script</h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">The anime or page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <Link href="/" className="btn-gradient mt-6">Back to home</Link>
    </div>
  );
}

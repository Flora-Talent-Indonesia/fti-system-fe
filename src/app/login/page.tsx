import Image from "next/image";
import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-[#fdf8fa] flex items-center justify-center p-6 font-sans text-matte-black">
      <div className="w-full max-w-md bg-white p-8 sm:p-10 md:p-12 border border-[#e5e7eb] flex flex-col items-center">
        <Image
          src="/logo/logo-fti.png"
          alt="Flora Talent Indonesia"
          width={224}
          height={121}
          priority
          unoptimized
          className="w-48 h-auto object-contain mb-8"
        />
        <LoginForm />
      </div>
    </main>
  );
}


"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ArrowLeft, Mail, CheckCircle2 } from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const { error } = await authClient.requestPasswordReset({
        email,
        redirectTo: "/reset-password",
      });

      if (error) {
        setError(error.message || "Unable to process your request.");
        return;
      }

      setSuccess(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#111318] p-4 text-white">
      <div className="mb-6 text-5xl font-bold tracking-tight">
        Client<span className="text-blue-500">Desk</span>
      </div>

      <Card className="w-full max-w-md border border-[#30343d] bg-[#111318] text-white shadow-xl">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto rounded-full bg-blue-500/10 p-3">
            {success ? (
              <CheckCircle2 size={28} className="text-green-400" />
            ) : (
              <Mail size={28} className="text-blue-400" />
            )}
          </div>

          <CardTitle className="text-2xl font-semibold">
            {success ? "Check Your Email" : "Forgot Password?"}
          </CardTitle>

          <CardDescription className="text-gray-400">
            {success
              ? "If an account exists with that email, you'll receive a password reset link shortly."
              : "Enter your registered email address and we'll send you a password reset link."}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {!success ? (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-gray-300">
                  Email Address
                </Label>

                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="border-[#383d48] bg-[#252933] text-white placeholder:text-gray-500"
                />
              </div>

              {error && (
                <p className="text-center text-sm text-red-400">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white hover:bg-blue-700"
              >
                {loading ? "Sending..." : "Send Reset Link"}
              </Button>
            </form>
          ) : (
            <div className="text-center">
              <p className="text-sm text-gray-400">
                Check your inbox and spam folder for the reset email.
              </p>
            </div>
          )}

          <div className="mt-6 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300"
            >
              <ArrowLeft size={16} />
              Back to Login
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

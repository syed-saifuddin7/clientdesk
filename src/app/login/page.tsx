"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Card, 
  CardContent, 
  CardDescription,
  CardTitle,
  CardHeader,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useAuthTransition } from "@/components/auth-transition-provider";
import { authClient } from "@/lib/auth-client";
export default function Home() {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const router = useRouter();
  const { startTransition } = useAuthTransition();
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    if (isSignup && password !== confirmPassword) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    try {
      if (isSignup) {
        const { error } = await authClient.signUp.email({
          name,
          email,
          password,
        });

        if (error) {
          setError(error.message || "Signup failed");
          return;
        }

        startTransition();
        router.push("/dashboard");
      } else {
        const { error } = await authClient.signIn.email({
          email,
          password,
        });

        if (error) {
          setError(error.message || "Login failed");
          return;
        }

        startTransition();
        router.push("/dashboard");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };


  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#111318] p-4 text-white">
        <div className="mb-6 text-6xl font-bold tracking-tight">
            Client<span className="text-blue-500">Desk</span>
        </div>
      <Card className="w-full max-w-md border border-[#30343d] bg-[#111318] text-white shadow-x1">
        <CardHeader className="space-y-2 text-center">
          <CardTitle className="text-2xl font-semibold">
            {isSignup ? "Create an Account" : "Welcome Back!"}
          </CardTitle>

          <CardDescription>
            {isSignup ? "Enter your details to get started." : "Sign in to your existing account"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form 
            className="space-y-5"
            onSubmit={handleSubmit}
          >
            {isSignup && (
              <div className="space-y-2">
                <Label htmlFor="name" className="text-gray-300">
                  Full Name
                </Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="border-[#383d48] bg-[#252933] text-white placeholder:text-gray-500"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-300">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="border-[#383d48] bg-[#252933] text-white placeholder:text-gray-500"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-300">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="border-[#383d48] bg-[#252933] text-white placeholder:text-gray-500"
              />
            </div>

            {isSignup && (
              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-gray-300">
                  Confirm Password
                </Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Confirm your password"
                  className="border-[#383d48] bg-[#252933] text-white placeholder:text-gray-500"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white hover:bg-blue-700"
            >
              {loading
                ? "Please wait..."
                : isSignup
                  ? "Create Account"
                  : "Login"}
            </Button>           
            {error && (
              <p className="mt-4 text-center text-sm text-red-400">
                {error}
              </p>
            )}
          </form>
          <div className="mt-6 text-center text-sm text-gray-400">
            {isSignup
              ? "Already have an account?"
              : "Don't have an account?"}

            <Button
              type="button"
              onClick={() => setIsSignup(!isSignup)}
              className="ml-1 h-auto bg-transparent p-0 font-medium text-blue-400 shadow-none hover:bg-transparent hover:text-blue-300"
            >
              {isSignup ? "Login" : "Sign Up"}
            </Button>

            {!isSignup && (
              <div className="mt-3">
                <Button
                  type="button"
                  variant="link"
                  onClick={() => router.push("/forgot-password")}
                  className="h-auto p-0 text-blue-400 hover:text-blue-300"
                >
                  Forgot password?
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
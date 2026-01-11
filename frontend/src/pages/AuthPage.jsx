import { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth, apiClient, API } from "@/App";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Mail, Lock, User, Shield } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const AuthPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, signup, user, setUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("login");
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [signupData, setSignupData] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [forgotPasswordMode, setForgotPasswordMode] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetStep, setResetStep] = useState(1);
  const [isAdminLogin, setIsAdminLogin] = useState(false);

  useEffect(() => {
    if (user) {
      const from = location.state?.from?.pathname || "/friends";
      navigate(from, { replace: true });
    }
  }, [user, navigate, location]);

  // Handle Google OAuth callback - check hash for session_id
  useEffect(() => {
    const hash = window.location.hash;
    if (hash && hash.includes('session_id=')) {
      const sessionId = hash.split('session_id=')[1]?.split('&')[0];
      if (sessionId) {
        handleGoogleCallback(sessionId);
        // Clear the hash
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, []);

  const handleGoogleCallback = async (sessionId) => {
    setGoogleLoading(true);
    try {
      const response = await apiClient.post(`/auth/google?session_id=${sessionId}`);
      const { token, user: userData } = response.data;
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(userData));
      setUser(userData);
      toast.success("Logged in with Google!");
      window.history.replaceState({}, document.title, "/auth");
      navigate("/friends", { replace: true });
    } catch (error) {
      console.error("Google auth error:", error);
      toast.error(error.response?.data?.detail || "Google login failed. Please try again.");
      window.history.replaceState({}, document.title, "/auth");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + '/auth';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!resetEmail) {
      toast.error("Please enter your email");
      return;
    }
    
    setLoading(true);
    try {
      const res = await apiClient.post("/auth/forgot-password", { email: resetEmail });
      if (res.data.reset_code) {
        toast.success(`Reset code: ${res.data.reset_code}`, { duration: 10000 });
        setResetCode(res.data.reset_code); // Auto-fill the code
      } else {
        toast.success("Check your email for the reset code");
      }
      setResetStep(2);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to send reset code");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetCode || !newPassword) {
      toast.error("Please fill in all fields");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    
    setLoading(true);
    try {
      await apiClient.post(`/auth/reset-password?email=${encodeURIComponent(resetEmail)}&code=${resetCode}&new_password=${encodeURIComponent(newPassword)}`);
      toast.success("Password reset successfully! Please login.");
      setForgotPasswordMode(false);
      setResetStep(1);
      setResetEmail("");
      setResetCode("");
      setNewPassword("");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Invalid or expired reset code");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginData.email || !loginData.password) {
      toast.error("Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      await login(loginData.email, loginData.password);
      const from = location.state?.from?.pathname || "/friends";
      navigate(from, { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    if (!loginData.email || !loginData.password) {
      toast.error("Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      const userData = await login(loginData.email, loginData.password);
      if (userData.role !== "admin") {
        toast.error("Access denied. Admin credentials required.");
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
        setLoading(false);
        return;
      }
      toast.success("Welcome Admin!");
      navigate("/admin", { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    if (!signupData.name || !signupData.email || !signupData.password) {
      toast.error("Please fill in all fields");
      return;
    }
    if (signupData.password !== signupData.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (signupData.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    try {
      await signup(signupData.name, signupData.email, signupData.password);
      navigate("/friends", { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.detail || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  if (googleLoading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-400 mx-auto mb-4" />
          <p className="text-zinc-400">Logging in with Google...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-6">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <Link to="/">
          <Button
            data-testid="back-to-home-btn"
            variant="ghost"
            className="mb-6 text-zinc-400 hover:text-white -ml-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
        </Link>

        <div className="text-center mb-8">
          <div className={`w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center text-white font-bold text-2xl ${isAdminLogin ? "bg-gradient-to-br from-amber-500 to-orange-600" : "bg-gradient-to-br from-indigo-500 to-purple-600"}`}>
            {isAdminLogin ? <Shield className="w-8 h-8" /> : "S"}
          </div>
          <h1 className="text-2xl font-bold text-white">{isAdminLogin ? "Admin Login" : "Connect"}</h1>
          <p className="text-zinc-500 text-sm mt-1">{isAdminLogin ? "Access admin dashboard" : "Join the community"}</p>
        </div>

        {/* Toggle between User and Admin login */}
        <div className="flex justify-center mb-6">
          <div className="bg-zinc-900/50 p-1 rounded-xl flex gap-1">
            <Button
              variant={!isAdminLogin ? "default" : "ghost"}
              size="sm"
              onClick={() => setIsAdminLogin(false)}
              className={!isAdminLogin ? "bg-indigo-500" : "text-zinc-400"}
            >
              <User className="w-4 h-4 mr-2" /> User
            </Button>
            <Button
              variant={isAdminLogin ? "default" : "ghost"}
              size="sm"
              onClick={() => setIsAdminLogin(true)}
              className={isAdminLogin ? "bg-amber-500" : "text-zinc-400"}
            >
              <Shield className="w-4 h-4 mr-2" /> Admin
            </Button>
          </div>
        </div>

        {isAdminLogin ? (
          /* Admin Login Form */
          <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
            <CardHeader className="space-y-1">
              <CardTitle className="text-xl text-white flex items-center gap-2">
                <Shield className="w-5 h-5 text-amber-400" /> Admin Access
              </CardTitle>
              <CardDescription className="text-zinc-400">
                Enter admin credentials to access the dashboard
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="admin-email" className="text-zinc-300">Admin Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <Input
                      id="admin-email"
                      data-testid="admin-email-input"
                      type="email"
                      placeholder="admin@example.com"
                      value={loginData.email}
                      onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                      className="bg-zinc-900/50 border-zinc-800 pl-10 focus:border-amber-500"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="admin-password" className="text-zinc-300">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <Input
                      id="admin-password"
                      data-testid="admin-password-input"
                      type="password"
                      placeholder="••••••••"
                      value={loginData.password}
                      onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                      className="bg-zinc-900/50 border-zinc-800 pl-10 focus:border-amber-500"
                    />
                  </div>
                </div>
                <Button
                  data-testid="admin-login-btn"
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-amber-500 hover:bg-amber-600 text-black py-5 font-medium"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                  Access Admin Panel
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : (
          /* User Login/Signup */
          <>
            {/* Google Login */}
            {!forgotPasswordMode && (
              <>
                <Button
                  data-testid="google-login-btn"
                  onClick={handleGoogleLogin}
                  variant="outline"
                  className="w-full mb-6 border-zinc-700 text-zinc-300 hover:bg-zinc-800 py-5 rounded-xl"
                >
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  Continue with Google
                </Button>

                <div className="relative mb-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-zinc-800"></div>
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-[#09090b] px-2 text-zinc-500">Or continue with email</span>
                  </div>
                </div>
              </>
            )}

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              {!forgotPasswordMode && (
                <TabsList className="grid w-full grid-cols-2 bg-zinc-900/50 p-1 rounded-xl mb-6">
                  <TabsTrigger 
                    data-testid="login-tab"
                    value="login" 
                    className="rounded-lg data-[state=active]:bg-indigo-500 data-[state=active]:text-white"
                  >
                    Sign In
                  </TabsTrigger>
                  <TabsTrigger 
                    data-testid="signup-tab"
                    value="signup" 
                    className="rounded-lg data-[state=active]:bg-indigo-500 data-[state=active]:text-white"
                  >
                    Sign Up
                  </TabsTrigger>
                </TabsList>
              )}

              <TabsContent value="login">
                <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-xl text-white">
                      {forgotPasswordMode ? "Reset Password" : "Welcome back"}
                    </CardTitle>
                    <CardDescription className="text-zinc-400">
                      {forgotPasswordMode 
                        ? resetStep === 1 ? "Enter your email to receive a reset code" : "Enter the reset code and new password"
                        : "Enter your credentials to continue"
                      }
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {forgotPasswordMode ? (
                      resetStep === 1 ? (
                        <form onSubmit={handleForgotPassword} className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="reset-email" className="text-zinc-300">Email</Label>
                            <div className="relative">
                              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                              <Input
                                id="reset-email"
                                data-testid="reset-email-input"
                                type="email"
                                placeholder="you@example.com"
                                value={resetEmail}
                                onChange={(e) => setResetEmail(e.target.value)}
                                className="bg-zinc-900/50 border-zinc-800 pl-10 focus:border-indigo-500"
                              />
                            </div>
                          </div>
                          <Button type="submit" disabled={loading} className="w-full rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white py-5">
                            {loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                            Send Reset Code
                          </Button>
                          <Button type="button" variant="ghost" onClick={() => setForgotPasswordMode(false)} className="w-full text-zinc-400">
                            Back to Login
                          </Button>
                        </form>
                      ) : (
                        <form onSubmit={handleResetPassword} className="space-y-4">
                          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-sm">
                            Reset code sent! Check the notification above.
                          </div>
                          <div className="space-y-2">
                            <Label className="text-zinc-300">Reset Code</Label>
                            <Input
                              data-testid="reset-code-input"
                              placeholder="Enter 6-character code"
                              value={resetCode}
                              onChange={(e) => setResetCode(e.target.value.toUpperCase())}
                              className="bg-zinc-900/50 border-zinc-800 focus:border-indigo-500 text-center text-lg tracking-widest"
                              maxLength={6}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-zinc-300">New Password</Label>
                            <div className="relative">
                              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                              <Input
                                data-testid="new-password-input"
                                type="password"
                                placeholder="••••••••"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className="bg-zinc-900/50 border-zinc-800 pl-10 focus:border-indigo-500"
                              />
                            </div>
                          </div>
                          <Button type="submit" disabled={loading} className="w-full rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white py-5">
                            {loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                            Reset Password
                          </Button>
                          <Button type="button" variant="ghost" onClick={() => { setForgotPasswordMode(false); setResetStep(1); }} className="w-full text-zinc-400">
                            Cancel
                          </Button>
                        </form>
                      )
                    ) : (
                      <form onSubmit={handleLogin} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="login-email" className="text-zinc-300">Email</Label>
                          <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                            <Input
                              id="login-email"
                              data-testid="login-email-input"
                              type="email"
                              placeholder="you@example.com"
                              value={loginData.email}
                              onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                              className="bg-zinc-900/50 border-zinc-800 pl-10 focus:border-indigo-500"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <Label htmlFor="login-password" className="text-zinc-300">Password</Label>
                            <button 
                              type="button" 
                              onClick={() => setForgotPasswordMode(true)}
                              className="text-sm text-indigo-400 hover:text-indigo-300"
                              data-testid="forgot-password-btn"
                            >
                              Forgot password?
                            </button>
                          </div>
                          <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                            <Input
                              id="login-password"
                              data-testid="login-password-input"
                              type="password"
                              placeholder="••••••••"
                              value={loginData.password}
                              onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                              className="bg-zinc-900/50 border-zinc-800 pl-10 focus:border-indigo-500"
                            />
                          </div>
                        </div>
                        <Button
                          data-testid="login-submit-btn"
                          type="submit"
                          disabled={loading}
                          className="w-full rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white py-5"
                        >
                          {loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                          Sign In
                        </Button>
                      </form>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="signup">
                <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-xl text-white">Create an account</CardTitle>
                    <CardDescription className="text-zinc-400">
                      Join the community today
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleSignup} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="signup-name" className="text-zinc-300">Full Name</Label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                          <Input
                            id="signup-name"
                            data-testid="signup-name-input"
                            type="text"
                            placeholder="John Doe"
                            value={signupData.name}
                            onChange={(e) => setSignupData({ ...signupData, name: e.target.value })}
                            className="bg-zinc-900/50 border-zinc-800 pl-10 focus:border-indigo-500"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup-email" className="text-zinc-300">Email</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                          <Input
                            id="signup-email"
                            data-testid="signup-email-input"
                            type="email"
                            placeholder="you@example.com"
                            value={signupData.email}
                            onChange={(e) => setSignupData({ ...signupData, email: e.target.value })}
                            className="bg-zinc-900/50 border-zinc-800 pl-10 focus:border-indigo-500"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup-password" className="text-zinc-300">Password</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                          <Input
                            id="signup-password"
                            data-testid="signup-password-input"
                            type="password"
                            placeholder="••••••••"
                            value={signupData.password}
                            onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
                            className="bg-zinc-900/50 border-zinc-800 pl-10 focus:border-indigo-500"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup-confirm-password" className="text-zinc-300">Confirm Password</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                          <Input
                            id="signup-confirm-password"
                            data-testid="signup-confirm-password-input"
                            type="password"
                            placeholder="••••••••"
                            value={signupData.confirmPassword}
                            onChange={(e) => setSignupData({ ...signupData, confirmPassword: e.target.value })}
                            className="bg-zinc-900/50 border-zinc-800 pl-10 focus:border-indigo-500"
                          />
                        </div>
                      </div>
                      <Button
                        data-testid="signup-submit-btn"
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white py-5"
                      >
                        {loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                        Create Account
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthPage;

// ElefanteRefurb Authentication Page - from javascript_auth_all_persistance integration
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Redirect, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Smartphone, Shield, Recycle, Users } from "lucide-react";
import logoElefante from "@assets/logo final elefante_1759643391495.png";

// Form schemas
const loginSchema = z.object({
  email: z.string().email("Introduce un email válido"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
});

const registerSchema = z.object({
  email: z.string().email("Introduce un email válido"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
  firstName: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  lastName: z.string().min(2, "El apellido debe tener al menos 2 caracteres"),
  phone: z.string().optional().or(z.literal("")),
});

type LoginFormData = z.infer<typeof loginSchema>;
type RegisterFormData = z.infer<typeof registerSchema>;

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [, setLocation] = useLocation();

  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
    mode: "onChange", // Permite validación en tiempo real
  });

  const registerForm = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: "",
      password: "",
      firstName: "",
      lastName: "",
      phone: "",
    },
    mode: "onChange", // Esto permite validación en tiempo real
  });

  // Reset forms SOLO cuando cambia el modo (login/register)
  // Removemos loginForm y registerForm de las dependencias para evitar loops
  useEffect(() => {
    console.log('[AUTH DEBUG] Mode changed to:', isLogin ? 'login' : 'register');
    // Solo resetear el formulario que NO está visible
    // No resetear el que está activo para no interrumpir la escritura
  }, [isLogin]);

  const onLoginSubmit = (data: LoginFormData) => {
    loginMutation.mutate(data);
  };

  const onRegisterSubmit = (data: RegisterFormData) => {
    registerMutation.mutate(data);
  };

  // Redirect if already logged in (after all hooks)
  // Check if there's a saved redirect path
  useEffect(() => {
    if (user) {
      const redirectPath = sessionStorage.getItem('redirectAfterLogin');
      if (redirectPath) {
        console.log('[AUTH] Redirecting to saved path:', redirectPath);
        sessionStorage.removeItem('redirectAfterLogin');
        setLocation(redirectPath);
      } else {
        console.log('[AUTH] Redirecting to home');
        setLocation('/');
      }
    }
  }, [user, setLocation]);

  // Don't render anything if already logged in (prevent flash)
  if (user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="container mx-auto px-4 py-8 lg:py-12">
        <div className="grid lg:grid-cols-2 gap-12 items-center min-h-screen">
          {/* Left side - Authentication Form */}
          <div className="w-full max-w-lg mx-auto lg:mx-0">
            <div className="text-center mb-6 lg:mb-8">
              <div className="flex items-center justify-center mb-4">
                <div className="w-24 h-24 rounded-full overflow-hidden bg-white dark:bg-gray-800 shadow-xl flex items-center justify-center p-3 ring-4 ring-blue-100 dark:ring-blue-900/50">
                  <img src={logoElefante} alt="ElefanteRefurb Logo" className="w-full h-full object-contain" />
                </div>
              </div>
              <h1 className="text-4xl font-extrabold text-gray-900 dark:text-white mb-3 tracking-tight">
                ElefanteRefurb
              </h1>
              <p className="text-lg text-gray-600 dark:text-gray-400 font-medium">
                {isLogin ? "Bienvenido de vuelta" : "Únete a nosotros"}
              </p>
            </div>

            <Card data-testid="auth-card" className="shadow-2xl border-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
              <CardHeader className="space-y-3 pb-6">
                <CardTitle className="text-2xl font-bold text-center">
                  {isLogin ? "Iniciar Sesión" : "Crear Cuenta"}
                </CardTitle>
                <CardDescription className="text-center text-base">
                  {isLogin 
                    ? "Accede a tu cuenta para gestionar tus pedidos y intercambios"
                    : "Crea tu cuenta para comenzar a comprar y vender iPhones reacondicionados"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                {isLogin ? (
                  <Form {...loginForm} key="login-form">
                    <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-5">
                      <FormField
                        control={loginForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-semibold">Email</FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="tu@email.com"
                                autoComplete="email"
                                className="h-11"
                                data-testid="input-login-email"
                                {...field}
                                value={field.value || ""}
                                onChange={(e) => field.onChange(e.target.value)}
                              />
                            </FormControl>
                            <FormMessage className="text-xs" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={loginForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-semibold">Contraseña</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="••••••••"
                                autoComplete="current-password"
                                className="h-11"
                                data-testid="input-login-password"
                                {...field}
                                value={field.value || ""}
                                onChange={(e) => field.onChange(e.target.value)}
                              />
                            </FormControl>
                            <FormMessage className="text-xs" />
                          </FormItem>
                        )}
                      />
                      <Button
                        type="submit"
                        className="w-full h-12 text-base font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
                        disabled={loginMutation.isPending}
                        data-testid="button-login"
                      >
                        {loginMutation.isPending ? "Iniciando sesión..." : "Iniciar Sesión"}
                      </Button>
                    </form>
                  </Form>
                ) : (
                  <Form {...registerForm} key="register-form">
                    <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-5">
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={registerForm.control}
                          name="firstName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-semibold">Nombre</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Juan"
                                  autoComplete="given-name"
                                  className="h-11"
                                  data-testid="input-register-firstName"
                                  {...field}
                                  value={field.value || ""}
                                  onChange={(e) => field.onChange(e.target.value)}
                                />
                              </FormControl>
                              <FormMessage className="text-xs" />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={registerForm.control}
                          name="lastName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-semibold">Apellido</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Pérez"
                                  autoComplete="family-name"
                                  className="h-11"
                                  data-testid="input-register-lastName"
                                  {...field}
                                  value={field.value || ""}
                                  onChange={(e) => field.onChange(e.target.value)}
                                />
                              </FormControl>
                              <FormMessage className="text-xs" />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={registerForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-semibold">Email</FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="tu@email.com"
                                autoComplete="email"
                                className="h-11"
                                data-testid="input-register-email"
                                {...field}
                                value={field.value || ""}
                                onChange={(e) => field.onChange(e.target.value)}
                              />
                            </FormControl>
                            <FormMessage className="text-xs" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-semibold">Teléfono (opcional)</FormLabel>
                            <FormControl>
                              <Input
                                type="tel"
                                placeholder="+34 600 000 000"
                                autoComplete="tel"
                                className="h-11"
                                data-testid="input-register-phone"
                                {...field}
                                value={field.value || ""}
                                onChange={(e) => field.onChange(e.target.value)}
                              />
                            </FormControl>
                            <FormMessage className="text-xs" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-semibold">Contraseña</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="••••••••"
                                autoComplete="new-password"
                                className="h-11"
                                data-testid="input-register-password"
                                {...field}
                                value={field.value || ""}
                                onChange={(e) => field.onChange(e.target.value)}
                              />
                            </FormControl>
                            <FormMessage className="text-xs" />
                          </FormItem>
                        )}
                      />
                      <Button
                        type="submit"
                        className="w-full h-12 text-base font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
                        disabled={registerMutation.isPending}
                        data-testid="button-register"
                      >
                        {registerMutation.isPending ? "Creando cuenta..." : "Crear Cuenta"}
                      </Button>
                    </form>
                  </Form>
                )}
                
                <div className="mt-6 text-center border-t pt-6">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    {isLogin ? "¿No tienes cuenta?" : "¿Ya tienes cuenta?"}
                  </p>
                  <Button
                    variant="link"
                    className="text-base font-semibold text-primary hover:text-primary/80"
                    onClick={() => {
                      console.log('[AUTH DEBUG] Toggling auth mode from', isLogin ? 'login' : 'register', 'to', !isLogin ? 'login' : 'register');
                      setIsLogin(!isLogin);
                    }}
                    data-testid="button-toggle-auth-mode"
                  >
                    {isLogin 
                      ? "Regístrate aquí" 
                      : "Inicia sesión aquí"
                    }
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right side - Hero Section */}
          <div className="hidden lg:block">
            <div className="text-center">
              <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-6">
                iPhones reacondicionados para momentos duraderos
              </h2>
              <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
                Descubre la mejor selección de iPhones reacondicionados con garantía de 12 meses.
                Compra, vende e intercambia de forma segura y sostenible.
              </p>
              
              <div className="grid grid-cols-2 gap-6 max-w-lg mx-auto">
                <div className="text-center">
                  <div className="bg-blue-100 dark:bg-blue-900 rounded-full p-4 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
                    <Smartphone className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                  </div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">Calidad Garantizada</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Todos nuestros dispositivos pasan rigurosas pruebas</p>
                </div>
                
                <div className="text-center">
                  <div className="bg-green-100 dark:bg-green-900 rounded-full p-4 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
                    <Shield className="w-8 h-8 text-green-600 dark:text-green-400" />
                  </div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">12 Meses Garantía</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Cobertura completa para tu tranquilidad</p>
                </div>
                
                <div className="text-center">
                  <div className="bg-purple-100 dark:bg-purple-900 rounded-full p-4 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
                    <Recycle className="w-8 h-8 text-purple-600 dark:text-purple-400" />
                  </div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">Sostenible</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Contribuye a la economía circular</p>
                </div>
                
                <div className="text-center">
                  <div className="bg-orange-100 dark:bg-orange-900 rounded-full p-4 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
                    <Users className="w-8 h-8 text-orange-600 dark:text-orange-400" />
                  </div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">Comunidad</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Miles de usuarios satisfechos</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
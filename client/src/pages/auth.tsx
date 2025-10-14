// ElefanteRefurb Authentication Page - from javascript_auth_all_persistance integration
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Redirect } from "wouter";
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

  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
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
  });

  // Reset forms when toggling between login/register modes
  useEffect(() => {
    console.log('[AUTH DEBUG] Mode changed to:', isLogin ? 'login' : 'register');
    
    if (isLogin) {
      // Reset login form to clear any residual values
      loginForm.reset({
        email: "",
        password: "",
      });
      console.log('[AUTH DEBUG] Login form reset. Current values:', loginForm.getValues());
    } else {
      // Reset register form to clear any residual values
      registerForm.reset({
        email: "",
        password: "",
        firstName: "",
        lastName: "",
        phone: "",
      });
      console.log('[AUTH DEBUG] Register form reset. Current values:', registerForm.getValues());
    }
  }, [isLogin, loginForm, registerForm]);

  // Debug form values on every render
  console.log('[AUTH DEBUG] Current form values:');
  console.log('  - Login form:', loginForm.getValues());
  console.log('  - Register form:', registerForm.getValues());
  console.log('  - Current mode:', isLogin ? 'login' : 'register');

  const onLoginSubmit = (data: LoginFormData) => {
    loginMutation.mutate(data);
  };

  const onRegisterSubmit = (data: RegisterFormData) => {
    registerMutation.mutate(data);
  };

  // Redirect if already logged in (after all hooks)
  if (user) {
    return <Redirect to="/" />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-2 gap-8 items-center min-h-screen">
          {/* Left side - Authentication Form */}
          <div className="w-full max-w-md mx-auto lg:mx-0">
            <div className="text-center mb-8">
                            <div className="flex items-center justify-center mb-4">
                <div className="w-20 h-20 rounded-full overflow-hidden bg-white dark:bg-gray-800 shadow-lg flex items-center justify-center p-2">
                  <img src={logoElefante} alt="ElefanteRefurb Logo" className="w-full h-full object-cover" />
                </div>
              </div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                ElefanteRefurb
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                {isLogin ? "Bienvenido de vuelta" : "Únete a nosotros"}
              </p>
            </div>

            <Card data-testid="auth-card">
              <CardHeader>
                <CardTitle>
                  {isLogin ? "Iniciar Sesión" : "Crear Cuenta"}
                </CardTitle>
                <CardDescription>
                  {isLogin 
                    ? "Accede a tu cuenta para gestionar tus pedidos y intercambios"
                    : "Crea tu cuenta para comenzar a comprar y vender iPhones reacondicionados"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLogin ? (
                  <Form {...loginForm}>
                    <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                      <FormField
                        control={loginForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="tu@email.com"
                                data-testid="input-login-email"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={loginForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Contraseña</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="••••••••"
                                data-testid="input-login-password"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button
                        type="submit"
                        className="w-full"
                        disabled={loginMutation.isPending}
                        data-testid="button-login"
                      >
                        {loginMutation.isPending ? "Iniciando..." : "Iniciar Sesión"}
                      </Button>
                    </form>
                  </Form>
                ) : (
                  <Form {...registerForm}>
                    <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={registerForm.control}
                          name="firstName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Nombre</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Juan"
                                  data-testid="input-register-firstName"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={registerForm.control}
                          name="lastName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Apellido</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Pérez"
                                  data-testid="input-register-lastName"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={registerForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="tu@email.com"
                                data-testid="input-register-email"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Teléfono (opcional)</FormLabel>
                            <FormControl>
                              <Input
                                type="tel"
                                placeholder="+34 600 000 000"
                                data-testid="input-register-phone"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Contraseña</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="••••••••"
                                data-testid="input-register-password"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button
                        type="submit"
                        className="w-full"
                        disabled={registerMutation.isPending}
                        data-testid="button-register"
                      >
                        {registerMutation.isPending ? "Creando..." : "Crear Cuenta"}
                      </Button>
                    </form>
                  </Form>
                )}
                
                <div className="mt-4 text-center">
                  <Button
                    variant="link"
                    onClick={() => {
                      console.log('[AUTH DEBUG] Toggling auth mode from', isLogin ? 'login' : 'register', 'to', !isLogin ? 'login' : 'register');
                      setIsLogin(!isLogin);
                    }}
                    data-testid="button-toggle-auth-mode"
                  >
                    {isLogin 
                      ? "¿No tienes cuenta? Regístrate" 
                      : "¿Ya tienes cuenta? Inicia sesión"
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
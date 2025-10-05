// ElefanteRefurb Authentication System - from javascript_auth_all_persistance integration
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser, insertUserSchema } from "@shared/schema";
import { z } from "zod";

// Server-side registration schema with password and email validation
const registerSchema = insertUserSchema
  .extend({
    email: z.string().email("Introduce un email válido"),
    password: z
      .string()
      .min(6, "La contraseña debe tener al menos 6 caracteres"),
    firstName: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
    lastName: z.string().min(2, "El apellido debe tener al menos 2 caracteres"),
  })
  .omit({ passwordHash: true });

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

const scryptAsync = promisify(scrypt);

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export function setupAuth(app: Express) {
  // Secure session secret handling
  const sessionSecret =
    process.env.SESSION_SECRET ||
    (process.env.NODE_ENV === "production"
      ? (() => {
          throw new Error("SESSION_SECRET is required in production");
        })()
      : "dev-secret-change-in-production");

  const sessionSettings: session.SessionOptions = {
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: {
      secure: process.env.NODE_ENV === "production", // Enable secure cookies in production
      httpOnly: true,
      sameSite: "lax", // CSRF protection
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  // Use email instead of username for ElefanteRefurb
  passport.use(
    new LocalStrategy(
      { usernameField: "email" }, // Configure passport to use email field
      async (email, password, done) => {
        try {
          console.log("Login attempt for email:", email);
          const user = await storage.getUserByEmail(email);
          if (!user) {
            console.log("User not found for email:", email);
            return done(null, false);
          }

          const passwordValid = await comparePasswords(
            password,
            user.passwordHash,
          );
          console.log("Password validation result:", passwordValid);

          if (!passwordValid) {
            console.log("Password validation failed for user:", email);
            return done(null, false);
          }

          console.log("Login successful for user:", email);
          return done(null, user);
        } catch (error) {
          console.error("Login error:", error);
          return done(error);
        }
      },
    ),
  );

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  // Registration endpoint
  app.post("/api/register", async (req, res, next) => {
    try {
      // Validate request body using Zod schema
      const validatedData = registerSchema.parse(req.body);
      const { email, password, firstName, lastName, phone } = validatedData;

      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res
          .status(400)
          .json({ message: "Ya existe un usuario con este email" });
      }

      const user = await storage.createUser({
        email,
        passwordHash: await hashPassword(password),
        firstName,
        lastName,
        phone: phone || null,
      });

      // Regenerate session before login for security
      req.session.regenerate((err) => {
        if (err) return next(err);

        req.login(user, (loginErr) => {
          if (loginErr) return next(loginErr);
          // Don't send password hash to client
          const { passwordHash, ...userWithoutPassword } = user;
          res.status(201).json(userWithoutPassword);
        });
      });
    } catch (error) {
      console.error("Registration error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Datos de registro inválidos",
          errors: error.errors.map((err) => ({
            field: err.path.join("."),
            message: err.message,
          })),
        });
      }
      next(error);
    }
  });

  // Login endpoint
  app.post("/api/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: SelectUser | false) => {
      if (err) return next(err);
      if (!user) {
        return res
          .status(401)
          .json({ message: "Email o contraseña incorrectos" });
      }

      // Regenerate session before login for security
      req.session.regenerate((err) => {
        if (err) return next(err);

        req.login(user, (loginErr) => {
          if (loginErr) return next(loginErr);
          // Don't send password hash to client
          const { passwordHash, ...userWithoutPassword } = user;
          res.status(200).json(userWithoutPassword);
        });
      });
    })(req, res, next);
  });

  // Logout endpoint
  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);

      // Destroy session for complete logout
      req.session.destroy((destroyErr) => {
        if (destroyErr) return next(destroyErr);
        res.sendStatus(200);
      });
    });
  });

  // Get current user endpoint
  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    // Don't send password hash to client
    const { passwordHash, ...userWithoutPassword } = req.user!;
    res.json(userWithoutPassword);
  });
}

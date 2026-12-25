import { z } from "zod";

// Convierte un schema de zod en una función `validate` de Formik.
export function zodValidator<T extends z.ZodTypeAny>(schema: T) {
  return (values: unknown) => {
    const result = schema.safeParse(values);
    if (result.success) return {};
    return Object.fromEntries(result.error.issues.map((i) => [i.path.join("."), i.message]));
  };
}

// ----- Auth -----
export const loginSchema = z.object({
  email: z.string().email("Correo inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});

export const registerSchema = loginSchema.extend({
  name: z.string().min(2, "Mínimo 2 caracteres"),
});

// ----- Predicter -----
export function predictSchemaFor(mode: "absolute" | "relative") {
  return z.object({
    value: z.coerce
      .number()
      .refine(
        (n) => (mode === "absolute" ? n > 0 : n !== 0),
        mode === "absolute" ? "El precio debe ser mayor a 0" : "El movimiento no puede ser 0",
      ),
    hours: z.coerce
      .number()
      .positive("Debe ser mayor a 0")
      .max(720, "Máximo 720 horas (30 días)"),
  });
}

// ----- Calculadora OCO -----
export const calculatorSchema = z.object({
  capital: z.coerce.number().positive("Debe ser mayor a 0"),
  entry: z.coerce.number().positive("Debe ser mayor a 0"),
  support2: z.coerce.number().positive("Debe ser mayor a 0"),
  stop: z.coerce.number().positive("Debe ser mayor a 0"),
});

// ----- Backtesting -----
export const backtestSchema = z.object({
  symbol: z.string().min(1, "Elegí un activo"),
  tp: z.coerce.number().positive("Debe ser mayor a 0"),
  sl: z.coerce.number().positive("Debe ser mayor a 0"),
});

// ----- Trading (órdenes) -----
export const orderSchema = z
  .object({
    side: z.enum(["buy", "sell"]),
    type: z.enum(["market", "limit", "stop", "tp"]),
    price: z.coerce.number().optional(),
    amount: z.coerce.number().positive("Debe ser mayor a 0"),
  })
  .superRefine((val, ctx) => {
    if (val.type !== "market" && (!val.price || val.price <= 0)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Precio requerido", path: ["price"] });
    }
  });

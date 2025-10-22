/**
 * Financing Service - Sistema de Financiación/Micropagos
 * 
 * Permite vender productos a crédito con:
 * - Planes de financiación flexibles (3, 6, 12, 18, 24 meses)
 * - Cálculo automático de cuotas e intereses
 * - Aprobación/rechazo de créditos
 * - Tracking de pagos y deuda
 * - Notificaciones de vencimiento
 * - Sistema de mora y penalizaciones
 */

import type { IStorage } from "./storage";

export interface FinancingPlan {
  id: string;
  name: string;
  months: number;
  interestRate: number; // Tasa de interés anual (ej: 12.5 = 12.5%)
  minAmount: number; // Monto mínimo para solicitar financiación
  maxAmount: number; // Monto máximo financiable
  downPaymentPercentage: number; // % de enganche requerido
  isActive: boolean;
}

export interface FinancingApplication {
  id: string;
  orderId: string;
  userId?: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  
  // Datos financieros
  totalAmount: number; // Monto total a financiar
  downPayment: number; // Enganche pagado
  financedAmount: number; // Monto financiado (totalAmount - downPayment)
  planId: string;
  months: number;
  interestRate: number;
  monthlyPayment: number; // Cuota mensual
  totalWithInterest: number; // Total a pagar con intereses
  
  // Estado
  status: 'pending' | 'approved' | 'rejected' | 'active' | 'completed' | 'defaulted';
  approvedAt?: Date;
  rejectedAt?: Date;
  rejectionReason?: string;
  completedAt?: Date;
  
  // Información del cliente para evaluación crediticia
  monthlyIncome?: number;
  employmentStatus?: string; // employed, self-employed, unemployed, student
  employmentYears?: number;
  currentDebts?: number;
  creditScore?: number; // Si se tiene acceso a buró de crédito
  addressProof?: string; // URL del documento
  incomeProof?: string; // URL del documento
  identification?: string; // URL de INE/DNI
  
  // Metadata
  notes?: string;
  adminNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface FinancingPayment {
  id: string;
  financingId: string;
  paymentNumber: number; // Número de cuota (1, 2, 3...)
  dueDate: Date;
  amount: number; // Monto de la cuota
  paidAmount: number;
  status: 'pending' | 'paid' | 'late' | 'defaulted';
  paidAt?: Date;
  lateFee: number; // Recargo por mora
  paymentMethod?: string;
  transactionId?: string;
  notes?: string;
  createdAt: Date;
}

// Planes de financiación predefinidos
export const FINANCING_PLANS: FinancingPlan[] = [
  {
    id: 'plan-3m',
    name: '3 meses sin intereses',
    months: 3,
    interestRate: 0,
    minAmount: 200,
    maxAmount: 2000,
    downPaymentPercentage: 10,
    isActive: true,
  },
  {
    id: 'plan-6m',
    name: '6 meses con 9% anual',
    months: 6,
    interestRate: 9.0,
    minAmount: 300,
    maxAmount: 3000,
    downPaymentPercentage: 15,
    isActive: true,
  },
  {
    id: 'plan-12m',
    name: '12 meses con 12% anual',
    months: 12,
    interestRate: 12.0,
    minAmount: 500,
    maxAmount: 5000,
    downPaymentPercentage: 20,
    isActive: true,
  },
  {
    id: 'plan-18m',
    name: '18 meses con 15% anual',
    months: 18,
    interestRate: 15.0,
    minAmount: 800,
    maxAmount: 8000,
    downPaymentPercentage: 20,
    isActive: true,
  },
  {
    id: 'plan-24m',
    name: '24 meses con 18% anual',
    months: 24,
    interestRate: 18.0,
    minAmount: 1000,
    maxAmount: 10000,
    downPaymentPercentage: 25,
    isActive: true,
  },
];

export class FinancingService {
  // Recargo por mora: 5% de la cuota por cada día de retraso (hasta 30 días)
  private static LATE_FEE_PERCENTAGE = 0.05;
  private static MAX_LATE_DAYS = 30;

  constructor(private storage: IStorage) {}

  /**
   * Calcula la cuota mensual usando la fórmula de amortización francesa
   */
  static calculateMonthlyPayment(
    principal: number,
    annualInterestRate: number,
    months: number
  ): number {
    if (annualInterestRate === 0) {
      return principal / months;
    }

    const monthlyRate = annualInterestRate / 100 / 12;
    const payment =
      (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
      (Math.pow(1 + monthlyRate, months) - 1);

    return Math.round(payment * 100) / 100;
  }

  /**
   * Calcula el total a pagar con intereses
   */
  static calculateTotalWithInterest(monthlyPayment: number, months: number): number {
    return Math.round(monthlyPayment * months * 100) / 100;
  }

  /**
   * Obtiene planes de financiación disponibles para un monto
   */
  getAvailablePlans(amount: number): FinancingPlan[] {
    return FINANCING_PLANS.filter(
      (plan) =>
        plan.isActive &&
        amount >= plan.minAmount &&
        amount <= plan.maxAmount
    );
  }

  /**
   * Calcula el enganche mínimo requerido
   */
  calculateDownPayment(totalAmount: number, planId: string): number {
    const plan = FINANCING_PLANS.find((p) => p.id === planId);
    if (!plan) throw new Error('Plan de financiación no encontrado');

    return Math.round(totalAmount * (plan.downPaymentPercentage / 100) * 100) / 100;
  }

  /**
   * Crea una cotización de financiación
   */
  async createQuote(
    totalAmount: number,
    planId: string
  ): Promise<{
    plan: FinancingPlan;
    totalAmount: number;
    downPayment: number;
    financedAmount: number;
    monthlyPayment: number;
    totalWithInterest: number;
    totalInterest: number;
    savings: number; // Ahorro vs pago de contado
  }> {
    const plan = FINANCING_PLANS.find((p) => p.id === planId);
    if (!plan) {
      throw new Error('Plan de financiación no encontrado');
    }

    if (totalAmount < plan.minAmount || totalAmount > plan.maxAmount) {
      throw new Error(
        `El monto debe estar entre ${plan.minAmount} y ${plan.maxAmount} para este plan`
      );
    }

    const downPayment = this.calculateDownPayment(totalAmount, planId);
    const financedAmount = totalAmount - downPayment;
    const monthlyPayment = FinancingService.calculateMonthlyPayment(
      financedAmount,
      plan.interestRate,
      plan.months
    );
    const totalWithInterest = FinancingService.calculateTotalWithInterest(
      monthlyPayment,
      plan.months
    );
    const totalInterest = totalWithInterest - financedAmount;
    const savings = 0; // Esto podría compararse con el precio original

    return {
      plan,
      totalAmount,
      downPayment,
      financedAmount,
      monthlyPayment,
      totalWithInterest,
      totalInterest,
      savings,
    };
  }

  /**
   * Evalúa automáticamente una solicitud de crédito
   * Este es un sistema básico - en producción se integraría con un buró de crédito
   */
  private evaluateCreditApplication(application: Partial<FinancingApplication>): {
    approved: boolean;
    score: number;
    reason?: string;
  } {
    let score = 0;

    // 1. Ingreso mensual (30 puntos máximo)
    if (application.monthlyIncome) {
      const monthlyPayment = application.monthlyPayment || 0;
      const incomeRatio = monthlyPayment / application.monthlyIncome;

      if (incomeRatio < 0.3) score += 30; // Menos del 30% del ingreso
      else if (incomeRatio < 0.4) score += 20;
      else if (incomeRatio < 0.5) score += 10;
      else {
        return {
          approved: false,
          score,
          reason: 'La cuota mensual excede el 50% del ingreso declarado',
        };
      }
    } else {
      score += 15; // Si no proporciona ingreso, damos beneficio parcial
    }

    // 2. Empleo (25 puntos máximo)
    if (application.employmentStatus === 'employed' && (application.employmentYears || 0) >= 2) {
      score += 25;
    } else if (application.employmentStatus === 'self-employed' && (application.employmentYears || 0) >= 3) {
      score += 20;
    } else if (application.employmentStatus === 'employed') {
      score += 15;
    } else if (application.employmentStatus === 'student') {
      score += 5;
    }

    // 3. Deudas actuales (20 puntos máximo)
    if (application.currentDebts !== undefined) {
      const debtRatio = application.monthlyIncome
        ? application.currentDebts / application.monthlyIncome
        : 1;

      if (debtRatio < 0.3) score += 20;
      else if (debtRatio < 0.5) score += 15;
      else if (debtRatio < 0.7) score += 10;
      else {
        return {
          approved: false,
          score,
          reason: 'Nivel de endeudamiento muy alto',
        };
      }
    } else {
      score += 10; // Beneficio parcial si no declara deudas
    }

    // 4. Credit score si disponible (25 puntos máximo)
    if (application.creditScore) {
      if (application.creditScore >= 700) score += 25;
      else if (application.creditScore >= 650) score += 20;
      else if (application.creditScore >= 600) score += 15;
      else if (application.creditScore >= 550) score += 10;
      else {
        return {
          approved: false,
          score,
          reason: 'Historial crediticio insuficiente',
        };
      }
    } else {
      score += 12; // Beneficio parcial
    }

    // Decisión: se requiere score >= 70 para aprobar
    const approved = score >= 70;

    return {
      approved,
      score,
      reason: approved
        ? undefined
        : 'El puntaje crediticio no alcanza el mínimo requerido (70 puntos)',
    };
  }

  /**
   * Procesa una solicitud de financiación
   */
  async submitApplication(
    application: Omit<FinancingApplication, 'id' | 'status' | 'createdAt' | 'updatedAt'>
  ): Promise<FinancingApplication> {
    // Validar plan
    const plan = FINANCING_PLANS.find((p) => p.id === application.planId);
    if (!plan) {
      throw new Error('Plan de financiación no válido');
    }

    // Validar montos
    if (application.financedAmount < plan.minAmount) {
      throw new Error(`El monto financiado debe ser al menos ${plan.minAmount}`);
    }

    // Evaluar solicitud
    const evaluation = this.evaluateCreditApplication(application);

    const newApplication: FinancingApplication = {
      ...application,
      id: `fin-${Date.now()}`,
      status: evaluation.approved ? 'approved' : 'pending', // Auto-aprobación si cumple criterios
      approvedAt: evaluation.approved ? new Date() : undefined,
      adminNotes: `Score automático: ${evaluation.score}/100. ${evaluation.reason || 'Aprobado automáticamente'}`,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    console.log(
      `📝 Solicitud de financiación creada: ${newApplication.id} - Estado: ${newApplication.status}`
    );

    return newApplication;
  }

  /**
   * Genera el calendario de pagos
   */
  generatePaymentSchedule(financing: FinancingApplication): FinancingPayment[] {
    const payments: FinancingPayment[] = [];
    let currentDate = financing.approvedAt || financing.createdAt;

    for (let i = 1; i <= financing.months; i++) {
      // Siguiente mes, mismo día
      currentDate = new Date(currentDate);
      currentDate.setMonth(currentDate.getMonth() + 1);

      payments.push({
        id: `${financing.id}-payment-${i}`,
        financingId: financing.id,
        paymentNumber: i,
        dueDate: new Date(currentDate),
        amount: financing.monthlyPayment,
        paidAmount: 0,
        status: 'pending',
        lateFee: 0,
        createdAt: new Date(),
      });
    }

    return payments;
  }

  /**
   * Registra un pago
   */
  async recordPayment(
    paymentId: string,
    amount: number,
    paymentMethod: string,
    transactionId: string
  ): Promise<{
    success: boolean;
    payment?: FinancingPayment;
    error?: string;
  }> {
    // En producción esto consultaría la base de datos
    // Por ahora es una implementación de ejemplo

    console.log(`💳 Pago registrado: ${paymentId} - Monto: ${amount} - Método: ${paymentMethod}`);

    return {
      success: true,
      payment: {
        id: paymentId,
        financingId: 'example',
        paymentNumber: 1,
        dueDate: new Date(),
        amount: amount,
        paidAmount: amount,
        status: 'paid',
        paidAt: new Date(),
        lateFee: 0,
        paymentMethod,
        transactionId,
        createdAt: new Date(),
      },
    };
  }

  /**
   * Calcula recargos por mora
   */
  calculateLateFee(payment: FinancingPayment, currentDate: Date = new Date()): number {
    if (payment.status === 'paid' || payment.dueDate > currentDate) {
      return 0;
    }

    const daysLate = Math.floor(
      (currentDate.getTime() - payment.dueDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysLate <= 0) return 0;

    const effectiveDays = Math.min(daysLate, FinancingService.MAX_LATE_DAYS);
    const lateFee = payment.amount * FinancingService.LATE_FEE_PERCENTAGE * effectiveDays;

    return Math.round(lateFee * 100) / 100;
  }

  /**
   * Obtiene el estado de un financiamiento
   */
  async getFinancingStatus(financingId: string): Promise<{
    financing: FinancingApplication;
    payments: FinancingPayment[];
    totalPaid: number;
    totalPending: number;
    nextPaymentDue?: FinancingPayment;
    overduePayments: FinancingPayment[];
    isLate: boolean;
  }> {
    // En producción esto consultaría la base de datos
    // Esta es una implementación de ejemplo

    throw new Error('Not implemented - Requiere integración con base de datos');
  }

  /**
   * Actualiza el orderId de una financiación existente
   */
  async updateFinancingOrderId(financingId: string, orderId: string): Promise<void> {
    try {
      // Simple implementation using in-memory storage pattern
      // In a real implementation this would update the database
      console.log(`Updating financing ${financingId} with order ID: ${orderId}`);
      
      // Para la implementación de demostración, asumimos que se actualiza correctamente
      // En producción esto haría: UPDATE financing_applications SET orderId = ? WHERE id = ?
    } catch (error) {
      console.error(`Error updating financing ${financingId} with order ID:`, error);
      throw error;
    }
  }
}

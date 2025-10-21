-- Migration: Add Financing Tables
-- Date: 2025-10-21
-- Description: Agregar tablas para sistema de financiación/micropagos

-- Tabla de solicitudes de financiación
CREATE TABLE IF NOT EXISTS financing_applications (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::VARCHAR,
  order_id VARCHAR REFERENCES orders(id),
  user_id VARCHAR REFERENCES users(id),
  customer_email TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  
  -- Datos financieros
  total_amount DECIMAL(10,2) NOT NULL,
  down_payment DECIMAL(10,2) NOT NULL,
  financed_amount DECIMAL(10,2) NOT NULL,
  plan_id VARCHAR(50) NOT NULL,
  months INTEGER NOT NULL,
  interest_rate DECIMAL(5,2) NOT NULL,
  monthly_payment DECIMAL(10,2) NOT NULL,
  total_with_interest DECIMAL(10,2) NOT NULL,
  
  -- Estado
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'active', 'completed', 'defaulted')),
  approved_at TIMESTAMP,
  rejected_at TIMESTAMP,
  rejection_reason TEXT,
  completed_at TIMESTAMP,
  
  -- Información crediticia del cliente
  monthly_income DECIMAL(10,2),
  employment_status VARCHAR(50),
  employment_years INTEGER,
  current_debts DECIMAL(10,2),
  credit_score INTEGER,
  address_proof TEXT,
  income_proof TEXT,
  identification TEXT,
  
  -- Notas
  notes TEXT,
  admin_notes TEXT,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Tabla de pagos de financiación
CREATE TABLE IF NOT EXISTS financing_payments (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::VARCHAR,
  financing_id VARCHAR NOT NULL REFERENCES financing_applications(id) ON DELETE CASCADE,
  payment_number INTEGER NOT NULL,
  due_date TIMESTAMP NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  paid_amount DECIMAL(10,2) DEFAULT 0 NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'late', 'defaulted')),
  paid_at TIMESTAMP,
  late_fee DECIMAL(10,2) DEFAULT 0 NOT NULL,
  payment_method VARCHAR(50),
  transaction_id VARCHAR(200),
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Índices para mejorar performance
CREATE INDEX IF NOT EXISTS idx_financing_applications_user ON financing_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_financing_applications_order ON financing_applications(order_id);
CREATE INDEX IF NOT EXISTS idx_financing_applications_status ON financing_applications(status);
CREATE INDEX IF NOT EXISTS idx_financing_applications_created ON financing_applications(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_financing_payments_financing ON financing_payments(financing_id);
CREATE INDEX IF NOT EXISTS idx_financing_payments_status ON financing_payments(status);
CREATE INDEX IF NOT EXISTS idx_financing_payments_due_date ON financing_payments(due_date);
CREATE INDEX IF NOT EXISTS idx_financing_payments_payment_number ON financing_payments(financing_id, payment_number);

-- Trigger para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_financing_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER financing_applications_updated_at
  BEFORE UPDATE ON financing_applications
  FOR EACH ROW
  EXECUTE FUNCTION update_financing_updated_at();

-- Comentarios en las tablas
COMMENT ON TABLE financing_applications IS 'Solicitudes de financiación para compras a crédito';
COMMENT ON TABLE financing_payments IS 'Calendario y tracking de pagos mensuales de financiación';

COMMENT ON COLUMN financing_applications.plan_id IS 'ID del plan de financiación (3m, 6m, 12m, 18m, 24m)';
COMMENT ON COLUMN financing_applications.interest_rate IS 'Tasa de interés anual en porcentaje';
COMMENT ON COLUMN financing_applications.credit_score IS 'Score crediticio del cliente (opcional)';
COMMENT ON COLUMN financing_payments.late_fee IS 'Recargo por mora calculado automáticamente';

-- Views útiles
CREATE OR REPLACE VIEW financing_summary AS
SELECT 
  fa.id,
  fa.customer_name,
  fa.customer_email,
  fa.status,
  fa.total_amount,
  fa.financed_amount,
  fa.months,
  fa.monthly_payment,
  COUNT(fp.id) as total_payments,
  COUNT(CASE WHEN fp.status = 'paid' THEN 1 END) as paid_payments,
  COUNT(CASE WHEN fp.status = 'late' THEN 1 END) as late_payments,
  COALESCE(SUM(fp.paid_amount), 0) as total_paid,
  COALESCE(SUM(CASE WHEN fp.status != 'paid' THEN fp.amount ELSE 0 END), 0) as total_pending,
  MIN(CASE WHEN fp.status = 'pending' THEN fp.due_date END) as next_payment_due,
  fa.created_at,
  fa.completed_at
FROM financing_applications fa
LEFT JOIN financing_payments fp ON fa.id = fp.financing_id
GROUP BY fa.id;

COMMENT ON VIEW financing_summary IS 'Vista resumen del estado de financiaciones';

-- Grant permissions (ajustar según sea necesario)
-- GRANT SELECT, INSERT, UPDATE ON financing_applications TO app_user;
-- GRANT SELECT, INSERT, UPDATE ON financing_payments TO app_user;
-- GRANT SELECT ON financing_summary TO app_user;

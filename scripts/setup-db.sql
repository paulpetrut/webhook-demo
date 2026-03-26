-- Webhook Demo: Credit Application Database Setup
-- Run: psql -d webhook_demo -f scripts/setup-db.sql

-- Create the database (run this manually first if needed):
-- CREATE DATABASE webhook_demo;

-- Drop existing objects for clean re-runs
DROP TRIGGER IF EXISTS trg_status_change ON credit_applications;
DROP FUNCTION IF EXISTS notify_status_change();
DROP TABLE IF EXISTS credit_applications;

-- Credit applications table
CREATE TABLE credit_applications (
  id              SERIAL PRIMARY KEY,
  applicant_name  TEXT NOT NULL,
  amount          NUMERIC(12, 2) NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Trigger function: notify on status change via pg_notify
CREATE OR REPLACE FUNCTION notify_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    NEW.updated_at = now();
    PERFORM pg_notify(
      'status_change',
      json_build_object(
        'id',         NEW.id,
        'applicant_name', NEW.applicant_name,
        'amount',     NEW.amount,
        'old_status', OLD.status,
        'new_status', NEW.status,
        'updated_at', NEW.updated_at
      )::text
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- BEFORE UPDATE trigger so we can modify NEW.updated_at
CREATE TRIGGER trg_status_change
  BEFORE UPDATE ON credit_applications
  FOR EACH ROW
  EXECUTE FUNCTION notify_status_change();

-- Seed data
INSERT INTO credit_applications (applicant_name, amount) VALUES
  ('Alice Johnson',   15000.00),
  ('Bob Martinez',    32500.00),
  ('Carol Williams',   8750.00),
  ('David Chen',      45000.00),
  ('Eva Nakamura',    21000.00);

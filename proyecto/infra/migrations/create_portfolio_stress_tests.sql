-- Migration: Create portfolio_stress_tests table
-- Date: 2026-07-07

CREATE TABLE IF NOT EXISTS public.portfolio_stress_tests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    portfolio_id UUID NOT NULL REFERENCES public.portfolios(id) ON DELETE CASCADE,
    name TEXT,
    scenarios JSONB NOT NULL,
    results JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar RLS
ALTER TABLE public.portfolio_stress_tests ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS:
-- El usuario solo puede ver, borrar o insertar sus propios tests de estrés
CREATE POLICY select_own_stress_tests ON public.portfolio_stress_tests
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY insert_own_stress_tests ON public.portfolio_stress_tests
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY delete_own_stress_tests ON public.portfolio_stress_tests
    FOR DELETE USING (auth.uid() = user_id);

-- Índices de performance
CREATE INDEX IF NOT EXISTS idx_portfolio_stress_tests_user_id ON public.portfolio_stress_tests(user_id);
CREATE INDEX IF NOT EXISTS idx_portfolio_stress_tests_portfolio_id ON public.portfolio_stress_tests(portfolio_id);
CREATE INDEX IF NOT EXISTS idx_portfolio_stress_tests_created_at ON public.portfolio_stress_tests(created_at DESC);

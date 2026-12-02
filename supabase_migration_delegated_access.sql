-- ============================================================
-- DELEGATED ACCESS CONTROL FOR SALES & COMMISSIONS + EXPENSES
-- ============================================================

-- 1. Add delegated permission flags to profiles
alter table public.profiles
  add column if not exists can_view_sales_admin boolean not null default false,
  add column if not exists can_manage_expenses boolean not null default false;

-- 2. Sync RLS on project_commissions for delegated Sales & Commissions admins
drop policy if exists "Admins manage all project commissions" on public.project_commissions;
create policy "Admins manage all project commissions" on public.project_commissions
  for all using (
    is_admin()
    or exists (
      select 1 from public.profiles
      where id = auth.uid() and can_view_sales_admin = true
    )
  );

-- 3. Sync RLS on commission_payments for delegated Sales & Commissions admins
drop policy if exists "Admins manage all commission payments" on public.commission_payments;
create policy "Admins manage all commission payments" on public.commission_payments
  for all using (
    is_admin()
    or exists (
      select 1 from public.profiles
      where id = auth.uid() and can_view_sales_admin = true
    )
  );

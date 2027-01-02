-- Fresh projects may omit default service_role privileges. Server-validated
-- redemption needs SELECT for ON CONFLICT as well as INSERT and UPDATE.
grant select, insert, update on public.entitlements to service_role;

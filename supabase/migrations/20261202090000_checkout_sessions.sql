-- =============================================================================
-- Payments with Bachs (self-serve step 8).
--
-- attach_checkout: after the server creates a Bachs checkout session for an
--   order, it records the session id on the order (the couple's own pending
--   order only). The payment is later confirmed against this session.
-- complete_order: the public entry point to private.complete_order for
--   trusted server code. Only the service role may call it; the server calls
--   it after asking Bachs itself whether the session is paid.
-- =============================================================================

create function public.attach_checkout(p_order uuid, p_checkout text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_checkout is null or p_checkout !~ '^[A-Za-z0-9_-]{6,120}$' then
    raise exception 'invalid_checkout';
  end if;
  update public.orders
  set provider_reference = p_checkout
  where id = p_order
    and user_id = (select auth.uid())
    and status = 'pending'
    and provider_reference is null;
  if not found then
    raise exception 'order_not_found';
  end if;
end;
$$;

revoke execute on function public.attach_checkout(uuid, text) from public, anon;
grant execute on function public.attach_checkout(uuid, text) to authenticated;

create function public.complete_order(
  p_order uuid,
  p_provider_reference text,
  p_amount_kobo integer,
  p_currency text,
  p_payload jsonb
)
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select private.complete_order(p_order, p_provider_reference, p_amount_kobo, p_currency, p_payload);
$$;

revoke execute on function public.complete_order(uuid, text, integer, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.complete_order(uuid, text, integer, text, jsonb) to service_role;

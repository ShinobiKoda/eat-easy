-- Paystack checkout link for an order, so a customer who closes the payment
-- page can resume paying. Written only by the server (service role).
alter table public.orders add column payment_url text;

-- Customers see their orders (incl. payment_url) through the existing select policy;
-- no client role can write orders, so nothing else changes.

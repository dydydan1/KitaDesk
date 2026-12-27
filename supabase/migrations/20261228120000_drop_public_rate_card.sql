-- Rate cards are now printed or saved as PDF, so anonymous visitors have nothing left to call.
-- The unused rate_card_slug and rate_card_is_published columns stay, so no saved data is destroyed.
drop function public.get_public_rate_card(text);

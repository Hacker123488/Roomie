-- =======================================================
-- ROOMIE SCHEMA RELATIONSHIP FIX
-- Run this in your Supabase SQL Editor to resolve "relation not found"
-- and "Could not find a relationship" errors in the front-end!
-- =======================================================

-- 1. Fix listings constraints
ALTER TABLE public.listings
  DROP CONSTRAINT IF EXISTS listings_user_id_fkey,
  ADD CONSTRAINT listings_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- 2. Fix reviews constraints
ALTER TABLE public.reviews
  DROP CONSTRAINT IF EXISTS reviews_reviewer_id_fkey,
  DROP CONSTRAINT IF EXISTS reviews_reviewee_id_fkey,
  ADD CONSTRAINT reviews_reviewer_id_fkey FOREIGN KEY (reviewer_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD CONSTRAINT reviews_reviewee_id_fkey FOREIGN KEY (reviewee_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- 3. Fix chats constraints
ALTER TABLE public.chats
  DROP CONSTRAINT IF EXISTS chats_user1_id_fkey,
  DROP CONSTRAINT IF EXISTS chats_user2_id_fkey,
  ADD CONSTRAINT chats_user1_id_fkey FOREIGN KEY (user1_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD CONSTRAINT chats_user2_id_fkey FOREIGN KEY (user2_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- 4. Fix messages constraints
ALTER TABLE public.messages
  DROP CONSTRAINT IF EXISTS messages_sender_id_fkey,
  ADD CONSTRAINT messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

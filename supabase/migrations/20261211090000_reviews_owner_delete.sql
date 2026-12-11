create policy "reviews owner delete" on public.reviews for delete using (user_id = (select auth.uid()));

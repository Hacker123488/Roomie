
CREATE POLICY "roomie photos: authenticated read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'roomie-photos');
CREATE POLICY "roomie photos: users upload own" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'roomie-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "roomie photos: users update own" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'roomie-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "roomie photos: users delete own" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'roomie-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

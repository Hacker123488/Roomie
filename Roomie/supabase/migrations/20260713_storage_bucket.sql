-- Create the storage bucket for roomie photos if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('roomie-photos', 'roomie-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Allow public access to all files in the bucket
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING (bucket_id = 'roomie-photos');

-- Allow authenticated users to upload files to the bucket
CREATE POLICY "Auth Insert"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'roomie-photos' AND 
    auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to update their own uploaded files
CREATE POLICY "Auth Update"
ON storage.objects FOR UPDATE
TO authenticated
USING (
    bucket_id = 'roomie-photos' AND 
    auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to delete their own uploaded files
CREATE POLICY "Auth Delete"
ON storage.objects FOR DELETE
TO authenticated
USING (
    bucket_id = 'roomie-photos' AND 
    auth.uid()::text = (storage.foldername(name))[1]
);

-- Create locations table for POIs in Seoul
CREATE TABLE IF NOT EXISTS public.locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL, -- e.g., restaurant, cafe, attraction
  address TEXT NOT NULL,
  latitude FLOAT NOT NULL,
  longitude FLOAT NOT NULL,
  phone_number TEXT,
  website TEXT,
  image_url TEXT,
  average_rating FLOAT DEFAULT 0,
  rating_count INTEGER DEFAULT 0,
  is_premium BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for locations - anyone can view
CREATE POLICY "locations_select_all"
  ON public.locations FOR SELECT
  USING (TRUE);

-- Only admins can insert (would require admin role in real app)
CREATE POLICY "locations_insert_admin"
  ON public.locations FOR INSERT
  WITH CHECK (FALSE); -- Disabled for now, enable via admin role

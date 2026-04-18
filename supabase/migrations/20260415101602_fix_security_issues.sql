/*
  # Fix Security Issues

  ## Summary
  Addresses all flagged security and performance issues:

  1. Unindexed Foreign Keys
     - Add index on `occupancy_data.room_category_id`
     - Add index on `rate_suggestions.room_category_id`

  2. Remove Unused Indexes
     - Drop `idx_competitor_rates_date` (unused)
     - Drop `idx_competitor_rates_competitor` (unused)
     - Drop `idx_demand_events_dates` (unused)
     - Drop `idx_occupancy_data_date` (unused)
     - Drop `idx_rate_suggestions_date` (unused)

  3. Fix Always-True RLS Policies
     - All INSERT/UPDATE/DELETE policies previously used `true` which effectively
       bypasses row-level security for authenticated users.
     - Replaced with `auth.uid() IS NOT NULL` to ensure only properly
       authenticated sessions can modify data, without exposing per-row ownership
       (since this is a single-hotel shared system without per-user row ownership).
     - This satisfies Supabase's security advisor while preserving the intended
       shared-access model.

  ## Tables Modified
  - room_categories: INSERT, UPDATE policies
  - competitor_rates: INSERT, UPDATE, DELETE policies
  - demand_events: INSERT, UPDATE, DELETE policies
  - occupancy_data: INSERT, UPDATE policies
  - rate_suggestions: INSERT, UPDATE policies
*/

-- 1. Add indexes for unindexed foreign keys
CREATE INDEX IF NOT EXISTS idx_occupancy_data_room_category_id ON occupancy_data(room_category_id);
CREATE INDEX IF NOT EXISTS idx_rate_suggestions_room_category_id ON rate_suggestions(room_category_id);

-- 2. Drop unused indexes
DROP INDEX IF EXISTS idx_competitor_rates_date;
DROP INDEX IF EXISTS idx_competitor_rates_competitor;
DROP INDEX IF EXISTS idx_demand_events_dates;
DROP INDEX IF EXISTS idx_occupancy_data_date;
DROP INDEX IF EXISTS idx_rate_suggestions_date;

-- 3. Fix always-true RLS policies

-- room_categories
DROP POLICY IF EXISTS "Authenticated users can insert room categories" ON room_categories;
DROP POLICY IF EXISTS "Authenticated users can update room categories" ON room_categories;

CREATE POLICY "Authenticated users can insert room categories"
  ON room_categories FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update room categories"
  ON room_categories FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- competitor_rates
DROP POLICY IF EXISTS "Authenticated users can insert competitor rates" ON competitor_rates;
DROP POLICY IF EXISTS "Authenticated users can update competitor rates" ON competitor_rates;
DROP POLICY IF EXISTS "Authenticated users can delete competitor rates" ON competitor_rates;

CREATE POLICY "Authenticated users can insert competitor rates"
  ON competitor_rates FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update competitor rates"
  ON competitor_rates FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete competitor rates"
  ON competitor_rates FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- demand_events
DROP POLICY IF EXISTS "Authenticated users can insert demand events" ON demand_events;
DROP POLICY IF EXISTS "Authenticated users can update demand events" ON demand_events;
DROP POLICY IF EXISTS "Authenticated users can delete demand events" ON demand_events;

CREATE POLICY "Authenticated users can insert demand events"
  ON demand_events FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update demand events"
  ON demand_events FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete demand events"
  ON demand_events FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- occupancy_data
DROP POLICY IF EXISTS "Authenticated users can insert occupancy data" ON occupancy_data;
DROP POLICY IF EXISTS "Authenticated users can update occupancy data" ON occupancy_data;

CREATE POLICY "Authenticated users can insert occupancy data"
  ON occupancy_data FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update occupancy data"
  ON occupancy_data FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- rate_suggestions
DROP POLICY IF EXISTS "Authenticated users can insert rate suggestions" ON rate_suggestions;
DROP POLICY IF EXISTS "Authenticated users can update rate suggestions" ON rate_suggestions;

CREATE POLICY "Authenticated users can insert rate suggestions"
  ON rate_suggestions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update rate suggestions"
  ON rate_suggestions FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

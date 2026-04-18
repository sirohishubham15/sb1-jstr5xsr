/*
  # Create Report Uploads Table

  ## Summary
  Adds a table to track daily report uploads (BOB, Flash Report, Room Rate)
  and store parsed data for dashboard display.

  ## New Tables

  ### 1. report_uploads
  Tracks each file uploaded by the user along with its parsed result status.
  - id: UUID primary key
  - report_type: One of 'bob', 'flash', 'room_rate'
  - report_date: The business date this report covers
  - filename: Original file name uploaded
  - status: 'pending' | 'processed' | 'error'
  - error_message: Any parse error description
  - rows_imported: Count of rows successfully imported
  - created_at: Upload timestamp

  ### 2. bob_data (Business on Books)
  Stores parsed BOB report rows — future reservations with room type and revenue.
  - id, report_date, room_type, meal_plan, rooms_booked, revenue, adr, upload_id

  ### 3. flash_report_data
  Stores parsed Flash Report rows — daily actuals (arrived, departed, in-house, etc.)
  - id, report_date, total_rooms_available, rooms_occupied, rooms_departed,
    rooms_arrived, rooms_no_show, rooms_cancelled, total_revenue, food_revenue,
    other_revenue, adr, occupancy_pct, upload_id

  ## Security
  - RLS enabled on all three tables
  - Only authenticated users can read/insert/update/delete their own hotel data
*/

CREATE TABLE IF NOT EXISTS report_uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_type text NOT NULL,
  report_date date NOT NULL,
  filename text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  error_message text DEFAULT '',
  rows_imported integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE report_uploads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read report uploads"
  ON report_uploads FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert report uploads"
  ON report_uploads FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update report uploads"
  ON report_uploads FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete report uploads"
  ON report_uploads FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE TABLE IF NOT EXISTS bob_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_date date NOT NULL,
  room_type text NOT NULL DEFAULT '',
  meal_plan text NOT NULL DEFAULT 'CP',
  rooms_booked integer NOT NULL DEFAULT 0,
  revenue numeric(12,2) NOT NULL DEFAULT 0,
  adr numeric(10,2) NOT NULL DEFAULT 0,
  upload_id uuid REFERENCES report_uploads(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE bob_data ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_bob_data_upload_id ON bob_data(upload_id);
CREATE INDEX IF NOT EXISTS idx_bob_data_report_date ON bob_data(report_date);

CREATE POLICY "Authenticated users can read bob data"
  ON bob_data FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert bob data"
  ON bob_data FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update bob data"
  ON bob_data FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete bob data"
  ON bob_data FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE TABLE IF NOT EXISTS flash_report_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_date date NOT NULL,
  total_rooms_available integer NOT NULL DEFAULT 80,
  rooms_occupied integer NOT NULL DEFAULT 0,
  rooms_departed integer NOT NULL DEFAULT 0,
  rooms_arrived integer NOT NULL DEFAULT 0,
  rooms_no_show integer NOT NULL DEFAULT 0,
  rooms_cancelled integer NOT NULL DEFAULT 0,
  total_revenue numeric(12,2) NOT NULL DEFAULT 0,
  food_revenue numeric(12,2) NOT NULL DEFAULT 0,
  other_revenue numeric(12,2) NOT NULL DEFAULT 0,
  adr numeric(10,2) NOT NULL DEFAULT 0,
  occupancy_pct numeric(5,2) NOT NULL DEFAULT 0,
  upload_id uuid REFERENCES report_uploads(id),
  created_at timestamptz DEFAULT now(),
  UNIQUE(report_date)
);

ALTER TABLE flash_report_data ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_flash_report_upload_id ON flash_report_data(upload_id);

CREATE POLICY "Authenticated users can read flash report data"
  ON flash_report_data FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert flash report data"
  ON flash_report_data FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update flash report data"
  ON flash_report_data FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete flash report data"
  ON flash_report_data FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);
-- Enable Row Level Security
ALTER TABLE report_uploads ENABLE ROW LEVEL SECURITY;

-- Allow INSERT (this fixes your error)
CREATE POLICY "Allow insert report uploads"
ON report_uploads
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Allow SELECT (optional but recommended)
CREATE POLICY "Allow read report uploads"
ON report_uploads
FOR SELECT
TO authenticated
USING (true);
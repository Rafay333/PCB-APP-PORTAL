-- Quick check after recover-regional-migration.sql (SSMS).

SELECT name FROM sys.tables WHERE name IN (N'Region', N'Venue', N'User') ORDER BY name;

SELECT
  COL_LENGTH('dbo.User', 'cnic') AS cnic_bytes,
  COL_LENGTH('dbo.User', 'regionId') AS regionId_bytes,
  COL_LENGTH('dbo.User', 'venueId') AS venueId_bytes;

SELECT COUNT(*) AS regions FROM dbo.Region;
SELECT COUNT(*) AS venues FROM dbo.Venue;
GO
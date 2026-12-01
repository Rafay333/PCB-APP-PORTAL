-- Seed all 16 official PCB regions (run in SSMS on pcb_smart_employee).
-- Safe to re-run (upsert by code).

SET NOCOUNT ON;

MERGE [dbo].[Region] AS t
USING (VALUES
  (N'QUETTA', N'Quetta'),
  (N'DERA_MURAD_JAMALI', N'Dera Murad Jamali'),
  (N'KARACHI', N'Karachi'),
  (N'HYDERABAD', N'Hyderabad'),
  (N'LARKANA', N'Larkana'),
  (N'MULTAN', N'Multan'),
  (N'BAHAWALPUR', N'Bahawalpur'),
  (N'LAHORE', N'Lahore'),
  (N'FAISALABAD', N'Faisalabad'),
  (N'RAWALPINDI', N'Rawalpindi'),
  (N'ISLAMABAD', N'Islamabad'),
  (N'SIALKOT', N'Sialkot'),
  (N'PESHAWAR', N'Peshawar'),
  (N'ABBOTTABAD', N'Abbottabad'),
  (N'FATA', N'FATA'),
  (N'AJK', N'Azad Jammu Kashmir (AJK)')
) AS s ([code], [name])
ON t.[code] = s.[code]
WHEN MATCHED THEN
  UPDATE SET [name] = s.[name], [isActive] = 1, [updatedAt] = SYSUTCDATETIME()
WHEN NOT MATCHED THEN
  INSERT ([id], [code], [name], [isActive], [createdAt], [updatedAt])
  VALUES (NEWID(), s.[code], s.[name], 1, SYSUTCDATETIME(), SYSUTCDATETIME());

SELECT COUNT(*) AS region_count FROM [dbo].[Region];
GO
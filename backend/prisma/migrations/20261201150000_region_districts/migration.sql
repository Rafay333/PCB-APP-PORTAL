-- Districts belong to a region. Safe to run more than once.

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = N'District' AND schema_id = SCHEMA_ID(N'dbo'))
CREATE TABLE [dbo].[District] (
    [id] INT NOT NULL IDENTITY(1,1),
    [regionId] INT NOT NULL,
    [name] NVARCHAR(200) NOT NULL,
    [isActive] BIT NOT NULL CONSTRAINT [District_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [District_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL CONSTRAINT [District_updatedAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [District_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [District_regionId_name_key] UNIQUE NONCLUSTERED ([regionId], [name])
);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = N'District_regionId_fkey')
ALTER TABLE [dbo].[District] ADD CONSTRAINT [District_regionId_fkey]
    FOREIGN KEY ([regionId]) REFERENCES [dbo].[Region]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = N'District_regionId_idx' AND object_id = OBJECT_ID(N'dbo.District'))
CREATE NONCLUSTERED INDEX [District_regionId_idx] ON [dbo].[District]([regionId]);

IF COL_LENGTH('dbo.User', 'district') IS NOT NULL
ALTER TABLE [dbo].[User] DROP COLUMN [district];

IF COL_LENGTH('dbo.User', 'districtId') IS NULL
ALTER TABLE [dbo].[User] ADD [districtId] INT NULL;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = N'User_districtId_fkey')
ALTER TABLE [dbo].[User] ADD CONSTRAINT [User_districtId_fkey]
    FOREIGN KEY ([districtId]) REFERENCES [dbo].[District]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = N'User_districtId_idx' AND object_id = OBJECT_ID(N'dbo.User'))
CREATE NONCLUSTERED INDEX [User_districtId_idx] ON [dbo].[User]([districtId]);

INSERT INTO [dbo].[District] ([regionId], [name])
SELECT r.[id], v.[name]
FROM [dbo].[Region] r
CROSS JOIN (VALUES
    (N'Sialkot (HPC) High Performance Center'),
    (N'Hafizabad'),
    (N'Sheikhupura'),
    (N'Narowal'),
    (N'Mandi Bahauddin'),
    (N'Gujranwala')
) v([name])
WHERE (r.[code] = N'SIALKOT' OR r.[name] = N'Sialkot')
  AND NOT EXISTS (
    SELECT 1 FROM [dbo].[District] d WHERE d.[regionId] = r.[id] AND d.[name] = v.[name]
  );

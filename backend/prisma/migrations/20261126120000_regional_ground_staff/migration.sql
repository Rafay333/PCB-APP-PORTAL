-- SQL Server: use GO so CREATE INDEX on [cnic] runs in a separate batch after ALTER TABLE.

BEGIN TRY
BEGIN TRAN;

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = N'Region' AND schema_id = SCHEMA_ID(N'dbo'))
CREATE TABLE [dbo].[Region] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [code] NVARCHAR(50) NOT NULL,
    [name] NVARCHAR(100) NOT NULL,
    [isActive] BIT NOT NULL CONSTRAINT [Region_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Region_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL CONSTRAINT [Region_updatedAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Region_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Region_code_key] UNIQUE NONCLUSTERED ([code])
);

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = N'Venue' AND schema_id = SCHEMA_ID(N'dbo'))
CREATE TABLE [dbo].[Venue] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [regionId] UNIQUEIDENTIFIER NOT NULL,
    [name] NVARCHAR(200) NOT NULL,
    [isActive] BIT NOT NULL CONSTRAINT [Venue_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Venue_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL CONSTRAINT [Venue_updatedAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Venue_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Venue_regionId_name_key] UNIQUE NONCLUSTERED ([regionId],[name])
);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = N'Venue_regionId_fkey')
ALTER TABLE [dbo].[Venue] ADD CONSTRAINT [Venue_regionId_fkey]
    FOREIGN KEY ([regionId]) REFERENCES [dbo].[Region]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = N'Venue_regionId_idx' AND object_id = OBJECT_ID(N'dbo.Venue'))
CREATE NONCLUSTERED INDEX [Venue_regionId_idx] ON [dbo].[Venue]([regionId]);

COMMIT TRAN;
END TRY
BEGIN CATCH
IF @@TRANCOUNT > 0 ROLLBACK TRAN;
THROW;
END CATCH
GO

IF COL_LENGTH('dbo.User', 'cnic') IS NULL
    ALTER TABLE [dbo].[User] ADD [cnic] NVARCHAR(20) NULL;

IF COL_LENGTH('dbo.User', 'regionId') IS NULL
    ALTER TABLE [dbo].[User] ADD [regionId] UNIQUEIDENTIFIER NULL;

IF COL_LENGTH('dbo.User', 'venueId') IS NULL
    ALTER TABLE [dbo].[User] ADD [venueId] UNIQUEIDENTIFIER NULL;
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = N'User_cnic_key' AND object_id = OBJECT_ID(N'dbo.User'))
    CREATE UNIQUE NONCLUSTERED INDEX [User_cnic_key] ON [dbo].[User]([cnic]) WHERE [cnic] IS NOT NULL;

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = N'User_regionId_idx' AND object_id = OBJECT_ID(N'dbo.User'))
    CREATE NONCLUSTERED INDEX [User_regionId_idx] ON [dbo].[User]([regionId]);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = N'User_venueId_idx' AND object_id = OBJECT_ID(N'dbo.User'))
    CREATE NONCLUSTERED INDEX [User_venueId_idx] ON [dbo].[User]([venueId]);

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = N'User_regionId_fkey')
ALTER TABLE [dbo].[User] ADD CONSTRAINT [User_regionId_fkey]
    FOREIGN KEY ([regionId]) REFERENCES [dbo].[Region]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

IF NOT EXISTS (SELECT * FROM sys.foreign_keys WHERE name = N'User_venueId_fkey')
ALTER TABLE [dbo].[User] ADD CONSTRAINT [User_venueId_fkey]
    FOREIGN KEY ([venueId]) REFERENCES [dbo].[Venue]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
GO
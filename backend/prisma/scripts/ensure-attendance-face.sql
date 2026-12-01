-- PCB employee + attendance + face links (same shape as SWMC).
-- Run in SSMS on database pcb_smart_employee.
-- Safe to run again. Does not delete staff or attendance rows.
--
-- User          = employee main table. First registered face is facePhotoPath.
-- Attendance    = one row per employee per day, linked by userId.
--               checkInAt / checkOutAt plus the face photo stored for each.

USE pcb_smart_employee;
GO

/* ---- Employee: first registered face ---- */
IF COL_LENGTH('dbo.User', 'faceRegistered') IS NULL
    ALTER TABLE dbo.[User] ADD faceRegistered BIT NOT NULL CONSTRAINT DF_User_faceRegistered DEFAULT 0;
IF COL_LENGTH('dbo.User', 'faceRegisteredAt') IS NULL
    ALTER TABLE dbo.[User] ADD faceRegisteredAt DATETIME2 NULL;
IF COL_LENGTH('dbo.User', 'facePhotoPath') IS NULL
    ALTER TABLE dbo.[User] ADD facePhotoPath NVARCHAR(500) NULL;
IF COL_LENGTH('dbo.User', 'faceTemplateId') IS NULL
    ALTER TABLE dbo.[User] ADD faceTemplateId NVARCHAR(100) NULL;
GO

/* ---- Attendance: one row per employee per day ---- */
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = N'Attendance' AND schema_id = SCHEMA_ID(N'dbo'))
BEGIN
    CREATE TABLE dbo.Attendance (
        id UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Attendance_id DEFAULT NEWID(),
        userId UNIQUEIDENTIFIER NOT NULL,
        [date] DATE NOT NULL,
        checkInAt DATETIME2 NULL,
        checkOutAt DATETIME2 NULL,
        checkInLat FLOAT NULL,
        checkInLng FLOAT NULL,
        checkOutLat FLOAT NULL,
        checkOutLng FLOAT NULL,
        checkInPhotoPath NVARCHAR(500) NULL,
        checkOutPhotoPath NVARCHAR(500) NULL,
        markedByUserId UNIQUEIDENTIFIER NULL,
        status NVARCHAR(20) NOT NULL CONSTRAINT DF_Attendance_status DEFAULT N'PRESENT',
        notes NVARCHAR(500) NULL,
        createdAt DATETIME2 NOT NULL CONSTRAINT DF_Attendance_createdAt DEFAULT SYSUTCDATETIME(),
        updatedAt DATETIME2 NOT NULL CONSTRAINT DF_Attendance_updatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_Attendance PRIMARY KEY CLUSTERED (id),
        CONSTRAINT UQ_Attendance_user_date UNIQUE (userId, [date])
    );
END
GO

IF COL_LENGTH('dbo.Attendance', 'checkInAt') IS NULL
    ALTER TABLE dbo.Attendance ADD checkInAt DATETIME2 NULL;
IF COL_LENGTH('dbo.Attendance', 'checkOutAt') IS NULL
    ALTER TABLE dbo.Attendance ADD checkOutAt DATETIME2 NULL;
IF COL_LENGTH('dbo.Attendance', 'checkInLat') IS NULL
    ALTER TABLE dbo.Attendance ADD checkInLat FLOAT NULL;
IF COL_LENGTH('dbo.Attendance', 'checkInLng') IS NULL
    ALTER TABLE dbo.Attendance ADD checkInLng FLOAT NULL;
IF COL_LENGTH('dbo.Attendance', 'checkOutLat') IS NULL
    ALTER TABLE dbo.Attendance ADD checkOutLat FLOAT NULL;
IF COL_LENGTH('dbo.Attendance', 'checkOutLng') IS NULL
    ALTER TABLE dbo.Attendance ADD checkOutLng FLOAT NULL;
IF COL_LENGTH('dbo.Attendance', 'checkInPhotoPath') IS NULL
    ALTER TABLE dbo.Attendance ADD checkInPhotoPath NVARCHAR(500) NULL;
IF COL_LENGTH('dbo.Attendance', 'checkOutPhotoPath') IS NULL
    ALTER TABLE dbo.Attendance ADD checkOutPhotoPath NVARCHAR(500) NULL;
GO

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'Attendance_userId_fkey')
    ALTER TABLE dbo.Attendance ADD CONSTRAINT Attendance_userId_fkey
        FOREIGN KEY (userId) REFERENCES dbo.[User](id);
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'Attendance_userId_date_key' AND object_id = OBJECT_ID(N'dbo.Attendance')
)
    CREATE UNIQUE INDEX Attendance_userId_date_key ON dbo.Attendance(userId, [date]);
GO

/* What you should see after it runs */
SELECT t.name AS table_name, c.name AS column_name, ty.name AS data_type
FROM sys.tables t
JOIN sys.columns c ON c.object_id = t.object_id
JOIN sys.types ty ON ty.user_type_id = c.user_type_id
WHERE t.name IN (N'User', N'Attendance')
  AND c.name IN (
      N'id', N'fullName', N'cnic', N'employeeId',
      N'faceRegistered', N'facePhotoPath', N'faceTemplateId', N'faceRegisteredAt',
      N'userId', N'date', N'checkInAt', N'checkOutAt',
      N'checkInPhotoPath', N'checkOutPhotoPath'
  )
ORDER BY t.name, c.column_id;

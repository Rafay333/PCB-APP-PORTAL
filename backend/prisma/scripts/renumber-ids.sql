-- Turn GUID primary keys into 1, 2, 3 ...
-- Run once in SSMS on database pcb_smart_employee.
-- Staff, attendance, and face paths are kept. Everyone must log in again.
-- After this, run: npx tsx prisma/scripts/rename-face-folders.ts
-- That renames uploads\faces\{old-guid} to uploads\faces\1, 2, 3.

USE pcb_smart_employee;
GO

IF EXISTS (
    SELECT 1
    FROM sys.columns c
    JOIN sys.types t ON t.user_type_id = c.user_type_id
    WHERE c.object_id = OBJECT_ID(N'dbo.User')
      AND c.name = N'id'
      AND t.name = N'int'
)
BEGIN
    PRINT 'User.id is already 1, 2, 3. Nothing to change.';
    RETURN;
END
GO

IF COL_LENGTH('dbo.Attendance', 'checkInPhotoPath') IS NULL
    ALTER TABLE dbo.Attendance ADD checkInPhotoPath NVARCHAR(500) NULL;
IF COL_LENGTH('dbo.Attendance', 'checkOutPhotoPath') IS NULL
    ALTER TABLE dbo.Attendance ADD checkOutPhotoPath NVARCHAR(500) NULL;
GO

SET XACT_ABORT ON;
BEGIN TRY
BEGIN TRAN;

IF OBJECT_ID(N'dbo.IdMap', N'U') IS NOT NULL DROP TABLE dbo.IdMap;
CREATE TABLE dbo.IdMap (
    entity NVARCHAR(40) NOT NULL,
    oldId UNIQUEIDENTIFIER NOT NULL,
    newId INT NOT NULL,
    CONSTRAINT PK_IdMap PRIMARY KEY (entity, oldId)
);

INSERT dbo.IdMap (entity, oldId, newId)
SELECT N'Region', id, ROW_NUMBER() OVER (ORDER BY createdAt, code)
FROM dbo.Region;

INSERT dbo.IdMap (entity, oldId, newId)
SELECT N'Venue', id, ROW_NUMBER() OVER (ORDER BY createdAt, name)
FROM dbo.Venue;

INSERT dbo.IdMap (entity, oldId, newId)
SELECT N'User', id, ROW_NUMBER() OVER (ORDER BY createdAt, employeeId)
FROM dbo.[User];

INSERT dbo.IdMap (entity, oldId, newId)
SELECT N'RefreshToken', id, ROW_NUMBER() OVER (ORDER BY createdAt, id)
FROM dbo.RefreshToken;

INSERT dbo.IdMap (entity, oldId, newId)
SELECT N'Attendance', id, ROW_NUMBER() OVER (ORDER BY createdAt, [date], id)
FROM dbo.Attendance;

INSERT dbo.IdMap (entity, oldId, newId)
SELECT N'LeaveBalance', id, ROW_NUMBER() OVER (ORDER BY [year], id)
FROM dbo.LeaveBalance;

INSERT dbo.IdMap (entity, oldId, newId)
SELECT N'LeaveRequest', id, ROW_NUMBER() OVER (ORDER BY createdAt, id)
FROM dbo.LeaveRequest;

DECLARE @dropFk NVARCHAR(MAX) = N'';
SELECT @dropFk = @dropFk
    + N'ALTER TABLE ' + QUOTENAME(SCHEMA_NAME(t.schema_id)) + N'.' + QUOTENAME(t.name)
    + N' DROP CONSTRAINT ' + QUOTENAME(fk.name) + N';'
FROM sys.foreign_keys fk
JOIN sys.tables t ON t.object_id = fk.parent_object_id
WHERE t.name IN (N'Region', N'Venue', N'User', N'RefreshToken', N'Attendance', N'LeaveBalance', N'LeaveRequest');
IF LEN(@dropFk) > 0 EXEC sp_executesql @dropFk;

CREATE TABLE dbo.RegionNew (
    id INT IDENTITY(1,1) NOT NULL,
    code NVARCHAR(50) NOT NULL,
    name NVARCHAR(100) NOT NULL,
    isActive BIT NOT NULL CONSTRAINT DF_RegionNew_isActive DEFAULT 1,
    createdAt DATETIME2 NOT NULL CONSTRAINT DF_RegionNew_createdAt DEFAULT SYSUTCDATETIME(),
    updatedAt DATETIME2 NOT NULL CONSTRAINT DF_RegionNew_updatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_RegionNew PRIMARY KEY CLUSTERED (id)
);

CREATE TABLE dbo.VenueNew (
    id INT IDENTITY(1,1) NOT NULL,
    regionId INT NOT NULL,
    name NVARCHAR(200) NOT NULL,
    isActive BIT NOT NULL CONSTRAINT DF_VenueNew_isActive DEFAULT 1,
    createdAt DATETIME2 NOT NULL CONSTRAINT DF_VenueNew_createdAt DEFAULT SYSUTCDATETIME(),
    updatedAt DATETIME2 NOT NULL CONSTRAINT DF_VenueNew_updatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_VenueNew PRIMARY KEY CLUSTERED (id)
);

CREATE TABLE dbo.UserNew (
    id INT IDENTITY(1,1) NOT NULL,
    email NVARCHAR(320) NOT NULL,
    passwordHash NVARCHAR(500) NOT NULL,
    fullName NVARCHAR(200) NOT NULL,
    employeeId NVARCHAR(50) NOT NULL,
    cnic NVARCHAR(20) NULL,
    department NVARCHAR(100) NULL,
    designation NVARCHAR(100) NULL,
    phone NVARCHAR(30) NULL,
    profilePhoto NVARCHAR(500) NULL,
    role NVARCHAR(20) NOT NULL CONSTRAINT DF_UserNew_role DEFAULT N'EMPLOYEE',
    isActive BIT NOT NULL CONSTRAINT DF_UserNew_isActive DEFAULT 1,
    regionId INT NULL,
    venueId INT NULL,
    managerId INT NULL,
    faceRegistered BIT NOT NULL CONSTRAINT DF_UserNew_faceRegistered DEFAULT 0,
    faceTemplateId NVARCHAR(100) NULL,
    faceRegisteredAt DATETIME2 NULL,
    facePhotoPath NVARCHAR(500) NULL,
    createdAt DATETIME2 NOT NULL CONSTRAINT DF_UserNew_createdAt DEFAULT SYSUTCDATETIME(),
    updatedAt DATETIME2 NOT NULL CONSTRAINT DF_UserNew_updatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_UserNew PRIMARY KEY CLUSTERED (id)
);

CREATE TABLE dbo.RefreshTokenNew (
    id INT IDENTITY(1,1) NOT NULL,
    token NVARCHAR(500) NOT NULL,
    userId INT NOT NULL,
    expiresAt DATETIME2 NOT NULL,
    createdAt DATETIME2 NOT NULL CONSTRAINT DF_RefreshTokenNew_createdAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_RefreshTokenNew PRIMARY KEY CLUSTERED (id)
);

CREATE TABLE dbo.AttendanceNew (
    id INT IDENTITY(1,1) NOT NULL,
    userId INT NOT NULL,
    [date] DATE NOT NULL,
    checkInAt DATETIME2 NULL,
    checkOutAt DATETIME2 NULL,
    checkInLat FLOAT NULL,
    checkInLng FLOAT NULL,
    checkOutLat FLOAT NULL,
    checkOutLng FLOAT NULL,
    checkInPhotoPath NVARCHAR(500) NULL,
    checkOutPhotoPath NVARCHAR(500) NULL,
    markedByUserId INT NULL,
    status NVARCHAR(20) NOT NULL CONSTRAINT DF_AttendanceNew_status DEFAULT N'PRESENT',
    notes NVARCHAR(500) NULL,
    createdAt DATETIME2 NOT NULL CONSTRAINT DF_AttendanceNew_createdAt DEFAULT SYSUTCDATETIME(),
    updatedAt DATETIME2 NOT NULL CONSTRAINT DF_AttendanceNew_updatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_AttendanceNew PRIMARY KEY CLUSTERED (id)
);

CREATE TABLE dbo.LeaveBalanceNew (
    id INT IDENTITY(1,1) NOT NULL,
    userId INT NOT NULL,
    [year] INT NOT NULL,
    leaveType NVARCHAR(20) NOT NULL,
    total INT NOT NULL,
    used INT NOT NULL CONSTRAINT DF_LeaveBalanceNew_used DEFAULT 0,
    CONSTRAINT PK_LeaveBalanceNew PRIMARY KEY CLUSTERED (id)
);

CREATE TABLE dbo.LeaveRequestNew (
    id INT IDENTITY(1,1) NOT NULL,
    userId INT NOT NULL,
    leaveType NVARCHAR(20) NOT NULL,
    startDate DATE NOT NULL,
    endDate DATE NOT NULL,
    days FLOAT NOT NULL,
    reason NVARCHAR(1000) NOT NULL,
    status NVARCHAR(20) NOT NULL CONSTRAINT DF_LeaveRequestNew_status DEFAULT N'PENDING',
    reviewedById INT NULL,
    reviewedAt DATETIME2 NULL,
    reviewNote NVARCHAR(500) NULL,
    createdAt DATETIME2 NOT NULL CONSTRAINT DF_LeaveRequestNew_createdAt DEFAULT SYSUTCDATETIME(),
    updatedAt DATETIME2 NOT NULL CONSTRAINT DF_LeaveRequestNew_updatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_LeaveRequestNew PRIMARY KEY CLUSTERED (id)
);

SET IDENTITY_INSERT dbo.RegionNew ON;
INSERT dbo.RegionNew (id, code, name, isActive, createdAt, updatedAt)
SELECT m.newId, r.code, r.name, r.isActive, r.createdAt, r.updatedAt
FROM dbo.Region r
JOIN dbo.IdMap m ON m.entity = N'Region' AND m.oldId = r.id;
SET IDENTITY_INSERT dbo.RegionNew OFF;

SET IDENTITY_INSERT dbo.VenueNew ON;
INSERT dbo.VenueNew (id, regionId, name, isActive, createdAt, updatedAt)
SELECT m.newId, rm.newId, v.name, v.isActive, v.createdAt, v.updatedAt
FROM dbo.Venue v
JOIN dbo.IdMap m ON m.entity = N'Venue' AND m.oldId = v.id
JOIN dbo.IdMap rm ON rm.entity = N'Region' AND rm.oldId = v.regionId;
SET IDENTITY_INSERT dbo.VenueNew OFF;

SET IDENTITY_INSERT dbo.UserNew ON;
INSERT dbo.UserNew (
    id, email, passwordHash, fullName, employeeId, cnic, department, designation, phone,
    profilePhoto, role, isActive, regionId, venueId, managerId, faceRegistered, faceTemplateId,
    faceRegisteredAt, facePhotoPath, createdAt, updatedAt
)
SELECT
    um.newId, u.email, u.passwordHash, u.fullName, u.employeeId, u.cnic, u.department, u.designation, u.phone,
    u.profilePhoto, u.role, u.isActive, rm.newId, vm.newId, mm.newId, u.faceRegistered, u.faceTemplateId,
    u.faceRegisteredAt,
    CASE
        WHEN u.facePhotoPath IS NULL THEN NULL
        ELSE REPLACE(REPLACE(u.facePhotoPath, CONVERT(NVARCHAR(36), um.oldId), CONVERT(NVARCHAR(20), um.newId)), LOWER(CONVERT(NVARCHAR(36), um.oldId)), CONVERT(NVARCHAR(20), um.newId))
    END,
    u.createdAt, u.updatedAt
FROM dbo.[User] u
JOIN dbo.IdMap um ON um.entity = N'User' AND um.oldId = u.id
LEFT JOIN dbo.IdMap rm ON rm.entity = N'Region' AND rm.oldId = u.regionId
LEFT JOIN dbo.IdMap vm ON vm.entity = N'Venue' AND vm.oldId = u.venueId
LEFT JOIN dbo.IdMap mm ON mm.entity = N'User' AND mm.oldId = u.managerId;
SET IDENTITY_INSERT dbo.UserNew OFF;

SET IDENTITY_INSERT dbo.RefreshTokenNew ON;
INSERT dbo.RefreshTokenNew (id, token, userId, expiresAt, createdAt)
SELECT m.newId, t.token, um.newId, t.expiresAt, t.createdAt
FROM dbo.RefreshToken t
JOIN dbo.IdMap m ON m.entity = N'RefreshToken' AND m.oldId = t.id
JOIN dbo.IdMap um ON um.entity = N'User' AND um.oldId = t.userId;
SET IDENTITY_INSERT dbo.RefreshTokenNew OFF;

SET IDENTITY_INSERT dbo.AttendanceNew ON;
INSERT dbo.AttendanceNew (
    id, userId, [date], checkInAt, checkOutAt, checkInLat, checkInLng, checkOutLat, checkOutLng,
    checkInPhotoPath, checkOutPhotoPath, markedByUserId, status, notes, createdAt, updatedAt
)
SELECT
    m.newId, um.newId, a.[date], a.checkInAt, a.checkOutAt, a.checkInLat, a.checkInLng, a.checkOutLat, a.checkOutLng,
    CASE WHEN a.checkInPhotoPath IS NULL THEN NULL
         ELSE REPLACE(REPLACE(a.checkInPhotoPath, CONVERT(NVARCHAR(36), um.oldId), CONVERT(NVARCHAR(20), um.newId)), LOWER(CONVERT(NVARCHAR(36), um.oldId)), CONVERT(NVARCHAR(20), um.newId)) END,
    CASE WHEN a.checkOutPhotoPath IS NULL THEN NULL
         ELSE REPLACE(REPLACE(a.checkOutPhotoPath, CONVERT(NVARCHAR(36), um.oldId), CONVERT(NVARCHAR(20), um.newId)), LOWER(CONVERT(NVARCHAR(36), um.oldId)), CONVERT(NVARCHAR(20), um.newId)) END,
    mm.newId, a.status, a.notes, a.createdAt, a.updatedAt
FROM dbo.Attendance a
JOIN dbo.IdMap m ON m.entity = N'Attendance' AND m.oldId = a.id
JOIN dbo.IdMap um ON um.entity = N'User' AND um.oldId = a.userId
LEFT JOIN dbo.IdMap mm ON mm.entity = N'User' AND mm.oldId = a.markedByUserId;
SET IDENTITY_INSERT dbo.AttendanceNew OFF;

SET IDENTITY_INSERT dbo.LeaveBalanceNew ON;
INSERT dbo.LeaveBalanceNew (id, userId, [year], leaveType, total, used)
SELECT m.newId, um.newId, b.[year], b.leaveType, b.total, b.used
FROM dbo.LeaveBalance b
JOIN dbo.IdMap m ON m.entity = N'LeaveBalance' AND m.oldId = b.id
JOIN dbo.IdMap um ON um.entity = N'User' AND um.oldId = b.userId;
SET IDENTITY_INSERT dbo.LeaveBalanceNew OFF;

SET IDENTITY_INSERT dbo.LeaveRequestNew ON;
INSERT dbo.LeaveRequestNew (
    id, userId, leaveType, startDate, endDate, days, reason, status, reviewedById, reviewedAt, reviewNote, createdAt, updatedAt
)
SELECT
    m.newId, um.newId, r.leaveType, r.startDate, r.endDate, r.days, r.reason, r.status, rv.newId, r.reviewedAt, r.reviewNote, r.createdAt, r.updatedAt
FROM dbo.LeaveRequest r
JOIN dbo.IdMap m ON m.entity = N'LeaveRequest' AND m.oldId = r.id
JOIN dbo.IdMap um ON um.entity = N'User' AND um.oldId = r.userId
LEFT JOIN dbo.IdMap rv ON rv.entity = N'User' AND rv.oldId = r.reviewedById;
SET IDENTITY_INSERT dbo.LeaveRequestNew OFF;

DROP TABLE dbo.LeaveRequest;
DROP TABLE dbo.LeaveBalance;
DROP TABLE dbo.Attendance;
DROP TABLE dbo.RefreshToken;
DROP TABLE dbo.[User];
DROP TABLE dbo.Venue;
DROP TABLE dbo.Region;

EXEC sp_rename 'dbo.RegionNew', 'Region';
EXEC sp_rename 'dbo.VenueNew', 'Venue';
EXEC sp_rename 'dbo.UserNew', 'User';
EXEC sp_rename 'dbo.RefreshTokenNew', 'RefreshToken';
EXEC sp_rename 'dbo.AttendanceNew', 'Attendance';
EXEC sp_rename 'dbo.LeaveBalanceNew', 'LeaveBalance';
EXEC sp_rename 'dbo.LeaveRequestNew', 'LeaveRequest';

EXEC sp_rename 'PK_RegionNew', 'Region_pkey', 'OBJECT';
EXEC sp_rename 'PK_VenueNew', 'Venue_pkey', 'OBJECT';
EXEC sp_rename 'PK_UserNew', 'User_pkey', 'OBJECT';
EXEC sp_rename 'PK_RefreshTokenNew', 'RefreshToken_pkey', 'OBJECT';
EXEC sp_rename 'PK_AttendanceNew', 'Attendance_pkey', 'OBJECT';
EXEC sp_rename 'PK_LeaveBalanceNew', 'LeaveBalance_pkey', 'OBJECT';
EXEC sp_rename 'PK_LeaveRequestNew', 'LeaveRequest_pkey', 'OBJECT';

ALTER TABLE dbo.Region ADD CONSTRAINT Region_code_key UNIQUE (code);
ALTER TABLE dbo.Venue ADD CONSTRAINT Venue_regionId_name_key UNIQUE (regionId, name);
ALTER TABLE dbo.[User] ADD CONSTRAINT User_email_key UNIQUE (email);
ALTER TABLE dbo.[User] ADD CONSTRAINT User_employeeId_key UNIQUE (employeeId);
CREATE UNIQUE INDEX User_cnic_key ON dbo.[User](cnic) WHERE cnic IS NOT NULL;
CREATE INDEX User_department_idx ON dbo.[User](department);
CREATE INDEX User_role_idx ON dbo.[User](role);
CREATE INDEX User_managerId_idx ON dbo.[User](managerId);
CREATE INDEX User_regionId_idx ON dbo.[User](regionId);
CREATE INDEX User_venueId_idx ON dbo.[User](venueId);
ALTER TABLE dbo.RefreshToken ADD CONSTRAINT RefreshToken_token_key UNIQUE (token);
CREATE INDEX RefreshToken_userId_idx ON dbo.RefreshToken(userId);
ALTER TABLE dbo.Attendance ADD CONSTRAINT Attendance_userId_date_key UNIQUE (userId, [date]);
CREATE INDEX Attendance_date_idx ON dbo.Attendance([date]);
ALTER TABLE dbo.LeaveBalance ADD CONSTRAINT LeaveBalance_userId_year_leaveType_key UNIQUE (userId, [year], leaveType);
CREATE INDEX LeaveRequest_userId_status_idx ON dbo.LeaveRequest(userId, status);
CREATE INDEX LeaveRequest_status_idx ON dbo.LeaveRequest(status);
CREATE INDEX Venue_regionId_idx ON dbo.Venue(regionId);

ALTER TABLE dbo.Venue ADD CONSTRAINT Venue_regionId_fkey FOREIGN KEY (regionId) REFERENCES dbo.Region(id);
ALTER TABLE dbo.[User] ADD CONSTRAINT User_regionId_fkey FOREIGN KEY (regionId) REFERENCES dbo.Region(id);
ALTER TABLE dbo.[User] ADD CONSTRAINT User_venueId_fkey FOREIGN KEY (venueId) REFERENCES dbo.Venue(id);
ALTER TABLE dbo.[User] ADD CONSTRAINT User_managerId_fkey FOREIGN KEY (managerId) REFERENCES dbo.[User](id);
ALTER TABLE dbo.RefreshToken ADD CONSTRAINT RefreshToken_userId_fkey FOREIGN KEY (userId) REFERENCES dbo.[User](id) ON DELETE CASCADE;
ALTER TABLE dbo.Attendance ADD CONSTRAINT Attendance_userId_fkey FOREIGN KEY (userId) REFERENCES dbo.[User](id) ON DELETE CASCADE;
ALTER TABLE dbo.LeaveBalance ADD CONSTRAINT LeaveBalance_userId_fkey FOREIGN KEY (userId) REFERENCES dbo.[User](id) ON DELETE CASCADE;
ALTER TABLE dbo.LeaveRequest ADD CONSTRAINT LeaveRequest_userId_fkey FOREIGN KEY (userId) REFERENCES dbo.[User](id) ON DELETE CASCADE;
ALTER TABLE dbo.LeaveRequest ADD CONSTRAINT LeaveRequest_reviewedById_fkey FOREIGN KEY (reviewedById) REFERENCES dbo.[User](id);

COMMIT TRAN;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRAN;
    THROW;
END CATCH
GO

SELECT id, fullName, employeeId, facePhotoPath
FROM dbo.[User]
ORDER BY id;
GO

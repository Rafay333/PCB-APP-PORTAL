BEGIN TRY

BEGIN TRAN;

-- CreateSchema
IF NOT EXISTS (SELECT * FROM sys.schemas WHERE name = N'dbo') EXEC sp_executesql N'CREATE SCHEMA [dbo];';

-- CreateTable
CREATE TABLE [dbo].[User] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [email] NVARCHAR(320) NOT NULL,
    [passwordHash] NVARCHAR(500) NOT NULL,
    [fullName] NVARCHAR(200) NOT NULL,
    [employeeId] NVARCHAR(50) NOT NULL,
    [department] NVARCHAR(100),
    [designation] NVARCHAR(100),
    [phone] NVARCHAR(30),
    [profilePhoto] NVARCHAR(500),
    [role] NVARCHAR(20) NOT NULL CONSTRAINT [User_role_df] DEFAULT 'EMPLOYEE',
    [isActive] BIT NOT NULL CONSTRAINT [User_isActive_df] DEFAULT 1,
    [managerId] UNIQUEIDENTIFIER,
    [faceRegistered] BIT NOT NULL CONSTRAINT [User_faceRegistered_df] DEFAULT 0,
    [faceTemplateId] NVARCHAR(100),
    [faceRegisteredAt] DATETIME2,
    [facePhotoPath] NVARCHAR(500),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [User_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [User_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [User_email_key] UNIQUE NONCLUSTERED ([email]),
    CONSTRAINT [User_employeeId_key] UNIQUE NONCLUSTERED ([employeeId])
);

-- CreateTable
CREATE TABLE [dbo].[RefreshToken] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [token] NVARCHAR(500) NOT NULL,
    [userId] UNIQUEIDENTIFIER NOT NULL,
    [expiresAt] DATETIME2 NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [RefreshToken_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [RefreshToken_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [RefreshToken_token_key] UNIQUE NONCLUSTERED ([token])
);

-- CreateTable
CREATE TABLE [dbo].[Attendance] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [userId] UNIQUEIDENTIFIER NOT NULL,
    [date] DATE NOT NULL,
    [checkInAt] DATETIME2,
    [checkOutAt] DATETIME2,
    [checkInLat] FLOAT(53),
    [checkInLng] FLOAT(53),
    [checkOutLat] FLOAT(53),
    [checkOutLng] FLOAT(53),
    [markedByUserId] UNIQUEIDENTIFIER,
    [status] NVARCHAR(20) NOT NULL CONSTRAINT [Attendance_status_df] DEFAULT 'PRESENT',
    [notes] NVARCHAR(500),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Attendance_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [Attendance_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Attendance_userId_date_key] UNIQUE NONCLUSTERED ([userId],[date])
);

-- CreateTable
CREATE TABLE [dbo].[LeaveBalance] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [userId] UNIQUEIDENTIFIER NOT NULL,
    [year] INT NOT NULL,
    [leaveType] NVARCHAR(20) NOT NULL,
    [total] INT NOT NULL,
    [used] INT NOT NULL CONSTRAINT [LeaveBalance_used_df] DEFAULT 0,
    CONSTRAINT [LeaveBalance_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [LeaveBalance_userId_year_leaveType_key] UNIQUE NONCLUSTERED ([userId],[year],[leaveType])
);

-- CreateTable
CREATE TABLE [dbo].[LeaveRequest] (
    [id] UNIQUEIDENTIFIER NOT NULL,
    [userId] UNIQUEIDENTIFIER NOT NULL,
    [leaveType] NVARCHAR(20) NOT NULL,
    [startDate] DATE NOT NULL,
    [endDate] DATE NOT NULL,
    [days] FLOAT(53) NOT NULL,
    [reason] NVARCHAR(1000) NOT NULL,
    [status] NVARCHAR(20) NOT NULL CONSTRAINT [LeaveRequest_status_df] DEFAULT 'PENDING',
    [reviewedById] UNIQUEIDENTIFIER,
    [reviewedAt] DATETIME2,
    [reviewNote] NVARCHAR(500),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [LeaveRequest_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [LeaveRequest_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [User_department_idx] ON [dbo].[User]([department]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [User_role_idx] ON [dbo].[User]([role]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [User_managerId_idx] ON [dbo].[User]([managerId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [RefreshToken_userId_idx] ON [dbo].[RefreshToken]([userId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Attendance_date_idx] ON [dbo].[Attendance]([date]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [LeaveRequest_userId_status_idx] ON [dbo].[LeaveRequest]([userId], [status]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [LeaveRequest_status_idx] ON [dbo].[LeaveRequest]([status]);

-- AddForeignKey
ALTER TABLE [dbo].[User] ADD CONSTRAINT [User_managerId_fkey] FOREIGN KEY ([managerId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[RefreshToken] ADD CONSTRAINT [RefreshToken_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[Attendance] ADD CONSTRAINT [Attendance_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[LeaveBalance] ADD CONSTRAINT [LeaveBalance_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[LeaveRequest] ADD CONSTRAINT [LeaveRequest_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[LeaveRequest] ADD CONSTRAINT [LeaveRequest_reviewedById_fkey] FOREIGN KEY ([reviewedById]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
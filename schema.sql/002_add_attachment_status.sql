-- Migration: Add approval workflow columns to attachments
-- Run this before deploying the new code

ALTER TABLE attachments
  ADD COLUMN status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending' AFTER storage_path,
  ADD COLUMN admin_note TEXT NULL AFTER status,
  ADD COLUMN reviewed_at TIMESTAMP NULL AFTER admin_note,
  ADD COLUMN reviewed_by BIGINT UNSIGNED NULL AFTER reviewed_at;

-- Update existing attachments to approved (so they aren't stuck in pending)
UPDATE attachments SET status = 'approved' WHERE status = 'pending';

-- =====================================================
-- FartCounter Complete Supabase Setup
-- Run this entire script in your Supabase SQL Editor
-- =====================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- CLEANUP (Safe to run on fresh or existing database)
-- =====================================================

-- Drop tables first (CASCADE will handle triggers and dependencies)
DROP TABLE IF EXISTS group_resets CASCADE;
DROP TABLE IF EXISTS group_invites CASCADE;
DROP TABLE IF EXISTS logs CASCADE;
DROP TABLE IF EXISTS group_members CASCADE;
DROP TABLE IF EXISTS groups CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS auto_confirm_self_log() CASCADE;
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS join_group_by_invite(TEXT) CASCADE;
DROP FUNCTION IF EXISTS create_group_with_owner(TEXT) CASCADE;
DROP FUNCTION IF EXISTS transfer_group_ownership(UUID, UUID) CASCADE;

-- Drop types
DROP TYPE IF EXISTS log_status CASCADE;
DROP TYPE IF EXISTS confidence_level CASCADE;

-- =====================================================
-- TYPES
-- =====================================================

CREATE TYPE log_status AS ENUM ('pending', 'confirmed', 'contested');
CREATE TYPE confidence_level AS ENUM ('low', 'medium', 'high');

-- =====================================================
-- TABLES
-- =====================================================

-- Profiles table (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  display_name TEXT,
  is_premium BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Groups table
CREATE TABLE groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  invite_code TEXT UNIQUE DEFAULT encode(gen_random_bytes(4), 'hex'),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Group members table
CREATE TABLE group_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID REFERENCES groups(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(group_id, user_id)
);

-- Logs table (for group fart logs)
CREATE TABLE logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID REFERENCES groups(id) ON DELETE CASCADE,
  farter_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  logger_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  confidence confidence_level DEFAULT 'medium',
  status log_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Group invites table
CREATE TABLE group_invites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID REFERENCES groups(id) ON DELETE CASCADE NOT NULL,
  code TEXT UNIQUE DEFAULT encode(gen_random_bytes(6), 'hex'),
  created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  expires_at TIMESTAMPTZ,
  max_uses INTEGER,
  use_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Group resets table (tracks when group stats are reset)
CREATE TABLE group_resets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID REFERENCES groups(id) ON DELETE CASCADE NOT NULL,
  reset_by UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  reset_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- INDEXES
-- =====================================================

CREATE INDEX idx_profiles_user_id ON profiles(user_id);
CREATE INDEX idx_groups_owner_id ON groups(owner_id);
CREATE INDEX idx_groups_invite_code ON groups(invite_code);
CREATE INDEX idx_group_members_group_id ON group_members(group_id);
CREATE INDEX idx_group_members_user_id ON group_members(user_id);
CREATE INDEX idx_logs_group_id ON logs(group_id);
CREATE INDEX idx_logs_farter_user_id ON logs(farter_user_id);
CREATE INDEX idx_logs_logger_user_id ON logs(logger_user_id);
CREATE INDEX idx_logs_timestamp ON logs(timestamp);
CREATE INDEX idx_group_invites_code ON group_invites(code);
CREATE INDEX idx_group_invites_group_id ON group_invites(group_id);

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to auto-confirm self-logged farts
CREATE OR REPLACE FUNCTION auto_confirm_self_log()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.farter_user_id = NEW.logger_user_id THEN
    NEW.status := 'confirmed';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to join a group by invite code (SECURITY DEFINER for RLS bypass)
CREATE OR REPLACE FUNCTION join_group_by_invite(invite_code_input TEXT)
RETURNS UUID AS $$
DECLARE
  target_group_id UUID;
  invite_record RECORD;
BEGIN
  -- First try to find by group's direct invite code
  SELECT id INTO target_group_id
  FROM groups
  WHERE invite_code = invite_code_input;

  -- If not found, try group_invites table
  IF target_group_id IS NULL THEN
    SELECT * INTO invite_record
    FROM group_invites
    WHERE code = invite_code_input
      AND (expires_at IS NULL OR expires_at > NOW())
      AND (max_uses IS NULL OR use_count < max_uses);

    IF invite_record IS NULL THEN
      RAISE EXCEPTION 'Invalid or expired invite code';
    END IF;

    target_group_id := invite_record.group_id;

    -- Increment use count
    UPDATE group_invites
    SET use_count = use_count + 1
    WHERE id = invite_record.id;
  END IF;

  -- Check if already a member
  IF EXISTS (
    SELECT 1 FROM group_members
    WHERE group_id = target_group_id AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Already a member of this group';
  END IF;

  -- Add user to group
  INSERT INTO group_members (group_id, user_id)
  VALUES (target_group_id, auth.uid());

  RETURN target_group_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create a group with owner as first member
CREATE OR REPLACE FUNCTION create_group_with_owner(group_name TEXT)
RETURNS UUID AS $$
DECLARE
  new_group_id UUID;
BEGIN
  -- Create the group
  INSERT INTO groups (name, owner_id)
  VALUES (group_name, auth.uid())
  RETURNING id INTO new_group_id;

  -- Add owner as first member
  INSERT INTO group_members (group_id, user_id)
  VALUES (new_group_id, auth.uid());

  RETURN new_group_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to transfer group ownership
CREATE OR REPLACE FUNCTION transfer_group_ownership(
  target_group_id UUID,
  new_owner_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
  -- Verify caller is current owner
  IF NOT EXISTS (
    SELECT 1 FROM groups
    WHERE id = target_group_id AND owner_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Only the group owner can transfer ownership';
  END IF;

  -- Verify new owner is a member
  IF NOT EXISTS (
    SELECT 1 FROM group_members
    WHERE group_id = target_group_id AND user_id = new_owner_id
  ) THEN
    RAISE EXCEPTION 'New owner must be a group member';
  END IF;

  -- Transfer ownership
  UPDATE groups
  SET owner_id = new_owner_id, updated_at = NOW()
  WHERE id = target_group_id;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Trigger for auto-confirming self-logs
CREATE TRIGGER on_log_insert_auto_confirm
  BEFORE INSERT ON logs
  FOR EACH ROW EXECUTE FUNCTION auto_confirm_self_log();

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_groups_updated_at
  BEFORE UPDATE ON groups
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_logs_updated_at
  BEFORE UPDATE ON logs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_resets ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- RLS POLICIES: Profiles
-- =====================================================

-- Users can view all profiles (for displaying names in groups)
CREATE POLICY "Profiles are viewable by authenticated users"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

-- Users can only update their own profile
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- =====================================================
-- RLS POLICIES: Groups
-- =====================================================

-- Users can view groups they are members of
CREATE POLICY "Users can view groups they belong to"
  ON groups FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM group_members
      WHERE group_members.group_id = groups.id
        AND group_members.user_id = auth.uid()
    )
  );

-- Users can create groups (premium check done in app)
CREATE POLICY "Authenticated users can create groups"
  ON groups FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_id);

-- Only owners can update their groups
CREATE POLICY "Owners can update their groups"
  ON groups FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- Only owners can delete their groups
CREATE POLICY "Owners can delete their groups"
  ON groups FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id);

-- =====================================================
-- RLS POLICIES: Group Members
-- =====================================================

-- Users can view members of groups they belong to
CREATE POLICY "Users can view members of their groups"
  ON group_members FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM group_members gm
      WHERE gm.group_id = group_members.group_id
        AND gm.user_id = auth.uid()
    )
  );

-- Users can add themselves to groups (via invite function)
CREATE POLICY "Users can join groups"
  ON group_members FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can leave groups (remove themselves)
CREATE POLICY "Users can leave groups"
  ON group_members FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Group owners can remove members
CREATE POLICY "Owners can remove group members"
  ON group_members FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM groups
      WHERE groups.id = group_members.group_id
        AND groups.owner_id = auth.uid()
    )
  );

-- =====================================================
-- RLS POLICIES: Logs
-- =====================================================

-- Users can view logs in their groups
CREATE POLICY "Users can view logs in their groups"
  ON logs FOR SELECT
  TO authenticated
  USING (
    group_id IS NULL AND farter_user_id = auth.uid()
    OR
    EXISTS (
      SELECT 1 FROM group_members
      WHERE group_members.group_id = logs.group_id
        AND group_members.user_id = auth.uid()
    )
  );

-- Group members can create logs
CREATE POLICY "Group members can create logs"
  ON logs FOR INSERT
  TO authenticated
  WITH CHECK (
    -- Solo logs (no group)
    (group_id IS NULL AND farter_user_id = auth.uid() AND logger_user_id = auth.uid())
    OR
    -- Group logs (must be member)
    EXISTS (
      SELECT 1 FROM group_members
      WHERE group_members.group_id = logs.group_id
        AND group_members.user_id = auth.uid()
    )
  );

-- Farters can update their own logs (to contest)
CREATE POLICY "Farters can update their logs"
  ON logs FOR UPDATE
  TO authenticated
  USING (auth.uid() = farter_user_id)
  WITH CHECK (auth.uid() = farter_user_id);

-- Loggers can delete their own logs (undo)
CREATE POLICY "Loggers can delete their logs"
  ON logs FOR DELETE
  TO authenticated
  USING (auth.uid() = logger_user_id);

-- =====================================================
-- RLS POLICIES: Group Invites
-- =====================================================

-- Group members can view invites for their groups
CREATE POLICY "Members can view group invites"
  ON group_invites FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM group_members
      WHERE group_members.group_id = group_invites.group_id
        AND group_members.user_id = auth.uid()
    )
  );

-- Group owners can create invites
CREATE POLICY "Owners can create invites"
  ON group_invites FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM groups
      WHERE groups.id = group_invites.group_id
        AND groups.owner_id = auth.uid()
    )
  );

-- Group owners can delete invites
CREATE POLICY "Owners can delete invites"
  ON group_invites FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM groups
      WHERE groups.id = group_invites.group_id
        AND groups.owner_id = auth.uid()
    )
  );

-- =====================================================
-- RLS POLICIES: Group Resets
-- =====================================================

-- Group members can view resets
CREATE POLICY "Members can view group resets"
  ON group_resets FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM group_members
      WHERE group_members.group_id = group_resets.group_id
        AND group_members.user_id = auth.uid()
    )
  );

-- Group owners can create resets
CREATE POLICY "Owners can create resets"
  ON group_resets FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM groups
      WHERE groups.id = group_resets.group_id
        AND groups.owner_id = auth.uid()
    )
  );

-- =====================================================
-- GRANT PERMISSIONS
-- =====================================================

-- Grant usage on schema
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Grant permissions on tables
GRANT SELECT ON profiles TO anon, authenticated;
GRANT ALL ON profiles TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON groups TO authenticated;
GRANT SELECT, INSERT, DELETE ON group_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON logs TO authenticated;
GRANT SELECT, INSERT, DELETE ON group_invites TO authenticated;
GRANT SELECT, INSERT ON group_resets TO authenticated;

-- Grant execute on functions
GRANT EXECUTE ON FUNCTION join_group_by_invite(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION create_group_with_owner(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION transfer_group_ownership(UUID, UUID) TO authenticated;

-- =====================================================
-- DONE!
-- =====================================================
-- Your FartCounter database is now set up!
-- 
-- Next steps:
-- 1. Enable Email Auth in Authentication > Providers
-- 2. Configure your app's redirect URL in Authentication > URL Configuration
-- 3. (Optional) Set up custom SMTP for production emails
-- =====================================================

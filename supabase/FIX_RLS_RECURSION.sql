-- =====================================================
-- FIX: Infinite recursion in group_members RLS policy
-- Run this ENTIRE script in Supabase SQL Editor
-- =====================================================

-- Step 1: Create a helper function that bypasses RLS to check membership
-- This function runs with SECURITY DEFINER so it doesn't trigger RLS checks
CREATE OR REPLACE FUNCTION is_group_member(check_group_id UUID, check_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM group_members 
    WHERE group_id = check_group_id 
    AND user_id = check_user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 2: Create helper function to get user's group IDs
CREATE OR REPLACE FUNCTION get_user_group_ids(check_user_id UUID)
RETURNS SETOF UUID AS $$
BEGIN
  RETURN QUERY SELECT group_id FROM group_members WHERE user_id = check_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 3: Drop ALL existing group_members policies
DROP POLICY IF EXISTS "Users can view members of their groups" ON group_members;
DROP POLICY IF EXISTS "Users can view their own memberships" ON group_members;
DROP POLICY IF EXISTS "Users can view co-members" ON group_members;
DROP POLICY IF EXISTS "Users can join groups" ON group_members;
DROP POLICY IF EXISTS "Users can leave groups" ON group_members;
DROP POLICY IF EXISTS "Owners can remove group members" ON group_members;

-- Step 4: Create new non-recursive policies using the helper function
-- SELECT: Users can view members of groups they belong to
CREATE POLICY "group_members_select"
  ON group_members FOR SELECT
  TO authenticated
  USING (is_group_member(group_id, auth.uid()));

-- INSERT: Users can add themselves to groups
CREATE POLICY "group_members_insert"
  ON group_members FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- DELETE: Users can remove themselves OR owners can remove anyone
CREATE POLICY "group_members_delete"
  ON group_members FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id 
    OR 
    EXISTS (SELECT 1 FROM groups WHERE groups.id = group_members.group_id AND groups.owner_id = auth.uid())
  );

-- Step 5: Fix groups table policies too
DROP POLICY IF EXISTS "Users can view groups they belong to" ON groups;

CREATE POLICY "groups_select"
  ON groups FOR SELECT
  TO authenticated
  USING (
    owner_id = auth.uid() 
    OR 
    id IN (SELECT get_user_group_ids(auth.uid()))
  );

-- Grant execute on helper functions
GRANT EXECUTE ON FUNCTION is_group_member(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_group_ids(UUID) TO authenticated;

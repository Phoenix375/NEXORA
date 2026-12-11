import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.API_URL;
const anonKey = process.env.ANON_KEY;
const serviceRoleKey = process.env.SERVICE_ROLE_KEY;
for (const [name, value] of Object.entries({ API_URL: url, ANON_KEY: anonKey, SERVICE_ROLE_KEY: serviceRoleKey })) {
  assert.ok(value, `Missing local Supabase environment variable: ${name}`);
}

const admin = createClient(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
const password = `Nexora-Course-Test-${randomUUID()}-Aa9!`;
const users = [];
const clients = [];

async function createUser(label) {
  const email = `nexora-course-${label}-${randomUUID()}@example.test`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  users.push(created.data.user.id);
  const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  clients.push(client);
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
  return { id: created.data.user.id, client };
}

try {
  const owner = await createUser("owner");
  const student = await createUser("student");
  const inviteStudent = await createUser("invite");
  const stranger = await createUser("stranger");
  const exhaustedStudent = await createUser("exhausted");
  const code = `CRS${randomUUID().replaceAll("-", "").slice(0, 5).toUpperCase()}`.slice(0, 8);

  const createdCourse = await admin.from("courses").insert({
    user_id: owner.id, code: `TST ${code.slice(0, 4)}`, title: "Local Course Membership Test",
    description: "Synthetic test course", instructor: "Test Instructor", archived: false,
  }).select("id, join_code").single();
  if (createdCourse.error) throw createdCourse.error;
  const courseId = createdCourse.data.id;
  const joinCode = createdCourse.data.join_code;
  assert.match(joinCode, /^[A-F0-9]{8}$/);

  const ownerMembership = await admin.from("course_memberships").select("role").eq("course_id", courseId).eq("member_user_id", owner.id).single();
  if (ownerMembership.error) throw ownerMembership.error;
  assert.equal(ownerMembership.data.role, "owner", "Course creator should be auto-enrolled as owner");

  const topic = await admin.from("course_topics").insert({ user_id: owner.id, course_id: courseId, name: "Foundations", description: "A shared topic" }).select("id").single();
  if (topic.error) throw topic.error;
  const material = await admin.from("study_materials").insert({ user_id: owner.id, course_id: courseId, topic_id: topic.data.id, title: "Course notes", description: "Shared learning resource", processing_status: "ready" }).select("id").single();
  if (material.error) throw material.error;

  const joinedByCode = await student.client.rpc("join_course_by_code", { p_join_code: joinCode.toLowerCase() });
  if (joinedByCode.error) throw joinedByCode.error;
  assert.equal(joinedByCode.data, courseId, "Join codes should be case-insensitive");
  const joinedAgain = await student.client.rpc("join_course_by_code", { p_join_code: joinCode });
  if (joinedAgain.error) throw joinedAgain.error;
  assert.equal(joinedAgain.data, courseId, "Joining an existing membership should be idempotent");

  const inaccessibleCourse = await stranger.client.from("courses").select("id").eq("id", courseId).maybeSingle();
  if (inaccessibleCourse.error) throw inaccessibleCourse.error;
  assert.equal(inaccessibleCourse.data, null, "Users without membership must not read a course");
  const inaccessibleTopic = await stranger.client.from("course_topics").select("id").eq("id", topic.data.id).maybeSingle();
  if (inaccessibleTopic.error) throw inaccessibleTopic.error;
  assert.equal(inaccessibleTopic.data, null, "Users without membership must not read course topics");
  const visibleCourse = await student.client.from("courses").select("id, title").eq("id", courseId).single();
  if (visibleCourse.error) throw visibleCourse.error;
  assert.equal(visibleCourse.data.id, courseId, "Member should read enrolled course");
  const visibleTopic = await student.client.from("course_topics").select("id").eq("id", topic.data.id).single();
  if (visibleTopic.error) throw visibleTopic.error;
  const visibleMaterial = await student.client.from("study_materials").select("id").eq("id", material.data.id).single();
  if (visibleMaterial.error) throw visibleMaterial.error;
  const deniedWrite = await student.client.from("course_topics").insert({ user_id: student.id, course_id: courseId, name: "Not allowed" }).select("id").single();
  assert.ok(deniedWrite.error, "Enrolled student must not gain owner write privileges");

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const inviteRow = await admin.from("course_invitations").insert({
    course_id: courseId, created_by: owner.id, token_hash: tokenHash,
    expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(), max_uses: 2,
  }).select("id, token_hash").single();
  if (inviteRow.error) throw inviteRow.error;
  assert.equal(inviteRow.data.token_hash, tokenHash);
  assert.notEqual(inviteRow.data.token_hash, token, "Only the hash, never the raw invitation token, is stored");

  const joinedByInvite = await inviteStudent.client.rpc("join_course_by_invite", { p_token_hash: tokenHash });
  if (joinedByInvite.error) throw joinedByInvite.error;
  assert.equal(joinedByInvite.data, courseId, "Valid invitation should grant membership");
  const invitedAgain = await inviteStudent.client.rpc("join_course_by_invite", { p_token_hash: tokenHash });
  if (invitedAgain.error) throw invitedAgain.error;
  assert.equal(invitedAgain.data, courseId, "Reusing an invitation for an existing member should be idempotent");
  const invitationUsage = await admin.from("course_invitations").select("uses_count").eq("id", inviteRow.data.id).single();
  if (invitationUsage.error) throw invitationUsage.error;
  assert.equal(invitationUsage.data.uses_count, 1, "A repeat visit by an existing member must not consume another invitation use");
  const invitedMembership = await inviteStudent.client.from("course_memberships").select("role").eq("course_id", courseId).eq("member_user_id", inviteStudent.id).single();
  if (invitedMembership.error) throw invitedMembership.error;
  assert.equal(invitedMembership.data.role, "student");

  const exhaustedToken = randomBytes(32).toString("base64url");
  const exhaustedHash = createHash("sha256").update(exhaustedToken).digest("hex");
  const exhaustedInvite = await admin.from("course_invitations").insert({ course_id: courseId, created_by: owner.id, token_hash: exhaustedHash, expires_at: new Date(Date.now() + 60_000).toISOString(), max_uses: 1 });
  if (exhaustedInvite.error) throw exhaustedInvite.error;
  const exhaustedJoin = await exhaustedStudent.client.rpc("join_course_by_invite", { p_token_hash: exhaustedHash });
  if (exhaustedJoin.error) throw exhaustedJoin.error;
  const secondExhaustedJoin = await stranger.client.rpc("join_course_by_invite", { p_token_hash: exhaustedHash });
  assert.ok(secondExhaustedJoin.error, "Invitation use limits must be enforced");

  const expiredTokenHash = createHash("sha256").update(randomBytes(32).toString("base64url")).digest("hex");
  const expired = await admin.from("course_invitations").insert({
    course_id: courseId, created_by: owner.id, token_hash: expiredTokenHash,
    expires_at: new Date(Date.now() - 60_000).toISOString(), max_uses: 1,
  });
  if (expired.error) throw expired.error;
  const expiredJoin = await inviteStudent.client.rpc("join_course_by_invite", { p_token_hash: expiredTokenHash });
  assert.ok(expiredJoin.error, "Expired invitation must not grant membership");

  process.stdout.write("PASS: owner membership, case-insensitive join codes, idempotent joins, member isolation, hashed invitation links, expiry and use limits.\\n");
} finally {
  await Promise.all(clients.map(client => client.auth.signOut().catch(() => undefined)));
  for (const id of users) {
    const deleted = await admin.auth.admin.deleteUser(id);
    if (deleted.error) throw deleted.error;
  }
}

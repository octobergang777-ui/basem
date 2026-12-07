const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" }
  });
}

const OWNER_ID = "33786d9e-c561-418f-b8ef-a4976868e2f0";

async function adminFetch(env, path, options = {}) {
  const headers = {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    ...(options.headers || {})
  };
  return fetch(`${env.SUPABASE_URL}${path}`, { ...options, headers });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
    if (request.method !== "POST") {
      return json({ ok: true, message: "Market Intelligence Admin API is running", version: "owner-permissions-account-v6" });
    }

    try {
      if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
        return json({ error: "Admin API environment is not configured" }, 500);
      }

      const authHeader = request.headers.get("Authorization");
      const publishableKey = request.headers.get("apikey");
      if (!authHeader?.startsWith("Bearer ") || !publishableKey) {
        return json({ error: "Unauthorized" }, 401);
      }

      const token = authHeader.slice(7).trim();
      const currentUserRes = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
        headers: { Authorization: `Bearer ${token}`, apikey: publishableKey }
      });
      if (!currentUserRes.ok) return json({ error: "Invalid session" }, 401);

      const currentUser = await currentUserRes.json();
      const profileRes = await adminFetch(
        env,
        `/rest/v1/profiles?id=eq.${encodeURIComponent(currentUser.id)}&select=role,active`
      );
      if (!profileRes.ok) return json({ error: "Could not verify system owner" }, 500);
      const profiles = await profileRes.json();
      const profile = profiles[0];

      if (currentUser.id !== OWNER_ID || !profile || profile.role !== "super_admin" || profile.active !== true) {
        return json({ error: "System owner access required" }, 403);
      }

      const body = await request.json();
      const action = String(body.action || "create_user").trim();


      if (action === "get_user") {
        const uid = String(body.user_id || "").trim();
        if (!uid) return json({ error: "Missing user id" }, 400);
        const r = await adminFetch(env, `/auth/v1/admin/users/${encodeURIComponent(uid)}`);
        const u = await r.json().catch(() => ({}));
        if (!r.ok) return json({ error: u.message || "Could not load user" }, r.status);
        return json({ ok: true, user: { id: u.id, email: u.email || "" } });
      }

      if (action === "save_permissions") {
        const uid = String(body.user_id || "").trim();
        const items = Array.isArray(body.permissions) ? body.permissions : [];
        if (!uid) return json({ error: "Missing user id" }, 400);
        const catalog = items.map(x => ({ key: String(x.permission_key||""), label: String(x.label||x.permission_key||"") })).filter(x=>x.key);
        if (catalog.length) {
          const cr = await adminFetch(env, "/rest/v1/permissions?on_conflict=key", {method:"POST",headers:{"Content-Type":"application/json",Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(catalog)});
          if(!cr.ok) return json({error:"Could not synchronize permission catalog",details:await cr.text()},500);
        }
        const rows=items.map(x=>({user_id:uid,permission_key:String(x.permission_key),allowed:!!x.allowed}));
        if(rows.length){
          const ir=await adminFetch(env,"/rest/v1/user_permissions?on_conflict=user_id,permission_key",{method:"POST",headers:{"Content-Type":"application/json",Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(rows)});
          if(!ir.ok)return json({error:"Could not save permissions",details:await ir.text()},500);
        }
        return json({ok:true,message:"Permissions saved successfully",saved:rows.length});
      }

      if (action === "update_auth" || action === "update_user") {
        const uid = String(body.user_id || body.id || "").trim();
        if (!uid) return json({ error: "Missing user id" }, 400);

        const authChanges = {};
        if (body.email) authChanges.email = String(body.email).trim().toLowerCase();
        if (body.password) {
          const password = String(body.password);
          if (password.length < 6) return json({ error: "Password must contain at least 6 characters" }, 400);
          authChanges.password = password;
        }

        if (authChanges.email) {
          const lr=await adminFetch(env,"/auth/v1/admin/users?page=1&per_page=1000");
          const lo=await lr.json().catch(()=>({}));
          const users=Array.isArray(lo.users)?lo.users:[];
          if(users.some(u=>u.id!==uid && String(u.email||"").toLowerCase()===authChanges.email)) return json({error:"البريد الإلكتروني مستخدم بالفعل لحساب آخر"},409);
        }
        if (Object.keys(authChanges).length) {
          const authRes = await adminFetch(env, `/auth/v1/admin/users/${encodeURIComponent(uid)}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(authChanges)
          });
          const authOut = await authRes.json().catch(() => ({}));
          if (!authRes.ok) return json({ error: authOut.message || authOut.msg || "Could not update login data" }, authRes.status);
        }

        // Compatibility with older front ends that sent profile fields through update_user.
        if (action === "update_user") {
          const allowedProfileFields = ["full_name", "phone", "employee_code", "job_title", "address", "avatar_url", "role", "active"];
          const patch = {};
          for (const key of allowedProfileFields) {
            if (Object.prototype.hasOwnProperty.call(body, key)) patch[key] = body[key];
          }
          if (uid === OWNER_ID) {
            patch.role = "super_admin";
            patch.active = true;
          } else if (patch.role === "super_admin") {
            patch.role = "admin";
          }
          if (Object.keys(patch).length) {
            patch.updated_at = new Date().toISOString();
            const pr = await adminFetch(env, `/rest/v1/profiles?id=eq.${encodeURIComponent(uid)}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
              body: JSON.stringify(patch)
            });
            if (!pr.ok) return json({ error: "Could not update user profile", details: await pr.text() }, 500);
          }
        }

        return json({ ok: true, message: "User updated successfully" });
      }

      if (action === "delete_user") {
        const uid = String(body.user_id || body.id || "").trim();
        if (!uid) return json({ error: "Missing user id" }, 400);
        if (uid === OWNER_ID) return json({ error: "System owner account cannot be deleted" }, 403);
        const dr = await adminFetch(env, `/auth/v1/admin/users/${encodeURIComponent(uid)}`, { method: "DELETE" });
        if (!dr.ok) return json({ error: "Could not delete user", details: await dr.text() }, dr.status);
        return json({ ok: true, message: "User deleted successfully" });
      }

      if (action === "create_user") {
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        const full_name = String(body.full_name || "").trim();
        const role = String(body.role || "sales").trim();

        if (!email || !password || !full_name) return json({ error: "Name, email and password are required" }, 400);
        if (password.length < 6) return json({ error: "Password must contain at least 6 characters" }, 400);
        const allowedRoles = ["admin", "sales_manager", "sales", "custom"];
        if (!allowedRoles.includes(role)) return json({ error: "Invalid role" }, 400);

        const lr=await adminFetch(env,"/auth/v1/admin/users?page=1&per_page=1000");
        const lo=await lr.json().catch(()=>({}));
        const users=Array.isArray(lo.users)?lo.users:[];
        if(users.some(u=>String(u.email||"").toLowerCase()===email)) return json({error:"البريد الإلكتروني مستخدم بالفعل"},409);

        const createRes = await adminFetch(env, "/auth/v1/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { full_name } })
        });
        const created = await createRes.json().catch(() => ({}));
        if (!createRes.ok) return json({ error: created.message || created.msg || "Could not create user" }, createRes.status);

        const profileSaveRes = await adminFetch(env, "/rest/v1/profiles?on_conflict=id", {
          method: "POST",
          headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=representation" },
          body: JSON.stringify({ id: created.id, full_name, role, active: true })
        });

        if (!profileSaveRes.ok) {
          const details = await profileSaveRes.text();
          await adminFetch(env, `/auth/v1/admin/users/${encodeURIComponent(created.id)}`, { method: "DELETE" });
          return json({ error: "User profile could not be created", details }, 500);
        }

        return json({ ok: true, message: "User created successfully", user: { id: created.id, email, full_name, role } });
      }

      return json({ error: `Unknown action: ${action}` }, 400);
    } catch (error) {
      return json({ error: error?.message || "Unexpected server error" }, 500);
    }
  }
};

"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guard";
import { getAdminLocale } from "@/lib/admin-locale";
import { generatePassword, hashPassword, MIN_PASSWORD_LENGTH } from "@/lib/password";

const isArabic = async () => (await getAdminLocale()) === "ar";

export type NewLogin = { ok: true; username: string; password: string } | { ok: false; error: string };

const usernameRe = /^[a-z0-9][a-z0-9._-]{2,29}$/;
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Owner creates a login. The one-time password is returned to the page (shown
 * once, never put in a URL or email) and passed on in person; the barber then
 * changes it under "Mein Konto".
 */
export async function createLogin(input: {
  stylistId: string;
  username: string;
  email: string;
  role: "OWNER" | "BARBER";
}): Promise<NewLogin> {
  await requireAdmin();
  const username = input.username.trim().toLowerCase();
  const email = input.email.trim().toLowerCase() || null;
  const role = input.role === "OWNER" ? "OWNER" : "BARBER";
  const stylistId = input.stylistId || null;

  if (!usernameRe.test(username)) return { ok: false, error: (await isArabic()) ? "اسم المستخدم: 3–30 حرفاً، فقط a–z و0–9 والنقطة والشرطة." : "Benutzername: 3–30 Zeichen, nur a–z, 0–9, Punkt, Strich." };
  if (email && !emailRe.test(email)) return { ok: false, error: (await isArabic()) ? "البريد الإلكتروني يبدو غير صحيح." : "Die E-Mail-Adresse sieht nicht richtig aus." };
  if (role === "BARBER" && !stylistId) return { ok: false, error: (await isArabic()) ? "حساب الحلاق يحتاج تقويماً (اختر الحلاق)." : "Ein Friseur-Zugang braucht einen Kalender (Friseur wählen)." };

  const clash = await prisma.user.findFirst({
    where: { OR: [{ username }, ...(email ? [{ email }] : []), ...(stylistId ? [{ stylistId }] : [])] },
    select: { username: true, email: true, stylistId: true },
  });
  if (clash?.username === username) return { ok: false, error: (await isArabic()) ? "اسم المستخدم هذا موجود من قبل." : "Diesen Benutzernamen gibt es schon." };
  if (email && clash?.email === email) return { ok: false, error: (await isArabic()) ? "هذا البريد الإلكتروني له حساب من قبل." : "Diese E-Mail hat schon einen Zugang." };
  if (stylistId && clash?.stylistId === stylistId) return { ok: false, error: (await isArabic()) ? "لهذا التقويم حساب من قبل." : "Für diesen Kalender gibt es schon einen Zugang." };

  const stylist = stylistId ? await prisma.stylist.findUnique({ where: { id: stylistId }, select: { name: true } }) : null;
  if (stylistId && !stylist) return { ok: false, error: (await isArabic()) ? "الحلاق غير موجود." : "Friseur nicht gefunden." };

  const password = generatePassword();
  await prisma.user.create({
    data: { username, email, role, stylistId, name: stylist?.name ?? username, passwordHash: await hashPassword(password) },
  });
  revalidatePath("/intern/team");
  return { ok: true, username, password };
}

/**
 * Owner sets a password of their choice (easy to remember, e.g. "steven-2026")
 * or, with an empty value, a new generated one. Returned once to the screen.
 */
export async function setLoginPassword(userId: string, chosen: string): Promise<NewLogin> {
  await requireAdmin();
  const ar = await isArabic();
  const password = chosen.trim() || generatePassword();
  if (password.length < MIN_PASSWORD_LENGTH)
    return { ok: false, error: ar ? `كلمة المرور تحتاج ${MIN_PASSWORD_LENGTH} أحرف على الأقل.` : `Das Passwort braucht mindestens ${MIN_PASSWORD_LENGTH} Zeichen.` };
  if (password.length > 200) return { ok: false, error: ar ? "كلمة المرور طويلة جداً." : "Das Passwort ist zu lang." };
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { username: true } });
  if (!user?.username) return { ok: false, error: ar ? "الحساب غير موجود." : "Zugang nicht gefunden." };
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(password) } });
  return { ok: true, username: user.username, password };
}

export async function setLoginActive(formData: FormData) {
  const me = await requireAdmin();
  const id = String(formData.get("id"));
  if (id === me.id) return; // never lock yourself out
  await prisma.user.update({ where: { id }, data: { isActive: formData.get("active") === "true" } });
  revalidatePath("/intern/team");
}

export async function deleteLogin(formData: FormData) {
  const me = await requireAdmin();
  const id = String(formData.get("id"));
  if (id === me.id) return;
  await prisma.user.delete({ where: { id } }); // their phone subscriptions go with it (cascade)
  revalidatePath("/intern/team");
}

export type BulkLogins =
  | { ok: true; created: { name: string; username: string; password: string }[] }
  | { ok: false; error: string };

/** "steven", "kuvia", "aysegul" … from a display name; names under 3 letters get "team" appended. */
function usernameFor(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/\s+/)[0]
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 24);
  return base.length >= 3 ? base : `${base}team`;
}

/**
 * One tap on the team page: a barber login for every ticked barber that has
 * none yet. Username = first name, readable one-time password each. The list
 * is shown once to the owner, who hands it out in person.
 */
export async function createLoginsForAll(stylistIds: string[]): Promise<BulkLogins> {
  await requireAdmin();
  const ar = await isArabic();
  const ids = [...new Set(stylistIds)].slice(0, 50);
  if (ids.length === 0) return { ok: false, error: ar ? "اختر حلاقاً واحداً على الأقل." : "Bitte mindestens eine Person auswählen." };

  const [stylists, existing] = await Promise.all([
    prisma.stylist.findMany({ where: { id: { in: ids }, isActive: true }, orderBy: { displayOrder: "asc" }, select: { id: true, name: true } }),
    prisma.user.findMany({ select: { username: true, stylistId: true } }),
  ]);
  const hasLogin = new Set(existing.map((u) => u.stylistId).filter(Boolean));
  const taken = new Set(existing.map((u) => u.username).filter(Boolean));

  const created: { name: string; username: string; password: string }[] = [];
  for (const s of stylists) {
    if (hasLogin.has(s.id)) continue; // double tap / someone was faster
    const base = usernameFor(s.name);
    let username = base;
    for (let i = 2; taken.has(username); i++) username = `${base}${i}`;
    taken.add(username);
    const password = generatePassword();
    await prisma.user.create({
      data: { username, role: "BARBER", stylistId: s.id, name: s.name, passwordHash: await hashPassword(password) },
    });
    created.push({ name: s.name, username, password });
  }
  // No revalidatePath here: with everyone done, the page would drop this form
  // (and the passwords with it) right away. The "Fertig" button refreshes.
  if (created.length === 0) return { ok: false, error: ar ? "لكل الحلاقين المختارين حساب من قبل." : "Die Ausgewählten haben schon alle einen Login." };
  return { ok: true, created };
}

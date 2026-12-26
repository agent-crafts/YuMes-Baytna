import { Link } from "react-router-dom";
import { useEffect, useState, type FormEvent } from "react";
import { Avatar, type AccountProfile } from "../../components/AccountAvatar";
import {
  userProfileApi,
  UserProfileApiError,
  type UserProfile,
} from "../../features/users";
import { formatUserDisplayName } from "../../utils/format-user-display-name";
import type { Locale } from "../../i18n";
import { isAppRole, type AppRole } from "../../../shared/app-role";
import "./profile.css";

export function ProfilePage({
  user,
  locale,
  subtitle,
  onProfileUpdated,
}: {
  user: AccountProfile;
  locale: Locale;
  subtitle: string;
  onProfileUpdated: (profile: UserProfile) => void;
}) {
  const ar = locale === "ar";
  const [displayName, setDisplayName] = useState(() =>
    formatUserDisplayName(user),
  );
  const [phone, setPhone] = useState(user.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    setDisplayName(formatUserDisplayName(user));
    setPhone(user.phone ?? "");
  }, [user.displayName, user.name, user.phone]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setSaved(false);
    setSaveError("");
    try {
      const profile = await userProfileApi.update({
        displayName: formatUserDisplayName({ name: displayName }),
        phone,
      });
      onProfileUpdated(profile);
      setSaved(true);
    } catch (failure) {
      setSaveError(
        failure instanceof UserProfileApiError && failure.status === 400
          ? ar
            ? "راجع اسم العرض ورقم الهاتف وحاول مرة أخرى."
            : "Check the display name and phone number, then try again."
          : ar
            ? "تعذر حفظ البيانات. حاول مرة أخرى."
            : "Unable to save your details. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="profile-page">
      <div className="page-heading-copy">
        <h1>{ar ? "الملف الشخصي" : "Profile"}</h1>
        <p className="page-subtitle">{subtitle}</p>
      </div>
      <section
        className="profile-panel"
        aria-label={ar ? "بيانات الحساب" : "Account details"}
      >
        <div className="profile-cover" aria-hidden="true">
          <svg viewBox="0 0 320 150" fill="none" focusable="false">
            <g stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
              <path d="M24 82 147 24 296 91 173 149Z M24 82V50L147 0 296 67V91 M147 0V24" />
              <path d="M65 63 214 130M106 43 255 110M98 115 221 57M173 149 173 117" />
              <path
                d="M48 83 76 70 104 83 76 96Z M119 49 147 36 175 49 147 62Z M191 83 219 70 247 83 219 96Z"
                fill="currentColor"
                fillOpacity=".15"
              />
            </g>
          </svg>
        </div>
        <div className="profile-identity">
          <Avatar user={user} />
          <div className="profile-name">
            <h2>
              <bdi>{formatUserDisplayName(user)}</bdi>
            </h2>
            <p>
              <bdi>{user.email}</bdi>
            </p>
            <AppRoleLabel key={user.email} locale={locale} />
          </div>
        </div>
      </section>
      <section
        className="panel profile-edit"
        aria-labelledby="profile-edit-title"
      >
        <div className="profile-section-heading">
          <h2 id="profile-edit-title">
            {ar ? "بيانات الملف الشخصي" : "Profile details"}
          </h2>
        </div>
        <form
          className="profile-edit-form"
          onSubmit={saveProfile}
          aria-busy={saving}
        >
          <div className="profile-edit-fields">
            <label>
              {ar ? "اسم العرض" : "Display name"}
              <input
                type="text"
                name="displayName"
                autoComplete="nickname"
                maxLength={80}
                value={displayName}
                onBlur={() =>
                  setDisplayName((value) =>
                    formatUserDisplayName({ name: value }),
                  )
                }
                onChange={(event) => {
                  setDisplayName(
                    formatUserDisplayName({ name: event.target.value }),
                  );
                  setSaved(false);
                  setSaveError("");
                }}
                disabled={saving}
              />
            </label>
            <label>
              {ar ? "رقم الهاتف" : "Phone number"}
              <input
                type="tel"
                name="phone"
                dir="ltr"
                autoComplete="tel"
                inputMode="tel"
                maxLength={32}
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  setSaved(false);
                  setSaveError("");
                }}
                disabled={saving}
              />
            </label>
          </div>
          {saveError && (
            <p className="profile-edit-message profile-edit-error" role="alert">
              {saveError}
            </p>
          )}
          {saved && (
            <p className="profile-edit-message" role="status">
              {ar ? "تم تحديث بياناتك." : "Your profile details are updated."}
            </p>
          )}
          <div className="profile-edit-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? ar
                  ? "جارٍ الحفظ…"
                  : "Saving…"
                : ar
                  ? "حفظ التغييرات"
                  : "Save changes"}
            </button>
          </div>
        </form>
      </section>
      <FamilyMemberships locale={locale} />
      <section className="panel profile-provider">
        <div className="profile-section-heading">
          <h2>{ar ? "طريقة تسجيل الدخول" : "Sign-in method"}</h2>
        </div>
        <div className="profile-provider-row">
          <svg
            viewBox="0 0 48 48"
            width="22"
            height="22"
            aria-hidden="true"
            focusable="false"
          >
            <path
              fill="#4285F4"
              d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"
            />
            <path
              fill="#34A853"
              d="M24 44c5.5 0 10.1-1.8 13.5-4.6l-6.6-5a12.2 12.2 0 0 1-18.2-6.4H6v5.2A20 20 0 0 0 24 44Z"
            />
            <path
              fill="#FBBC05"
              d="M12.7 28a12 12 0 0 1 0-8V14.8H6a20 20 0 0 0 0 18.4Z"
            />
            <path
              fill="#EA4335"
              d="M24 11.9c3 0 5.7 1 7.8 3l5.8-5.8A19.2 19.2 0 0 0 24 4 20 20 0 0 0 6 14.8l6.7 5.2A12 12 0 0 1 24 11.9Z"
            />
          </svg>
          <strong>Google</strong>
        </div>
        <p>
          {ar
            ? "تستخدم بيتنا حساب Google لتسجيل الدخول، ويمكنك تعديل بيانات ملفك الشخصي هنا."
            : "Baytna uses your Google account to sign in. You can edit your profile details here."}
        </p>
      </section>
    </div>
  );
}

function AppRoleLabel({ locale }: { locale: Locale }) {
  const [role, setRole] = useState<AppRole | null>(null);
  const [failed, setFailed] = useState(false);
  const ar = locale === "ar";

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/users/me", {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error("Unable to load role");
        return response.json() as Promise<{ user: { appRole: unknown } }>;
      })
      .then(({ user }) => {
        if (!isAppRole(user.appRole)) throw new Error("Invalid role");
        if (!controller.signal.aborted) setRole(user.appRole);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);

  if (failed)
    return (
      <small>{ar ? "تعذر تحميل صلاحية التطبيق" : "App role unavailable"}</small>
    );
  if (!role) return null;
  const label =
    role === "admin"
      ? ar
        ? "مدير التطبيق"
        : "App admin"
      : ar
        ? "مستخدم"
        : "User";
  return (
    <span className="profile-status">
      {ar ? "صلاحية التطبيق" : "App role"} · {label}
    </span>
  );
}

type FamilyMembership = { id: string; name: string; role: "responsible" | "member" };

function FamilyMemberships({ locale }: { locale: Locale }) {
  const ar = locale === "ar";
  const [families, setFamilies] = useState<FamilyMembership[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    setFamilies(null);

    fetch("/api/profile/families", {
      signal: controller.signal,
      credentials: "same-origin",
    })
      .then((response) => {
        if (!response.ok) throw new Error("Unable to load families");
        return response.json() as Promise<{ families: FamilyMembership[] }>;
      })
      .then((data) => {
        if (!controller.signal.aborted) setFamilies(data.families);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });

    return () => controller.abort();
  }, [attempt]);

  return (
    <section
      className="panel profile-families"
      aria-labelledby="profile-families-title"
    >
      <div className="profile-section-heading">
        <h2 id="profile-families-title">{ar ? "الكيان" : "Entity"}</h2>
        <Link className="profile-family-link" to="/family">
          {ar ? "كياناتي" : "My entities"}
        </Link>
      </div>
      {failed ? (
        <div role="alert" className="profile-family-empty">
          <p>{ar ? "تعذر تحميل الكيانات." : "Unable to load families."}</p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
          >
            {ar ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      ) : families === null ? (
        <p role="status">{ar ? "جاري تحميل الكيانات…" : "Loading families…"}</p>
      ) : families.length === 0 ? (
        <p className="profile-family-empty">
          {ar
            ? "أنت غير مرتبط بأي كيان حتى الآن."
            : "You are not a member of any family yet."}
        </p>
      ) : (
        <ul className="profile-family-list">
          {families.map((family) => (
            <li key={family.id}>
              <strong>
                <bdi>{family.name}</bdi>
              </strong>
              <span className="profile-status">
                {family.role === "responsible"
                  ? ar
                    ? "مسؤول"
                    : "Responsible"
                  : family.role === "member"
                    ? ar
                      ? "عضو"
                      : "Member"
                    : ar
                      ? "غير محددة"
                      : "Not assigned"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

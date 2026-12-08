"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { authClient } from "@/lib/auth-client";

import {
  UserRound,
  Palette,
  ShieldCheck,
  Bell,
  ChevronRight,
  Moon,
  Sun,
  Monitor,
  Mail,
  LockKeyhole,
  Settings2,
  Pencil,
  Save,
  X,
  Eye,
  EyeOff,
} from "lucide-react";

const sections = [
  { id: "account", label: "Account", icon: UserRound },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "preferences", label: "Preferences", icon: Bell },
];

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState("account");
  const [isEditingName, setIsEditingName] = useState(false);
  const [name, setName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState("");
  const [nameSuccess, setNameSuccess] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const { theme, setTheme, resolvedTheme } = useTheme();
  const { data: session, isPending } = authClient.useSession();

  const [emailNotifications, setEmailNotifications] = useState(false);
  const [preferencesLoading, setPreferencesLoading] = useState(true);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [preferencesError, setPreferencesError] = useState("");
  const [preferencesSuccess, setPreferencesSuccess] = useState("");
  const user = session?.user;

  const handleEditName = () => {
    setName(user?.name || "");
    setNameError("");
    setNameSuccess("");
    setIsEditingName(true);
  };

  const handleCancelEdit = () => {
    setIsEditingName(false);
    setNameError("");
    setName(user?.name || "");
  };

  const handleSaveName = async () => {
    const trimmedName = name.trim();

    if (!trimmedName) {
      setNameError("Name cannot be empty.");
      return;
    }

    if (trimmedName.length < 2) {
      setNameError("Name must contain at least 2 characters.");
      return;
    }

    if (trimmedName === user?.name) {
      setIsEditingName(false);
      return;
    }

    setSavingName(true);
    setNameError("");
    setNameSuccess("");

    try {
      const { error } = await authClient.updateUser({
        name: trimmedName,
      });

      if (error) {
        setNameError(error.message || "Unable to update your name.");
        return;
      }

      setIsEditingName(false);
      setNameSuccess("Your name has been updated successfully.");
    } catch {
      setNameError("Something went wrong. Please try again.");
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async () => {
    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("New password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError("New password must be different from your current password.");
      return;
    }

    setChangingPassword(true);

    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });

      if (error) {
        setPasswordError(error.message || "Unable to change password.");
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setPasswordSuccess("Your password has been changed successfully.");
    } catch {
      setPasswordError("Something went wrong. Please try again.");
    } finally {
      setChangingPassword(false);
    }
  };

  // Load saved preferences
useEffect(() => {
  let cancelled = false;

  const loadPreferences = async () => {
    try {
      const response = await fetch("/api/preferences", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Failed to load preferences.");
      }

      const data = await response.json();

      if (typeof data.email_notifications !== "boolean") {
        throw new Error("Invalid preferences response.");
      }

      if (!cancelled) {
        setEmailNotifications(data.email_notifications);
      }
    } catch {
      if (!cancelled) {
        setPreferencesError("Unable to load your preferences. Please refresh.");
      }
    } finally {
      if (!cancelled) {
        setPreferencesLoading(false);
      }
    }
  };

  loadPreferences();

  return () => {
    cancelled = true;
  };
}, []);

// Update email notification preference
const handleNotificationToggle = async () => {
  const previousValue = emailNotifications;
  const newValue = !previousValue;

  setEmailNotifications(newValue);
  setSavingPreferences(true);
  setPreferencesError("");
  setPreferencesSuccess("");

  try {
    const response = await fetch("/api/preferences", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email_notifications: newValue,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Failed to save preferences.");
    }

    setEmailNotifications(data.email_notifications);
    setPreferencesSuccess("Your preferences have been saved.");
  } catch (error) {
    setEmailNotifications(previousValue);

    setPreferencesError(
      error instanceof Error
        ? error.message
        : "Unable to save your preferences."
    );
  } finally {
    setSavingPreferences(false);
  }
  };

  return (
    <div className="space-y-8">
      {/* Heading */}
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Settings2 size={15} />
          Workspace settings
        </div>

        <h1 className="text-3xl font-bold tracking-tight">
          Settings
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Manage your account, appearance and preferences.
        </p>
      </div>

      {/* Settings layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[230px_minmax(0,1fr)]">
        {/* Settings navigation */}
        <aside className="h-fit rounded-xl border border-border bg-card p-3 text-card-foreground shadow-sm">
          <p className="mb-3 px-3 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            General
          </p>

          <nav className="space-y-1">
            {sections.map((section) => {
              const Icon = section.icon;
              const isActive = activeSection === section.id;

              return (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${
                    isActive
                      ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
                >
                  <Icon size={18} />
                  {section.label}

                  {isActive && (
                    <ChevronRight size={15} className="ml-auto" />
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Settings content */}
        <div className="min-w-0 space-y-6">
          {/* Account */}
          {activeSection === "account" && (
            <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
              <div className="mb-6">
                <h2 className="text-lg font-semibold">
                  Account information
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Information associated with your ClientDesk account.
                </p>
              </div>

              {isPending ? (
                <p className="text-sm text-muted-foreground">
                  Loading account...
                </p>
              ) : (
                <div className="space-y-5">
                  {/* Profile preview */}
                  <div className="flex items-center gap-4 rounded-xl border border-border bg-muted/50 p-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-500/15 text-lg font-semibold text-blue-600 dark:text-blue-400">
                      {user?.name
                        ?.split(" ")
                        .map((word) => word[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase() || "U"}
                    </div>

                    <div className="min-w-0">
                      <p className="font-semibold">
                        {user?.name || "User"}
                      </p>
                      <p className="truncate text-sm text-muted-foreground">
                        {user?.email || "No email available"}
                      </p>
                    </div>
                  </div>

                  {/* Full name */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium">
                        Full name
                      </label>

                      {!isEditingName && (
                        <button
                          type="button"
                          onClick={handleEditName}
                          className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-blue-600 transition hover:bg-blue-500/10 dark:text-blue-400"
                        >
                          <Pencil size={14} />
                          Edit
                        </button>
                      )}
                    </div>

                    {isEditingName ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 rounded-lg border border-input bg-background px-4 py-3">
                          <UserRound
                            size={17}
                            className="shrink-0 text-muted-foreground"
                          />

                          <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Enter your full name"
                            maxLength={100}
                            disabled={savingName}
                            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                          />
                        </div>

                        {nameError && (
                          <p className="text-xs text-destructive">
                            {nameError}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={handleSaveName}
                            disabled={savingName}
                            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <Save size={15} />
                            {savingName ? "Saving..." : "Save changes"}
                          </button>

                          <button
                            type="button"
                            onClick={handleCancelEdit}
                            disabled={savingName}
                            className="flex items-center gap-2 rounded-lg border border-gray-500 bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-red-500 hover:text-white disabled:opacity-60 dark:border-white dark:bg-background dark:text-white dark:hover:bg-red-500 dark:hover:text-white"
                          >
                            <X size={15} />
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 rounded-lg border border-input bg-background px-4 py-3">
                        <UserRound
                          size={17}
                          className="text-muted-foreground"
                        />
                        <span className="text-sm">
                          {user?.name || "Not available"}
                        </span>
                      </div>
                    )}

                    {nameSuccess && (
                      <p className="text-xs text-green-600 dark:text-green-400">
                        {nameSuccess}
                      </p>
                    )}
                  </div>

                  {/* Email */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Email address
                    </label>

                    <div className="flex items-center gap-3 rounded-lg border border-input bg-background px-4 py-3">
                      <Mail
                        size={17}
                        className="text-muted-foreground"
                      />
                      <span className="truncate text-sm">
                        {user?.email || "Not available"}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Your name can be edited here. Email changes require
                    additional verification.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Appearance */}
          {activeSection === "appearance" && (
            <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
              <h2 className="text-lg font-semibold">
                Appearance
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Customize how ClientDesk looks on your device.
              </p>

              <div className="mt-6 space-y-3">
                <p className="text-sm font-medium">
                  Dashboard theme
                </p>

                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { name: "Light", value: "light", icon: Sun },
                    { name: "Dark", value: "dark", icon: Moon },
                    { name: "System", value: "system", icon: Monitor },
                  ].map((option) => {
                    const Icon = option.icon;
                    const selected = theme === option.value;

                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setTheme(option.value)}
                        className={`flex flex-col items-center gap-3 rounded-xl border p-5 transition ${
                          selected
                            ? "border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400"
                            : "border-border text-muted-foreground hover:border-blue-500/50 hover:bg-accent"
                        }`}
                      >
                        <Icon size={23} />

                        <span className="text-sm font-medium">
                          {option.name}
                        </span>

                        {selected && (
                          <span className="text-[10px] font-semibold">
                            SELECTED
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs text-muted-foreground">
                  {theme === "system"
                    ? `Following your system preference. Currently using ${resolvedTheme ?? "system"} mode.`
                    : `${theme === "dark" ? "Dark" : "Light"} mode is selected.`}
                </p>
              </div>
            </div>
          )}

{/* Security */}
{activeSection === "security" && (
  <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
    <div className="flex items-center gap-3">
      <div className="rounded-lg bg-green-500/10 p-3">
        <ShieldCheck
          size={22}
          className="text-green-600 dark:text-green-400"
        />
      </div>

      <div>
        <h2 className="text-lg font-semibold">
          Security
        </h2>
        <p className="text-sm text-muted-foreground">
          Manage your account security.
        </p>
      </div>
    </div>

    {/* Password form */}
    <div className="mt-6 space-y-5 rounded-xl border border-border p-5">
      <div className="flex items-center gap-3">
        <LockKeyhole
          size={19}
          className="text-muted-foreground"
        />

        <div>
          <p className="text-sm font-medium">
            Change password
          </p>
          <p className="text-xs text-muted-foreground">
            Choose a strong password to protect your account.
          </p>
        </div>
      </div>

      {/* Password fields */}
      {[
        {
          label: "Current password",
          value: currentPassword,
          setter: setCurrentPassword,
          placeholder: "Enter current password",
        },
        {
          label: "New password",
          value: newPassword,
          setter: setNewPassword,
          placeholder: "Enter new password",
        },
        {
          label: "Confirm new password",
          value: confirmPassword,
          setter: setConfirmPassword,
          placeholder: "Confirm new password",
        },
      ].map((field) => (
        <div key={field.label} className="space-y-2">
          <label className="text-sm font-medium">
            {field.label}
          </label>

          <div className="flex items-center gap-3 rounded-lg border border-input bg-background px-4 py-3">
            <LockKeyhole
              size={16}
              className="shrink-0 text-muted-foreground"
            />

            <input
              type={showPasswords ? "text" : "password"}
              value={field.value}
              onChange={(e) => field.setter(e.target.value)}
              placeholder={field.placeholder}
              disabled={changingPassword}
              autoComplete="new-password"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />

            <button
              type="button"
              onClick={() => setShowPasswords(!showPasswords)}
              className="shrink-0 text-muted-foreground hover:text-foreground"
              aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
            >
              {showPasswords ? (
                <EyeOff size={17} />
              ) : (
                <Eye size={17} />
              )}
            </button>
          </div>
        </div>
      ))}

      {/* Error */}
      {passwordError && (
        <p className="text-sm text-destructive">
          {passwordError}
        </p>
      )}

      {/* Success */}
      {passwordSuccess && (
        <p className="text-sm text-green-600 dark:text-green-400">
          {passwordSuccess}
        </p>
      )}

      {/* Submit */}
      <button
        type="button"
        onClick={handleChangePassword}
        disabled={changingPassword}
        className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <LockKeyhole size={16} />
        {changingPassword ? "Updating password..." : "Update password"}
      </button>

      <p className="text-xs text-muted-foreground">
        Other active sessions will be revoked after a successful password change.
      </p>
    </div>
  </div>
)}

          {/* Preferences */}
{activeSection === "preferences" && (
  <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
    <div className="flex items-center gap-3">
      <div className="rounded-lg bg-purple-500/10 p-3">
        <Bell
          size={22}
          className="text-purple-600 dark:text-purple-400"
        />
      </div>

      <div>
        <h2 className="text-lg font-semibold">
          Preferences
        </h2>
        <p className="text-sm text-muted-foreground">
          Manage your notification preferences.
        </p>
      </div>
    </div>

    {/* Email notifications */}
    <div className="mt-6 rounded-xl border border-border p-5">
      <div className="flex items-center gap-3">
        <Mail
          size={20}
          className="text-muted-foreground"
        />

        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">
            Email notifications
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Control whether you want to receive email notifications.
          </p>
        </div>

        {/* Notification toggle */}
        <button
          type="button"
          role="switch"
          aria-checked={emailNotifications}
          aria-label="Email notifications"
          onClick={handleNotificationToggle}
          disabled={preferencesLoading || savingPreferences}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
            emailNotifications
              ? "bg-blue-600"
              : "bg-gray-400 dark:bg-gray-600"
          }`}
        >
          <span
            className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-all ${
              emailNotifications ? "left-6" : "left-1"
            }`}
          />
        </button>
      </div>

      {/* Current status */}
      <div className="mt-4 border-t border-border pt-4">
        {preferencesLoading ? (
          <p className="text-xs text-muted-foreground">
            Loading preferences...
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Notifications are currently{" "}
            <span className="font-semibold text-foreground">
              {emailNotifications ? "Enabled" : "Disabled"}
            </span>
          </p>
        )}

        {savingPreferences && (
          <p className="mt-2 text-xs text-muted-foreground">
            Saving your preferences...
          </p>
        )}

        {preferencesError && (
          <p className="mt-2 text-xs text-destructive">
            {preferencesError}
          </p>
        )}

        {preferencesSuccess && (
          <p className="mt-2 text-xs text-green-600 dark:text-green-400">
            {preferencesSuccess}
          </p>
        )}
      </div>
    </div>
  </div>
)}
        </div>
      </div>
    </div>
  );
}

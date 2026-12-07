
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getUser, patchUser } from "../../services/api.service"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function BasicInfoCard({
  // profile = {
  //   name: "Alex Morgan",
  //   email: "alex.morgan@email.com",
  //   phone: "+91 98765 43210",
  // },
  onSave,
}) {
  const [details, setDetails] = useState();
  const [activeField, setActiveField] = useState(null);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);


  useEffect(() => {
    let cancelled = false;
    getUser()
      .then((response) => {
        if (!cancelled) setDetails(response.data);
      })
      .catch(() => {
        if (!cancelled) toast.error("Couldn't load your profile");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [])

  const fields = [
    { key: "name", label: "Full Name" },
    { key: "email", label: "Email Address" },
    // Phone is the verified sign-in number (OTP), so it can't be changed here.
    { key: "phone", label: "Phone Number", readOnly: true },
  ];

  function openEdit(field) {
    setActiveField(field);
    // New OTP accounts have no name/email yet: start from "" so the input stays usable.
    setInputValue(details?.[field.key] ?? "");
  }

  function closeEdit() {
    if (isSaving) return;
    setActiveField(null);
    setInputValue("");
  }

  async function saveEdit() {
    const value = inputValue.trim();

    if (!activeField || !value || isSaving) return;

    if (activeField.key === "email" && !EMAIL_RE.test(value)) {
      toast.error("Enter a valid email address");
      return;
    }

    if (value === details?.[activeField.key]) {
      closeEdit();
      return;
    }

    setIsSaving(true);
    try {
      // Send only the field being changed.
      await patchUser({ [activeField.key]: value });
      const updatedDetails = { ...details, [activeField.key]: value };
      setDetails(updatedDetails);
      onSave?.(updatedDetails);
      toast.success(`${activeField.label} updated`);
      setActiveField(null);
      setInputValue("");
    } catch (error) {
      toast.error(error.response?.data?.message || "Couldn't save. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>{isLoading || !details ? (
      <div className="w-full px-5 pt-5">
        <p className="font-['Hanken_Grotesk'] text-sm text-on-surface-variant">Loading profile...</p>
      </div>
    ) : <>
            <section className="w-full px-5 pt-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-widest text-[#bccac0]">
                  Basic Information
                </span>

                <span className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-wider text-[#68dba9]">
                  Verified Profile
                </span>
              </div>

              <div className="space-y-3 rounded-lg bg-surface-container p-5 shadow-sm">
                {fields.map((field, index) => (
                  <div
                    key={field.key}
                    className={`flex items-center justify-between gap-3 py-2 ${index !== fields.length - 1
                      ? "border-b border-surface-container-high/60"
                      : ""
                      }`}
                  >
                    <div className="flex min-w-0 flex-col">
                      <span className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-wider text-[#bccac0]">
                        {field.label}
                      </span>

                      <span className="mt-0.5 wrap-break-word font-['Hanken_Grotesk'] text-[15px] font-medium text-on-surface">
                        {details?.[field.key] || "—"}
                      </span>
                    </div>

                    {field.readOnly ? (
                      <span className="flex shrink-0 items-center gap-1 px-2.5 py-1.5 font-['Space_Grotesk'] text-[11px] font-semibold uppercase text-[#87948b]">
                        <span className="material-symbols-outlined text-[14px]">
                          verified
                        </span>
                        Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openEdit(field)}
                        className="flex shrink-0 items-center gap-1 rounded bg-surface-container-high px-2.5 py-1.5 font-['Space_Grotesk'] text-[11px] font-semibold uppercase text-[#68dba9] transition-colors hover:bg-[#333537]"
                      >
                        <span className="material-symbols-outlined text-[14px]">
                          {details?.[field.key] ? "edit" : "add"}
                        </span>
                        {details?.[field.key] ? "Edit" : "Add"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
        

        {activeField && (
          <div
            className="fixed inset-0 z-100 flex items-center justify-center bg-surface/85 px-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeEdit();
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-profile-title"
              className="relative w-full max-w-xs rounded-xl bg-surface-container p-6 shadow-2xl"
            >
              <button
                type="button"
                onClick={closeEdit}
                aria-label="Close dialog"
                className="absolute right-3 top-3 text-[#bccac0] hover:text-on-surface"
              >
                <span className="material-symbols-outlined">close</span>
              </button>

              <div className="mb-3 flex items-center gap-2">
                <span className="material-symbols-outlined text-[22px] text-[#68dba9]">
                  edit_note
                </span>

                <span
                  id="edit-profile-title"
                  className="font-['Space_Grotesk'] text-sm font-semibold uppercase tracking-wider text-on-surface"
                >
                  Update Detail
                </span>
              </div>

              <label
                htmlFor="profile-edit-input"
                className="mb-1 block font-['Space_Grotesk'] text-[11px] font-semibold uppercase text-[#bccac0]"
              >
                {activeField.label}
              </label>

              <input
                id="profile-edit-input"
                type={activeField.key === "email" ? "email" : "text"}
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") saveEdit();
                  if (event.key === "Escape") closeEdit();
                }}
                autoFocus
                className="mb-4 w-full rounded border border-[#3d4a42] bg-surface-container-high px-3 py-2 font-['Hanken_Grotesk'] text-[15px] text-on-surface outline-none focus:border-[#68dba9]"
              />

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeEdit}
                  className="rounded px-3 py-1.5 font-['Space_Grotesk'] text-[11px] font-semibold uppercase text-[#bccac0] hover:text-on-surface"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={saveEdit}
                  disabled={!inputValue.trim() || isSaving}
                  className="rounded bg-[#68dba9] px-4 py-1.5 font-['Space_Grotesk'] text-[11px] font-semibold uppercase text-[#003825] transition-colors hover:bg-[#4edea3] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          </div>
        )}
  </>}</>
  );
}

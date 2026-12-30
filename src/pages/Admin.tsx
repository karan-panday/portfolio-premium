
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronRight,
  CircleHelp,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  IdCard,
  Code2,
  Folder,
  Languages,
  ImagePlus,
  LayoutDashboard,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Mail,
  Menu,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { uploadImage } from "../lib/api";
import type {
  AuthState,
  Content,
  Message,
  Navigate,
  PageContent,
  Profile,
  Project,
} from "../types";
import Modal from "../components/Modal";
import { LanguageEditor } from "../components/admin/LanguageEditor";
import { Field, ImageField } from "../components/admin/Fields";
import {
  CardEditor,
  CopyEditor,
  EducationEditor,
  FrameworkEditor,
} from "../components/admin/ContentEditors";

type Tab =
  | "overview"
  | "profile"
  | "card"
  | "education"
  | "frameworks"
  | "projects"
  | "skills"
  | "pages"
  | "contact"
  | "language"
  | "inbox"
  | "security";

const tabs: { id: Tab; label: string; icon: typeof UserRound }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "profile", label: "My profile", icon: UserRound },
  { id: "card", label: "Identity card", icon: IdCard },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "frameworks", label: "Tools & technologies", icon: Code2 },
  { id: "projects", label: "Projects", icon: Folder },
  { id: "skills", label: "Skills & services", icon: Sparkles },
  { id: "pages", label: "Page content", icon: FileText },
  { id: "contact", label: "Contact & links", icon: Mail },
  { id: "language", label: "Language", icon: Languages },
  { id: "inbox", label: "Inbox", icon: Mail },
  { id: "security", label: "Security", icon: ShieldCheck },
];

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

const errorText = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function PasswordForm({
  force = false,
  onAuthChange,
}: {
  force?: boolean;
  onAuthChange: (auth: AuthState) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));

    setError("");
    setSuccess(false);

    if (values.newPassword !== values.confirmPassword) {
      setError("The password confirmation does not match.");
      return;
    }

    setBusy(true);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user?.email) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const { error: verifyError } =
        await supabase.auth.signInWithPassword({
          email: userData.user.email,
          password: String(values.currentPassword),
        });

      if (verifyError) {
        throw new Error("Your current password is incorrect.");
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: String(values.newPassword),
      });

      if (updateError) throw updateError;

      onAuthChange({
        authenticated: true,
        mustChangePassword: false,
        csrfToken: "",
        username: userData.user.email,
      });

      form.reset();
      setSuccess(true);
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="admin-form password-form" onSubmit={submit}>
      <Field label="Current password">
        <input
          type="password"
          name="currentPassword"
          autoComplete="current-password"
          required
          maxLength={128}
        />
      </Field>

      <Field
        label="New password"
        hint="At least 10 characters, including letters and numbers."
      >
        <input
          type="password"
          name="newPassword"
          autoComplete="new-password"
          minLength={10}
          maxLength={128}
          pattern="(?=.*[A-Za-z])(?=.*[0-9]).{10,}"
          required
        />
      </Field>

      <Field label="Confirm new password">
        <input
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          minLength={10}
          maxLength={128}
          required
        />
      </Field>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {success && (
        <p className="admin-success" role="status">
          <CheckCheck size={17} />
          Password updated successfully.
        </p>
      )}

      <button type="submit" className="button primary" disabled={busy}>
        {busy ? (
          <LoaderCircle size={16} className="spin" />
        ) : (
          <LockKeyhole size={16} />
        )}{" "}
        {force ? "Change password & enter studio" : "Update password"}
      </button>
    </form>
  );
}

function ProjectEditor({
  project,
  onClose,
  onSaved,
}: {
  project: Project;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [draft, setDraft] = useState(clone(project));
  const [tools, setTools] = useState((project.tools || []).join(", "));
  const [gallery, setGallery] = useState((project.gallery || []).join("\n"));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!!project.id);

  const change = <K extends keyof Project>(key: K, value: Project[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const body = {
        ...draft,
        tools: tools
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean),
        gallery: gallery
          .split("\n")
          .map((value) => value.trim())
          .filter(Boolean),
      };

      const { data, error: fetchError } = await supabase
        .from("portfolio_content")
        .select("document")
        .eq("id", 1)
        .single();

      if (fetchError) throw fetchError;

      const current = data.document as Content;

      const updatedProjects = project.id
        ? current.projects.map((item) =>
            item.id === project.id
              ? { ...body, id: project.id }
              : item,
          )
        : [...current.projects, { ...body, id: crypto.randomUUID() }];

      const { error: saveError } = await supabase
        .from("portfolio_content")
        .upsert({
          id: 1,
          document: {
            ...current,
            projects: updatedProjects,
          },
          updated_at: new Date().toISOString(),
        });

      if (saveError) throw saveError;

      await onSaved();
      onClose();
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={project.id ? "Edit project" : "Add project"}
      onClose={onClose}
      className="project-editor"
    >
      <span className="eyebrow">THE PROJECT STUDIO</span>
      <h2>{project.id ? "Refine your work." : "Make room for good work."}</h2>
      <p className="admin-muted">
        Saved projects are published directly to the portfolio.
      </p>

      <form className="admin-form" onSubmit={submit}>
        <ImageField
          value={draft.image}
          onChange={(url) => change("image", url)}
          label="Project cover"
          onError={setError}
        />

        <div className="admin-form-grid">
          <Field label="Project title">
            <input
              required
              value={draft.title}
              maxLength={200}
              onChange={(event) => {
                change("title", event.target.value);
                if (!slugTouched) change("slug", slugify(event.target.value));
              }}
            />
          </Field>

          <Field
            label="URL slug"
            hint="Use lowercase letters, numbers, and hyphens."
          >
            <input
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              value={draft.slug}
              onChange={(event) => {
                setSlugTouched(true);
                change("slug", event.target.value);
              }}
            />
          </Field>

          <Field label="Category">
            <select
              value={draft.category}
              onChange={(event) => change("category", event.target.value)}
            >
              <option>Web Development</option>
              <option>UI/UX Design</option>
              <option>Cybersecurity Awareness</option>
              <option>Event Organization</option>
            </select>
          </Field>

          <Field label="Year">
            <input
              value={draft.year}
              maxLength={20}
              onChange={(event) => change("year", event.target.value)}
            />
          </Field>

          <Field label="Short summary" wide>
            <textarea
              value={draft.summary}
              required
              maxLength={500}
              rows={2}
              onChange={(event) => change("summary", event.target.value)}
            />
          </Field>

          <Field label="My role (optional)">
            <input
              value={draft.role || ""}
              maxLength={200}
              onChange={(event) => change("role", event.target.value)}
            />
          </Field>

          <Field label="Project description" wide>
            <textarea
              value={draft.description}
              required
              maxLength={10000}
              rows={4}
              onChange={(event) => change("description", event.target.value)}
            />
          </Field>

          <Field label="Approach / challenge" wide>
            <textarea
              value={draft.challenge}
              maxLength={10000}
              rows={3}
              onChange={(event) => change("challenge", event.target.value)}
            />
          </Field>

          <Field label="Technologies" hint="Separate items with commas.">
            <input
              value={tools}
              onChange={(event) => setTools(event.target.value)}
            />
          </Field>

          <Field label="Live project URL (optional)">
            <input
              type="url"
              placeholder="https://"
              value={draft.url}
              onChange={(event) => change("url", event.target.value)}
            />
          </Field>

          <Field label="Cover image URL (optional)" wide>
            <input
              value={draft.image}
              placeholder="https://..."
              onChange={(event) => change("image", event.target.value)}
            />
          </Field>

          <Field
            label="Project gallery (optional)"
            wide
            hint="One image URL per line, or upload images using the button below."
          >
            <textarea
              rows={3}
              value={gallery}
              onChange={(event) => setGallery(event.target.value)}
            />
          </Field>
        </div>

        <label className="gallery-upload text-button">
          <ImagePlus size={16} /> Add gallery image
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;

              setBusy(true);

              try {
                const url = await uploadImage(file);
                setGallery((current) =>
                  [current, url].filter(Boolean).join("\n"),
                );
              } catch (error) {
                setError(errorText(error));
              } finally {
                setBusy(false);
                event.target.value = "";
              }
            }}
          />
        </label>

        <label className="admin-checkbox">
          <input
            type="checkbox"
            checked={draft.featured}
            onChange={(event) => change("featured", event.target.checked)}
          />
          Feature this project
        </label>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="modal-actions">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button primary" type="submit" disabled={busy}>
            {busy ? (
              <LoaderCircle className="spin" size={16} />
            ) : (
              <Save size={16} />
            )}
            Save project
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Admin({
  content,
  onContentChange,
  navigate,
}: {
  content: Content;
  onContentChange: (content: Content) => void;
  navigate: Navigate;
}) {
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [draft, setDraft] = useState<Content>(clone(content));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeMessage, setActiveMessage] = useState<Message | null>(null);
  const [sidebar, setSidebar] = useState(false);
  const [mobile, setMobile] = useState(
    () => window.matchMedia("(max-width: 900px)").matches,
  );

  const sidebarRef = useRef<HTMLElement>(null);

  const updateAuth = (next: AuthState) => {
    setAuth(next);
  };

  // Supabase authentication state
  useEffect(() => {
    let mounted = true;

    const applySession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        setError(error.message);
        setAuth({
          authenticated: false,
          mustChangePassword: false,
          csrfToken: "",
        });
        return;
      }

      const user = data.session?.user;

      setAuth({
        authenticated: Boolean(user),
        mustChangePassword: false,
        csrfToken: "",
        username: user?.email,
      });
    };

    applySession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      const user = session?.user;

      setAuth({
        authenticated: Boolean(user),
        mustChangePassword: false,
        csrfToken: "",
        username: user?.email,
      });
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 900px)");
    const change = () => setMobile(query.matches);

    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);

  useEffect(() => {
    if (!sidebar || !mobile || !sidebarRef.current) return;

    const panel = sidebarRef.current;
    const previous = document.activeElement as HTMLElement | null;
    const before = document.documentElement.style.overflow;

    document.documentElement.style.overflow = "hidden";

    const controls = () =>
      Array.from(
        panel.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)"),
      ).filter((element) => element.getClientRects().length);

    controls()[0]?.focus();

    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setSidebar(false);
      }

      if (event.key !== "Tab") return;

      const items = controls();
      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", keyboard);

    return () => {
      document.documentElement.style.overflow = before;
      document.removeEventListener("keydown", keyboard);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [sidebar, mobile]);

  useEffect(() => {
    if (!dirty) setDraft(clone(content));
  }, [content, dirty]);

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!dirty) return;

    const before = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };

    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, [dirty]);

  // Load inbox messages from Supabase
  useEffect(() => {
    if (!auth?.authenticated || auth.mustChangePassword) return;

    const loadMessages = async () => {
      const { data, error } = await supabase
        .from("contact_messages")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        setError(error.message);
        return;
      }

      setMessages((data || []) as Message[]);
    };

    loadMessages();
  }, [auth?.authenticated, auth?.mustChangePassword, tab]);

  const updateProfile = <K extends keyof Profile>(
    key: K,
    value: Profile[K],
  ) => {
    setDraft((current) => ({
      ...current,
      profile: { ...current.profile, [key]: value },
    }));
    setDirty(true);
  };

  const updateSection = <K extends keyof Content>(
    key: K,
    value: Content[K],
  ) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setDirty(true);
  };

  const updatePage = (key: keyof PageContent, value: string) => {
    setDraft((current) => ({
      ...current,
      pages: { ...current.pages, [key]: value },
    }));
    setDirty(true);
  };

  // Refresh portfolio content from Supabase
  const refresh = async () => {
    const { data, error } = await supabase
      .from("portfolio_content")
      .select("document")
      .eq("id", 1)
      .single();

    if (error) throw error;

    const updated = data.document as Content;
    onContentChange(updated);
  };

  // Save portfolio content to Supabase
  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const { error } = await supabase
        .from("portfolio_content")
        .upsert({
          id: 1,
          document: draft,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;

      onContentChange(draft);
      setDraft(clone(draft));
      setDirty(false);
      setToast("Changes saved and published to the portfolio.");
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  };

  // Sign in with Supabase Auth
  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const form = new FormData(event.currentTarget);
      const email = String(form.get("email") || "");
      const password = String(form.get("password") || "");

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      updateAuth({
        authenticated: true,
        mustChangePassword: false,
        csrfToken: "",
        username: data.user.email,
      });
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  };

  const leave = () => {
    if (
      !dirty ||
      window.confirm("You have unsaved changes. Leave the studio anyway?")
    ) {
      navigate("/");
    }
  };

  if (!auth || !auth.authenticated || auth.mustChangePassword)
    return (
      <main className="admin-auth">
        <a
          className="auth-back animated-link"
          href="/"
          onClick={(event) => {
            event.preventDefault();
            navigate("/");
          }}
        >
          <ArrowLeft size={15} />
          Back to portfolio
        </a>

        <div className="auth-composition">
          <div className="auth-story">
            <a
              className="wordmark"
              href="/"
              onClick={(event) => {
                event.preventDefault();
                navigate("/");
              }}
            >
              {content.profile.brand}
              <span>.</span>
              <span className="studio-label">/ STUDIO</span>
            </a>

            <span className="eyebrow">A SPACE FOR YOUR IDEAS</span>

            <h1>
              Your work.
              <br />
              Your story.
              <br />
              <span>Your studio.</span>
            </h1>

            <p>
              A space to care for all the good things
              <br />
              you’re building.
            </p>

            <div className="auth-line" />

            <span className="auth-footnote">
              THOUGHTFULLY DESIGNED. ENTIRELY YOURS.
            </span>
          </div>

          <div className="auth-form-side">
            {auth?.mustChangePassword ? (
              <>
                <span className="auth-icon">
                  <LockKeyhole size={26} />
                </span>

                <span className="eyebrow">FIRST THINGS FIRST</span>

                <h2>
                  Make it yours.
                  <br />
                  Keep it secure.
                </h2>

                <p>
                  Change the initial password before managing your portfolio.
                </p>

                <PasswordForm force onAuthChange={updateAuth} />
              </>
            ) : (
              <>
                <span className="auth-icon">
                  <ShieldCheck size={27} />
                </span>

                <span className="eyebrow">WELCOME BACK</span>

                <h2>
                  A little behind
                  <br />
                  the scenes.
                </h2>

                <p>Sign in to manage your work and story.</p>

                {!auth && !error ? (
                  <div className="auth-loading">
                    <LoaderCircle className="spin" size={22} />
                    Connecting to the studio...
                  </div>
                ) : (
                  <form className="admin-form" onSubmit={login}>
                    <Field label="Email address">
                      <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        required
                        maxLength={254}
                      />
                    </Field>

                    <Field label="Password">
                      <span className="password-input">
                        <input
                          name="password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          required
                          maxLength={128}
                        />

                        <button
                          type="button"
                          className="icon-button"
                          onClick={() =>
                            setShowPassword((current) => !current)
                          }
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                        >
                          {showPassword ? (
                            <EyeOff size={18} />
                          ) : (
                            <Eye size={18} />
                          )}
                        </button>
                      </span>
                    </Field>

                    {error && (
                      <p className="form-error" role="alert">
                        {error}
                      </p>
                    )}

                    <button
                      className="button primary"
                      disabled={busy || !auth}
                      type="submit"
                    >
                      {busy ? (
                        <LoaderCircle size={17} className="spin" />
                      ) : (
                        <>
                          Enter the studio
                          <ArrowRight size={17} />
                        </>
                      )}
                    </button>

                    {!auth && (
                      <button
                        type="button"
                        className="text-button"
                        onClick={async () => {
                          setError("");

                          const { data, error } =
                            await supabase.auth.getSession();

                          if (error) {
                            setError(error.message);
                            return;
                          }

                          const user = data.session?.user;

                          updateAuth({
                            authenticated: Boolean(user),
                            mustChangePassword: false,
                            csrfToken: "",
                            username: user?.email,
                          });
                        }}
                      >
                        Try connecting again <ArrowRight size={15} />
                      </button>
                    )}
                  </form>
                )}
              </>
            )}
          </div>
        </div>

        <div className="auth-copyright">
          &copy; {new Date().getFullYear()} {content.profile.name} / Private
          workspace
        </div>
      </main>
    );

  const settingsTab = [
    "profile",
    "card",
    "education",
    "frameworks",
    "skills",
    "pages",
    "contact",
    "language",
  ].includes(tab);

  const unread = messages.filter((message) => !message.is_read).length;

  const newProject: Project = {
    id: "",
    slug: "",
    title: "",
    category: "Web Development",
    year: "",
    summary: "",
    description: "",
    challenge: "",
    image: "",
    gallery: [],
    tools: [],
    url: "",
    role: "",
    featured: false,
  };

  const pageLabels: Record<keyof PageContent, string> = {
    heroGreeting: "Hero: greeting",
    heroLineOne: "Hero: first line",
    heroLineTwo: "Hero: second line",
    heroEyebrow: "Hero: eyebrow",
    aboutTitle: "About: section title",
    aboutHeadline: "About: headline (line breaks supported)",
    skillsTitle: "Skills: title (line breaks supported)",
    educationTitle: "Education: section title",
    educationDescription: "Education: section description",
    frameworksTitle: "Tools: section title",
    frameworksDescription: "Tools: section description",
    projectsTitle: "Projects: section title",
    projectsDescription: "Projects: section description",
    contactTitle: "Contact: title (line breaks supported)",
    contactDescription: "Contact: description",
    footerNote: "Footer: short note",
  };

  return (
    <div className="admin-app">
      <aside
        ref={sidebarRef}
        inert={mobile && !sidebar}
        aria-label="Studio navigation"
        className={`admin-sidebar ${sidebar ? "open" : ""}`}
      >
        <div className="sidebar-brand">
          <a
            className="wordmark"
            href="/"
            onClick={(event) => {
              event.preventDefault();
              leave();
            }}
          >
            {content.profile.brand}
            <span>.</span>
          </a>

          <span>STUDIO</span>

          <button
            className="icon-button sidebar-close"
            aria-label="Close sidebar"
            onClick={() => setSidebar(false)}
          >
            <X size={20} />
          </button>
        </div>

        <span className="sidebar-label">YOUR WORKSPACE</span>

        <nav aria-label="Studio navigation">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={tab === id ? "active" : ""}
              onClick={() => {
                setTab(id);
                setSidebar(false);
                setError("");
              }}
            >
              <Icon size={17} />
              <span>{label}</span>

              {id === "inbox" && unread > 0 && (
                <span className="inbox-count">{unread}</span>
              )}

              {tab === id && <ChevronRight size={14} />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="storage-status">
            <span className="status-dot" />
            Supabase connected<span>CLOUD STORAGE</span>
          </div>

          <button className="sidebar-preview" onClick={leave}>
            <ExternalLink size={16} />
            View website
            <ArrowUpRight size={14} />
          </button>

          <button
            className="sidebar-logout"
            onClick={async () => {
              if (
                dirty &&
                !window.confirm("Leave without saving your changes?")
              )
                return;

              try {
                const { error } = await supabase.auth.signOut();

                if (error) throw error;

                setDirty(false);
                setMessages([]);
                setActiveMessage(null);

                setAuth({
                  authenticated: false,
                  mustChangePassword: false,
                  csrfToken: "",
                });
              } catch (error) {
                setError(errorText(error));
              }
            }}
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      {sidebar && (
        <button
          className="sidebar-backdrop"
          aria-label="Close sidebar"
          onClick={() => setSidebar(false)}
        />
      )}

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <button
              className="icon-button admin-menu-button"
              aria-label="Open studio navigation"
              aria-expanded={sidebar}
              onClick={() => setSidebar(true)}
            >
              <Menu size={21} />
            </button>

            <span>Studio</span>
            <ChevronRight size={13} />
            <span>{tabs.find((item) => item.id === tab)?.label}</span>
          </div>

          <span className="admin-identity">
            <span className="admin-avatar">
              {content.profile.firstName.slice(0, 1)}
            </span>
            {auth.username}
            <ShieldCheck size={14} />
          </span>
        </header>

        <main className="admin-content">
          <div className="admin-page-heading">
            <div>
              <span className="eyebrow">
                YOUR PORTFOLIO, THOUGHTFULLY MANAGED
              </span>

              <h1>
                {tab === "overview"
                  ? `Hello, ${content.profile.firstName}.`
                  : tabs.find((item) => item.id === tab)?.label}
              </h1>

              <p>
                {tab === "overview"
                  ? "A little space to make a big impression."
                  : "Every small detail contributes to the bigger story."}
              </p>
            </div>

            {settingsTab && (
              <div className="admin-save-actions">
                {dirty && (
                  <button
                    className="button secondary small"
                    onClick={() => {
                      setDraft(clone(content));
                      setDirty(false);
                    }}
                  >
                    Discard changes
                  </button>
                )}

                <button
                  form="admin-settings"
                  type="submit"
                  className="button primary small"
                  disabled={!dirty || busy}
                >
                  {busy ? (
                    <LoaderCircle size={15} className="spin" />
                  ) : (
                    <Save size={15} />
                  )}
                  Save changes
                </button>
              </div>
            )}

            {settingsTab && (
              <div className="admin-save-bottom">
                <span>
                  Changes are saved in the cloud and published to the
                  portfolio.
                </span>

                <button
                  className="button primary small"
                  form="admin-settings"
                  type="submit"
                  disabled={!dirty || busy}
                >
                  {busy ? (
                    <LoaderCircle size={15} className="spin" />
                  ) : (
                    <Save size={15} />
                  )}{" "}
                  Save to portfolio
                </button>
              </div>
            )}

            {tab === "projects" && (
              <button
                className="button primary small"
                onClick={() => setEditing(newProject)}
              >
                <Plus size={16} />
                Add project
              </button>
            )}
          </div>

          {error && (
            <div className="admin-error-banner" role="alert">
              {error}
              <button
                className="icon-button"
                aria-label="Dismiss error"
                onClick={() => setError("")}
              >
                <X size={16} />
              </button>
            </div>
          )}

          {dirty && settingsTab && (
            <p className="unsaved-note">
              <span />
              You have unsaved changes.
            </p>
          )}

          {tab === "overview" && (
            <>
              <div className="admin-overview-intro">
                <div>
                  <span className="eyebrow">A WORK IN PROGRESS. ALWAYS.</span>

                  <h2>
                    Good things
                    <br />
                    start here<span>.</span>
                  </h2>

                  <p>
                    Your profile, projects, and story are saved securely in the
                    cloud and visible to visitors. Make this space your own.
                  </p>

                  <button
                    className="text-button animated-link"
                    onClick={() => setTab("profile")}
                  >
                    Start with your profile
                    <ArrowUpRight size={16} />
                  </button>
                </div>

                <div className="overview-quick-links">
                  <button onClick={() => setTab("projects")}>
                    <Folder size={23} />
                    <span>
                      <strong>
                        {content.projects.length.toString().padStart(2, "0")}
                      </strong>
                      Projects published
                    </span>
                    <ArrowUpRight size={20} />
                  </button>

                  <button onClick={() => setTab("skills")}>
                    <Sparkles size={23} />
                    <span>
                      <strong>
                        {content.skills.length.toString().padStart(2, "0")}
                      </strong>
                      Skills & services
                    </span>
                    <ArrowUpRight size={20} />
                  </button>

                  <button onClick={() => setTab("inbox")}>
                    <Mail size={23} />
                    <span>
                      <strong>{unread.toString().padStart(2, "0")}</strong>
                      Unread conversations
                    </span>
                    <ArrowUpRight size={20} />
                  </button>
                </div>
              </div>

              <div className="admin-section-top">
                <h2>Your recent work</h2>

                <button
                  className="text-button"
                  onClick={() => setTab("projects")}
                >
                  Manage all
                  <ArrowRight size={15} />
                </button>
              </div>

              <div className="admin-project-list">
                {content.projects.slice(0, 3).map((project) => (
                  <button
                    className="admin-project-list-item"
                    key={project.id}
                    onClick={() => setEditing(project)}
                  >
                    {project.image ? (
                      <img
                        src={project.image}
                        alt={`${project.title} project`}
                      />
                    ) : (
                      <ImagePlus size={20} aria-hidden="true" />
                    )}

                    <span>
                      <strong>{project.title}</strong>
                      <small>{project.category}</small>
                    </span>

                    <span>{project.year}</span>
                    <Pencil size={16} />
                  </button>
                ))}
              </div>

              <p className="admin-placeholder-note">
                <CircleHelp size={16} />
                Add your own work and information here to personalize your
                portfolio.
              </p>
            </>
          )}

          {settingsTab && (
            <form
              id="admin-settings"
              className="admin-form admin-settings-form"
              onSubmit={save}
            >
              {tab === "card" && (
                <CardEditor
                  value={draft.card}
                  profile={draft.profile}
                  onChange={(value) => updateSection("card", value)}
                  onError={setError}
                />
              )}

              {tab === "education" && (
                <EducationEditor
                  value={draft.education}
                  onChange={(value) => updateSection("education", value)}
                  onError={setError}
                />
              )}

              {tab === "frameworks" && (
                <FrameworkEditor
                  value={draft.frameworks}
                  onChange={(value) => updateSection("frameworks", value)}
                  onError={setError}
                />
              )}

              {tab === "profile" && (
                <>
                  <div className="admin-section-title">
                    <UserRound size={20} />
                    <div>
                      <h2>The person behind the pixels.</h2>
                      <p>
                        This identity appears in the hero, identity card, About
                        section, and footer.
                      </p>
                    </div>
                  </div>

                  <ImageField
                    value={draft.profile.portrait}
                    onChange={(url) => updateProfile("portrait", url)}
                    label="Profile photo"
                    onError={setError}
                  />

                  <ImageField
                    value={draft.profile.portraitHover}
                    onChange={(url) => updateProfile("portraitHover", url)}
                    label="Alternate profile photo"
                    onError={setError}
                  />

                  <Field
                    label="Alternate profile photo URL"
                    hint="Use an image with the same pose and crop as the profile photo."
                  >
                    <input
                      value={draft.profile.portraitHover}
                      onChange={(event) =>
                        updateProfile("portraitHover", event.target.value)
                      }
                    />
                  </Field>

                  <div className="admin-form-grid">
                    <Field label="Full name">
                      <input
                        value={draft.profile.name}
                        required
                        maxLength={100}
                        onChange={(event) =>
                          updateProfile("name", event.target.value)
                        }
                      />
                    </Field>

                    <Field label="First name">
                      <input
                        value={draft.profile.firstName}
                        required
                        maxLength={30}
                        onChange={(event) =>
                          updateProfile("firstName", event.target.value)
                        }
                      />
                    </Field>

                    <Field label="Wordmark / brand" hint="Without a period.">
                      <input
                        value={draft.profile.brand}
                        required
                        maxLength={25}
                        onChange={(event) =>
                          updateProfile("brand", event.target.value)
                        }
                      />
                    </Field>

                    <Field label="Professional title">
                      <input
                        value={draft.profile.role}
                        required
                        maxLength={100}
                        onChange={(event) =>
                          updateProfile("role", event.target.value)
                        }
                      />
                    </Field>

                    <Field label="Location">
                      <input
                        value={draft.profile.location}
                        maxLength={100}
                        onChange={(event) =>
                          updateProfile("location", event.target.value)
                        }
                      />
                    </Field>

                    <Field label="Profile photo URL">
                      <input
                        value={draft.profile.portrait}
                        required
                        onChange={(event) =>
                          updateProfile("portrait", event.target.value)
                        }
                      />
                    </Field>

                    <Field label="Short introduction (hero)" wide>
                      <textarea
                        rows={3}
                        value={draft.profile.intro}
                        required
                        maxLength={1000}
                        onChange={(event) =>
                          updateProfile("intro", event.target.value)
                        }
                      />
                    </Field>

                    <Field label="About me" wide>
                      <textarea
                        rows={4}
                        value={draft.profile.about}
                        required
                        maxLength={5000}
                        onChange={(event) =>
                          updateProfile("about", event.target.value)
                        }
                      />
                    </Field>

                    <Field label="More about me" wide>
                      <textarea
                        rows={4}
                        value={draft.profile.aboutMore}
                        maxLength={5000}
                        onChange={(event) =>
                          updateProfile("aboutMore", event.target.value)
                        }
                      />
                    </Field>
                  </div>
                </>
              )}

              {tab === "contact" && (
                <>
                  <div className="admin-section-title">
                    <Mail size={20} />
                    <div>
                      <h2>Keep the conversation open.</h2>
                      <p>Contact details and social links shown to visitors.</p>
                    </div>
                  </div>

                  <div className="admin-form-grid">
                    <Field
                      label="Contact email"
                      hint="Optional. Leave blank if you don’t want to publish an email address."
                      wide
                    >
                      <input
                        type="email"
                        value={draft.profile.email}
                        onChange={(event) =>
                          updateProfile("email", event.target.value)
                        }
                      />
                    </Field>

                    {(["github", "linkedin", "figma"] as const).map((key) => (
                      <Field
                        key={key}
                        label={
                          key === "github"
                            ? "GitHub URL"
                            : key === "linkedin"
                              ? "LinkedIn URL"
                              : "Figma portfolio URL"
                        }
                        wide
                      >
                        <input
                          type="url"
                          value={draft.profile[key]}
                          placeholder="https://"
                          onChange={(event) =>
                            updateProfile(key, event.target.value)
                          }
                        />
                      </Field>
                    ))}
                  </div>

                  <label className="admin-checkbox">
                    <input
                      type="checkbox"
                      checked={Boolean(draft.profile.available)}
                      onChange={(event) =>
                        updateProfile("available", event.target.checked)
                      }
                    />
                    Open to learning and conversations
                  </label>

                  <p className="admin-info-note">
                    <Mail size={17} />
                    Contact form messages are stored in the studio inbox; they
                    are not sent by email.
                  </p>
                </>
              )}

              {tab === "pages" && (
                <>
                  <div className="admin-section-title">
                    <FileText size={20} />
                    <div>
                      <h2>Find the right words.</h2>
                      <p>Edit headings and microcopy without changing code.</p>
                    </div>
                  </div>

                  <div className="admin-form-grid">
                    {(Object.keys(pageLabels) as (keyof PageContent)[]).map(
                      (key) => (
                        <Field
                          key={key}
                          label={pageLabels[key]}
                          wide={
                            key.toLowerCase().includes("description") ||
                            key.toLowerCase().includes("headline")
                          }
                        >
                          <textarea
                            rows={
                              key.toLowerCase().includes("description") ? 3 : 2
                            }
                            maxLength={5000}
                            value={draft.pages[key]}
                            onChange={(event) =>
                              updatePage(key, event.target.value)
                            }
                          />
                        </Field>
                      ),
                    )}
                  </div>
                </>
              )}

              {tab === "language" && (
                <LanguageEditor
                  value={draft.settings}
                  onChange={(value) => updateSection("settings", value)}
                />
              )}

              {tab === "pages" && (
                <CopyEditor
                  value={draft.copy}
                  onChange={(value) => updateSection("copy", value)}
                />
              )}

              {tab === "skills" && (
                <>
                  <div className="admin-section-title">
                    <Sparkles size={20} />
                    <div>
                      <h2>What you bring to the table.</h2>
                      <p>
                        Organize your areas of interest, descriptions, and tools
                        as they appear on the website.
                      </p>
                    </div>
                  </div>

                  <div className="admin-skills-list">
                    {draft.skills.map((skill, index) => (
                      <div className="admin-skill-editor" key={skill.id}>
                        <div className="skill-editor-top">
                          <span>
                            SKILL / {String(index + 1).padStart(2, "0")}
                          </span>

                          <div>
                            <button
                              className="icon-button"
                              type="button"
                              aria-label={`Move ${skill.title} up`}
                              disabled={index === 0}
                              onClick={() => {
                                const skills = [...draft.skills];

                                [skills[index - 1], skills[index]] = [
                                  skills[index],
                                  skills[index - 1],
                                ];

                                setDraft((current) => ({
                                  ...current,
                                  skills,
                                }));

                                setDirty(true);
                              }}
                            >
                              <ArrowUp size={15} />
                            </button>

                            <button
                              className="icon-button"
                              type="button"
                              aria-label={`Move ${skill.title} down`}
                              disabled={index === draft.skills.length - 1}
                              onClick={() => {
                                const skills = [...draft.skills];

                                [skills[index], skills[index + 1]] = [
                                  skills[index + 1],
                                  skills[index],
                                ];

                                setDraft((current) => ({
                                  ...current,
                                  skills,
                                }));

                                setDirty(true);
                              }}
                            >
                              <ArrowDown size={15} />
                            </button>

                            <button
                              className="icon-button danger-text"
                              type="button"
                              aria-label={`Remove ${skill.title}`}
                              onClick={() => {
                                setDraft((current) => ({
                                  ...current,
                                  skills: current.skills.filter(
                                    (item) => item.id !== skill.id,
                                  ),
                                }));

                                setDirty(true);
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>

                        <Field label="Skill or interest">
                          <input
                            value={skill.title}
                            required
                            maxLength={200}
                            onChange={(event) => {
                              setDraft((current) => ({
                                ...current,
                                skills: current.skills.map((item) =>
                                  item.id === skill.id
                                    ? { ...item, title: event.target.value }
                                    : item,
                                ),
                              }));

                              setDirty(true);
                            }}
                          />
                        </Field>

                        <Field label="Description">
                          <textarea
                            value={skill.description}
                            rows={2}
                            maxLength={3000}
                            onChange={(event) => {
                              setDraft((current) => ({
                                ...current,
                                skills: current.skills.map((item) =>
                                  item.id === skill.id
                                    ? {
                                        ...item,
                                        description: event.target.value,
                                      }
                                    : item,
                                ),
                              }));

                              setDirty(true);
                            }}
                          />
                        </Field>

                        <Field
                          label="Tools and technologies"
                          hint="Separate items with commas."
                        >
                          <input
                            value={skill.tools.join(", ")}
                            onChange={(event) => {
                              setDraft((current) => ({
                                ...current,
                                skills: current.skills.map((item) =>
                                  item.id === skill.id
                                    ? {
                                        ...item,
                                        tools: event.target.value
                                          .split(",")
                                          .map((value) => value.trim()),
                                      }
                                    : item,
                                ),
                              }));

                              setDirty(true);
                            }}
                          />
                        </Field>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => {
                      setDraft((current) => ({
                        ...current,
                        skills: [
                          ...current.skills,
                          {
                            id: crypto.randomUUID(),
                            title: "",
                            description: "",
                            tools: [],
                          },
                        ],
                      }));

                      setDirty(true);
                    }}
                  >
                    <Plus size={16} />
                    Add skill or interest
                  </button>
                </>
              )}
            </form>
          )}

          {tab === "projects" && (
            <>
              <p className="admin-project-description">
                A collection of work and involvement. Edit a project to update
                its details and assets.
              </p>

              <div className="admin-projects-grid">
                {content.projects.map((project) => (
                  <article key={project.id} className="admin-project-tile">
                    <div className="admin-project-cover">
                      {project.image ? (
                        <img
                          src={project.image}
                          alt={`${project.title} project`}
                        />
                      ) : (
                        <ImagePlus size={24} aria-hidden="true" />
                      )}

                      {project.featured && <span>FEATURED</span>}
                    </div>

                    <div className="admin-project-tile-content">
                      <span className="eyebrow">
                        {[project.category, project.year]
                          .filter(Boolean)
                          .join(" / ")}
                      </span>

                      <h2>{project.title}</h2>
                      <p>{project.summary}</p>

                      <div>
                        <button
                          className="button secondary small"
                          onClick={() => setEditing(project)}
                        >
                          <Pencil size={14} />
                          Edit project
                        </button>

                        <a
                          className="icon-button"
                          href={`/projects/${project.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Preview ${project.title}`}
                        >
                          <Eye size={17} />
                        </a>

                        <button
                          className="icon-button danger-text"
                          aria-label={`Delete ${project.title}`}
                          onClick={() => setDeleting(project)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {!content.projects.length && (
                <div className="empty-state">
                  <Folder size={35} />
                  <h2>Your next project starts here.</h2>

                  <button
                    className="button primary"
                    onClick={() => setEditing(newProject)}
                  >
                    <Plus size={16} />
                    Add your first project
                  </button>
                </div>
              )}
            </>
          )}

          {tab === "security" && (
            <div className="admin-security">
              <div className="admin-section-title">
                <ShieldCheck size={21} />

                <div>
                  <h2>A secure little corner.</h2>
                  <p>
                    Your account is protected by Supabase Authentication.
                    Sessions are securely managed by Supabase.
                  </p>
                </div>
              </div>

              <PasswordForm onAuthChange={updateAuth} />

              <p className="admin-info-note">
                <ShieldCheck size={17} />
                Your password is securely managed by Supabase Authentication.
              </p>
            </div>
          )}

          {tab === "inbox" && (
            <div className="admin-inbox">
              <div className="inbox-list">
                {messages.length ? (
                  messages.map((message) => (
                    <button
                      key={message.id}
                      className={`inbox-message ${activeMessage?.id === message.id ? "active" : ""} ${!message.is_read ? "unread" : ""}`}
                      onClick={async () => {
                        setActiveMessage(message);

                        if (!message.is_read) {
                          try {
                            const { error } = await supabase
                              .from("contact_messages")
                              .update({ is_read: true })
                              .eq("id", message.id);

                            if (error) throw error;

                            setMessages((current) =>
                              current.map((item) =>
                                item.id === message.id
                                  ? { ...item, is_read: true }
                                  : item,
                              ),
                            );
                          } catch (error) {
                            setError(errorText(error));
                          }
                        }
                      }}
                    >
                      <span className="message-initial">
                        {message.name.charAt(0).toUpperCase()}
                      </span>

                      <span>
                        <strong>{message.name}</strong>
                        <small>{message.message.slice(0, 65)}</small>
                      </span>

                      <time>
                        {new Date(message.created_at).toLocaleDateString(
                          "en",
                          {
                            day: "numeric",
                            month: "short",
                          },
                        )}
                      </time>

                      {!message.is_read && <i />}
                    </button>
                  ))
                ) : (
                  <div className="empty-state">
                    <Mail size={32} />

                    <h3>
                      A good conversation
                      <br />
                      is on its way.
                    </h3>

                    <p>Messages from your contact form will appear here.</p>
                  </div>
                )}
              </div>

              <div className="inbox-detail">
                {activeMessage ? (
                  <>
                    <span className="eyebrow">A NEW CONVERSATION</span>

                    <h2>{activeMessage.name}</h2>

                    <a
                      className="animated-link"
                      href={`mailto:${activeMessage.email}`}
                    >
                      {activeMessage.email}
                      <ArrowUpRight size={14} />
                    </a>

                    <time>
                      {new Date(activeMessage.created_at).toLocaleString(
                        "en",
                        {
                          dateStyle: "long",
                          timeStyle: "short",
                        },
                      )}
                    </time>

                    <p>{activeMessage.message}</p>

                    <div>
                      <a
                        className="button primary small"
                        href={`mailto:${activeMessage.email}?subject=${encodeURIComponent("Re: Let’s connect")}`}
                      >
                        <Mail size={15} />
                        Reply by email
                      </a>

                      <button
                        className="icon-button danger-text"
                        aria-label="Delete message"
                        onClick={async () => {
                          if (
                            !window.confirm("Permanently delete this message?")
                          )
                            return;

                          try {
                            const { error } = await supabase
                              .from("contact_messages")
                              .delete()
                              .eq("id", activeMessage.id);

                            if (error) throw error;

                            setMessages((current) =>
                              current.filter(
                                (message) => message.id !== activeMessage.id,
                              ),
                            );

                            setActiveMessage(null);
                            setToast("Message deleted.");
                          } catch (error) {
                            setError(errorText(error));
                          }
                        }}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="empty-state">
                    <Mail size={30} />
                    <p>Select a conversation to read the message.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          <footer className="admin-content-footer">
            <span>{content.profile.brand}. / Studio</span>

            <span>
              <ShieldCheck size={12} />
              Your content. Safely stored.
            </span>
          </footer>
        </main>
      </div>

      {toast && (
        <div className="admin-toast" role="status">
          <Check size={18} />
          {toast}

          <button
            className="icon-button"
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {editing && (
        <ProjectEditor
          key={editing.id || "new"}
          project={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            await refresh();
            setToast("Project saved and published.");
          }}
        />
      )}

      {deleting && (
        <Modal
          title="Delete project"
          onClose={() => setDeleting(null)}
          className="confirm-modal"
        >
          <span className="delete-symbol">
            <Trash2 size={25} />
          </span>

          <h2>Let this one go?</h2>

          <p>
            <strong>{deleting.title}</strong> will be permanently deleted from
            the portfolio. This action cannot be undone.
          </p>

          <div className="modal-actions">
            <button
              className="button secondary"
              onClick={() => setDeleting(null)}
            >
              Keep project
            </button>

            <button
              className="button danger"
              disabled={busy}
              onClick={async () => {
                setBusy(true);

                try {
                  const { data, error: fetchError } = await supabase
                    .from("portfolio_content")
                    .select("document")
                    .eq("id", 1)
                    .single();

                  if (fetchError) throw fetchError;

                  const current = data.document as Content;

                  const updated = {
                    ...current,
                    projects: current.projects.filter(
                      (project) => project.id !== deleting.id,
                    ),
                  };

                  const { error: saveError } = await supabase
                    .from("portfolio_content")
                    .upsert({
                      id: 1,
                      document: updated,
                      updated_at: new Date().toISOString(),
                    });

                  if (saveError) throw saveError;

                  await refresh();
                  setDeleting(null);
                  setToast("Project deleted.");
                } catch (error) {
                  setError(errorText(error));
                  setDeleting(null);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? (
                <LoaderCircle size={15} className="spin" />
              ) : (
                <Trash2 size={15} />
              )}
              Delete project
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

import {
  ArrowDown,
  ArrowUp,
  Code2,
  GraduationCap,
  IdCard,
  Plus,
  Trash2,
  Type,
} from "lucide-react";
import { Field, ImageField } from "./Fields";
import IdentityBadge from "../IdentityBadge";
import type {
  Education,
  Framework,
  IdentityCardContent,
  Profile,
} from "../../types";

export function CardEditor({
  value,
  profile,
  onChange,
  onError,
}: {
  value: IdentityCardContent;
  profile: Profile;
  onChange: (value: IdentityCardContent) => void;
  onError: (error: string) => void;
}) {
  const update = (key: keyof IdentityCardContent, next: string) =>
    onChange({ ...value, [key]: next });
  const groups: {
    title: string;
    fields: [keyof IdentityCardContent, string, string?][];
  }[] = [
    {
      title: "Top section",
      fields: [
        ["heading", "Card label"],
        [
          "roleText",
          "Role on the card",
          "Leave blank to use the professional title from your profile.",
        ],
        ["titleLineOne", "Card title: first line"],
        ["titleLineTwo", "Card title: second line"],
        ["mark", "Decorative card symbol"],
        ["editionLabel", "Edition label"],
        ["editionYear", "Card edition"],
      ],
    },
    {
      title: "Identitas & detail kecil",
      fields: [
        [
          "displayName",
          "Name on the card",
          "Leave blank to use the profile name.",
        ],
        [
          "brandText",
          "Brand on the card",
          "Leave blank to use the profile wordmark.",
        ],
        ["identifier", "Identifier / code"],
        ["photoCaption", "Photo caption"],
        ["footerLineOne", "Card footer: first line"],
        ["footerLineTwo", "Card footer: second line"],
        ["strapText", "Lanyard text"],
        ["dragHint", "Card drag instructions"],
        ["keyboardHint", "Keyboard instructions"],
        ["resetLabel", "Reset button label"],
      ],
    },
  ];
  return (
    <>
      <div className="admin-section-title">
        <IdCard size={21} />
        <div>
          <h2>Your identity. Every little detail.</h2>
          <p>
            Edit the text, colors, photos, logo, and signature on your identity
            card.
          </p>
        </div>
      </div>
      <div className="admin-card-layout">
        <div className="admin-card-form">
          {groups.map((group) => (
            <div className="admin-editor-section" key={group.title}>
              <h3>{group.title}</h3>
              <div className="admin-form-grid">
                {group.fields.map(([key, label, hint]) => (
                  <Field key={key} label={label} hint={hint}>
                    <input
                      value={value[key]}
                      maxLength={key.includes("Line") ? 100 : 250}
                      onChange={(event) => update(key, event.target.value)}
                    />
                  </Field>
                ))}
              </div>
            </div>
          ))}
          <div className="admin-editor-section">
            <h3>Photos & alternate portrait</h3>
            <ImageField
              value={value.portrait || profile.portrait}
              onChange={(url) => update("portrait", url)}
              label="Card photo"
              onError={onError}
            />
            <Field
              label="Card photo URL"
              hint="Leave blank to use your profile photo."
            >
              <input
                value={value.portrait}
                onChange={(event) => update("portrait", event.target.value)}
              />
            </Field>
            <ImageField
              value={value.portraitHover || profile.portraitHover}
              onChange={(url) => update("portraitHover", url)}
              label="Alternate card photo"
              onError={onError}
            />
            <Field
              label="Alternate card photo URL"
              hint="Use a photo with the same pose and crop. This transitions between two images; it is not real-time image processing."
            >
              <input
                value={value.portraitHover}
                onChange={(event) =>
                  update("portraitHover", event.target.value)
                }
              />
            </Field>
          </div>
          <div className="admin-editor-section">
            <h3>Signature & logo</h3>
            <Field label="Signature text">
              <input
                value={value.signatureText}
                maxLength={60}
                onChange={(event) =>
                  update("signatureText", event.target.value)
                }
              />
            </Field>
            <ImageField
              value={value.signatureImage}
              onChange={(url) => update("signatureImage", url)}
              label="Signature image"
              onError={onError}
            />
            <Field
              label="Signature image URL"
              hint="Optional. Use a transparent PNG, or leave blank for the animated text signature."
            >
              <input
                value={value.signatureImage}
                onChange={(event) =>
                  update("signatureImage", event.target.value)
                }
              />
            </Field>
            <ImageField
              value={value.logoImage}
              onChange={(url) => update("logoImage", url)}
              label="Card logo"
              onError={onError}
            />
            <Field
              label="Card logo URL"
              hint="Leave blank to use a monogram from the brand name."
            >
              <input
                value={value.logoImage}
                onChange={(event) => update("logoImage", event.target.value)}
              />
            </Field>
          </div>
          <div className="admin-editor-section">
            <h3>Card colors</h3>
            <div className="admin-form-grid">
              {(
                [
                  ["accentColor", "Card accent color"],
                  ["paperColor", "Card background color"],
                ] as const
              ).map(([key, label]) => (
                <Field key={key} label={label}>
                  <span className="admin-color-field">
                    <input
                      type="color"
                      value={value[key]}
                      aria-label={label}
                      onChange={(event) => update(key, event.target.value)}
                    />
                    <span>{value[key]}</span>
                  </span>
                </Field>
              ))}
            </div>
          </div>
        </div>
        <aside className="admin-card-preview">
          <span className="eyebrow">LIVE IDENTITY PREVIEW</span>
          <IdentityBadge profile={profile} card={value} />
          <p>Live preview. Save your changes to publish the updated card.</p>
        </aside>
      </div>
    </>
  );
}

function CollectionActions({
  index,
  count,
  name,
  move,
  remove,
}: {
  index: number;
  count: number;
  name: string;
  move: (direction: number) => void;
  remove: () => void;
}) {
  return (
    <div>
      <button
        type="button"
        className="icon-button"
        aria-label={`Move ${name} up`}
        disabled={index === 0}
        onClick={() => move(-1)}
      >
        <ArrowUp size={15} />
      </button>
      <button
        type="button"
        className="icon-button"
        aria-label={`Move ${name} down`}
        disabled={index === count - 1}
        onClick={() => move(1)}
      >
        <ArrowDown size={15} />
      </button>
      <button
        type="button"
        className="icon-button danger-text"
        aria-label={`Remove ${name}`}
        onClick={remove}
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}

function moveItem<T>(items: T[], index: number, direction: number) {
  const next = [...items];
  [next[index], next[index + direction]] = [
    next[index + direction],
    next[index],
  ];
  return next;
}

export function EducationEditor({
  value,
  onChange,
  onError,
}: {
  value: Education[];
  onChange: (items: Education[]) => void;
  onError: (error: string) => void;
}) {
  const update = (id: string, key: keyof Education, next: string) =>
    onChange(
      value.map((item) => (item.id === id ? { ...item, [key]: next } : item)),
    );
  return (
    <>
      <div className="admin-section-title">
        <GraduationCap size={22} />
        <div>
          <h2>Every chapter matters.</h2>
          <p>Add, edit, remove, and reorder your education history.</p>
        </div>
      </div>
      <div className="admin-collection">
        {value.map((item, index) => (
          <section className="admin-collection-item" key={item.id}>
            <div className="collection-heading">
              <div>
                <GraduationCap size={19} />
                <h3>{item.school || `School ${index + 1}`}</h3>
              </div>
              <CollectionActions
                index={index}
                count={value.length}
                name={item.school || "school"}
                move={(direction) =>
                  onChange(moveItem(value, index, direction))
                }
                remove={() =>
                  onChange(value.filter((entry) => entry.id !== item.id))
                }
              />
            </div>
            <div className="admin-form-grid">
              <Field label="School / university">
                <input
                  required
                  value={item.school}
                  maxLength={250}
                  onChange={(event) =>
                    update(item.id, "school", event.target.value)
                  }
                />
              </Field>
              <Field label="Degree / education level">
                <input
                  value={item.degree}
                  maxLength={250}
                  onChange={(event) =>
                    update(item.id, "degree", event.target.value)
                  }
                />
              </Field>
              <Field
                label="Dates attended"
                hint="For example: 2021–2025 or 2024–Present"
              >
                <input
                  value={item.period}
                  maxLength={100}
                  onChange={(event) =>
                    update(item.id, "period", event.target.value)
                  }
                />
              </Field>
              <Field label="School location">
                <input
                  value={item.location}
                  maxLength={250}
                  onChange={(event) =>
                    update(item.id, "location", event.target.value)
                  }
                />
              </Field>
              <Field label="Additional details" wide>
                <textarea
                  rows={3}
                  value={item.description}
                  maxLength={3000}
                  onChange={(event) =>
                    update(item.id, "description", event.target.value)
                  }
                />
              </Field>
            </div>
            <ImageField
              value={item.logo}
              onChange={(url) => update(item.id, "logo", url)}
              label={`School logo ${index + 1}`}
              onError={onError}
            />
            <Field
              label="School logo URL"
              hint="Optional. Leave blank to use the education icon."
            >
              <input
                value={item.logo}
                onChange={(event) =>
                  update(item.id, "logo", event.target.value)
                }
              />
            </Field>
          </section>
        ))}
      </div>
      <button
        type="button"
        className="button secondary"
        onClick={() =>
          onChange([
            ...value,
            {
              id: crypto.randomUUID(),
              school: "",
              degree: "",
              period: "",
              location: "",
              description: "",
              logo: "",
            },
          ])
        }
      >
        <Plus size={16} />
        Add school
      </button>
    </>
  );
}

export function FrameworkEditor({
  value,
  onChange,
  onError,
}: {
  value: Framework[];
  onChange: (items: Framework[]) => void;
  onError: (error: string) => void;
}) {
  const update = (id: string, key: keyof Framework, next: string) =>
    onChange(
      value.map((item) => (item.id === id ? { ...item, [key]: next } : item)),
    );
  return (
    <>
      <div className="admin-section-title">
        <Code2 size={22} />
        <div>
          <h2>The right tools for good ideas.</h2>
          <p>Manage the technologies and design tools shown on your website.</p>
        </div>
      </div>
      <div className="admin-collection">
        {value.map((item, index) => (
          <section className="admin-collection-item" key={item.id}>
            <div className="collection-heading">
              <div>
                <Code2 size={18} />
                <h3>{item.name || `Tool ${index + 1}`}</h3>
              </div>
              <CollectionActions
                index={index}
                count={value.length}
                name={item.name || "tool"}
                move={(direction) =>
                  onChange(moveItem(value, index, direction))
                }
                remove={() =>
                  onChange(value.filter((entry) => entry.id !== item.id))
                }
              />
            </div>
            <div className="admin-form-grid">
              <Field label="Technology or tool name">
                <input
                  required
                  value={item.name}
                  maxLength={200}
                  onChange={(event) =>
                    update(item.id, "name", event.target.value)
                  }
                />
              </Field>
              <Field label="Category">
                <input
                  value={item.category}
                  maxLength={200}
                  onChange={(event) =>
                    update(item.id, "category", event.target.value)
                  }
                />
              </Field>
              <Field label="Built-in icon">
                <select
                  value={item.symbol}
                  onChange={(event) =>
                    update(item.id, "symbol", event.target.value)
                  }
                >
                  <option value="code">Code</option>
                  <option value="html">HTML</option>
                  <option value="css">CSS</option>
                  <option value="javascript">JavaScript</option>
                  <option value="react">React</option>
                  <option value="nextjs">Next.js</option>
                  <option value="typescript">TypeScript</option>
                  <option value="tailwind">Tailwind CSS</option>
                  <option value="gsap">GSAP / Motion</option>
                  <option value="nodejs">Node.js</option>
                  <option value="figma">Figma</option>
                </select>
              </Field>
              <Field
                label="Logo URL"
                hint="Optional. A custom image replaces the built-in icon."
              >
                <input
                  value={item.logo}
                  onChange={(event) =>
                    update(item.id, "logo", event.target.value)
                  }
                />
              </Field>
              <Field label="Description" wide>
                <textarea
                  rows={3}
                  value={item.description}
                  maxLength={3000}
                  onChange={(event) =>
                    update(item.id, "description", event.target.value)
                  }
                />
              </Field>
            </div>
            <ImageField
              value={item.logo}
              onChange={(url) => update(item.id, "logo", url)}
              label={`Tool logo ${index + 1}`}
              onError={onError}
            />
          </section>
        ))}
      </div>
      <button
        type="button"
        className="button secondary"
        onClick={() =>
          onChange([
            ...value,
            {
              id: crypto.randomUUID(),
              name: "",
              category: "",
              description: "",
              symbol: "gsap",
              logo: "",
            },
          ])
        }
      >
        <Plus size={16} />
        Add tool
      </button>
    </>
  );
}

export function CopyEditor({
  value,
  onChange,
}: {
  value: Record<string, string>;
  onChange: (copy: Record<string, string>) => void;
}) {
  return (
    <section className="microcopy-editor">
      <h3>
        <Type size={18} /> Labels & microcopy
      </h3>
      <p>
        Edit navigation labels, buttons, descriptions, contact form text, and
        footer copy. This does not change what the buttons do.
      </p>
      <div className="admin-form-grid">
        {Object.entries(value).map(([key, text]) => (
          <Field
            key={key}
            label={`Text / ${key.replace(/([A-Z])/g, " $1").toLowerCase()}`}
          >
            <textarea
              rows={text.length > 120 ? 3 : 2}
              maxLength={6000}
              value={text}
              onChange={(event) =>
                onChange({ ...value, [key]: event.target.value })
              }
            />
          </Field>
        ))}
      </div>
    </section>
  );
}
